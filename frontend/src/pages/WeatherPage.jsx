import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Cloud, MapPin, AlertTriangle, Sparkles, Search, LocateFixed, Droplets, Wind, Sun, CloudRain, CloudLightning, Snowflake } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useLanguage } from '../context/LanguageContext';

const WeatherPage = () => {
  const { lang, toggleLang } = useLanguage();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState('C');

  const [aiWarning, setAiWarning] = useState('');
  const [loadingWarning, setLoadingWarning] = useState(false);

  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  const lastCityRef = useRef('');
  const debounceRef = useRef(null);

  // Load saved location or auto-request GPS on first visit
  useEffect(() => {
    const savedLocation = localStorage.getItem('weatherLocation');
    if (savedLocation) {
      const loc = JSON.parse(savedLocation);
      if (loc.type === 'coords') {
        setLocating(true);
        fetchWeatherByCoords(loc.lat, loc.lon);
      } else {
        fetchWeatherByCity(loc.value);
      }
    } else if (navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeatherByCity('Khulna'),
        { timeout: 8000, maximumAge: 5 * 60 * 1000 }
      );
    } else {
      fetchWeatherByCity('Khulna');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    if (weather && weather.city !== lastCityRef.current) {
      lastCityRef.current = weather.city;
      generateAIWarning(weather);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather, lang]);

  const fetchWeatherByCity = async (cityName) => {
    setLoading(true);
    try {
      const response = await api.get(`/weather?city=${encodeURIComponent(cityName)}&lang=${lang}`);
      setWeather(response.data.weather);
      setShowSearch(false);
      localStorage.setItem('weatherLocation', JSON.stringify({ type: 'city', value: cityName }));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unknown error';
      const detail = err?.response?.data?.detail || '';
      alert(lang === 'bn'
        ? `এই এলাকার আবহাওয়া পাওয়া যায়নি (${msg}${detail ? ': ' + detail : ''})`
        : `Could not find weather for this location (${msg}${detail ? ': ' + detail : ''})`);

      const saved = localStorage.getItem('weatherLocation');
      if (saved && cityName !== 'Khulna') {
        localStorage.removeItem('weatherLocation');
        fetchWeatherByCity('Khulna');
      } else {
        setLoading(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    setLoading(true);
    try {
      const response = await api.get(`/weather?lat=${lat}&lon=${lon}&lang=${lang}`);
      setWeather(response.data.weather);
      setShowSearch(false);
      localStorage.setItem('weatherLocation', JSON.stringify({ type: 'coords', lat, lon }));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Unknown error';
      const detail = err?.response?.data?.detail || '';
      alert(lang === 'bn'
        ? `আপনার লোকেশনের আবহাওয়া পাওয়া যায়নি (${msg}${detail ? ': ' + detail : ''})`
        : `Could not find weather for your location (${msg}${detail ? ': ' + detail : ''})`);
      fetchWeatherByCity('Khulna');
    } finally {
      setLoading(false);
      setLocating(false);
    }
  };

  const fetchLiveLocation = () => {
    if (!navigator.geolocation) {
      return alert(lang === 'bn' ? 'আপনার ব্রাউজার লোকেশন সাপোর্ট করে না।' : 'Geolocation not supported');
    }
    setLocating(true);
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => fetchWeatherByCoords(position.coords.latitude, position.coords.longitude),
      () => {
        alert(lang === 'bn' ? 'লোকেশন অ্যাক্সেস করা সম্ভব হয়নি।' : 'Location access denied.');
        setLoading(false);
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const generateAIWarning = async (weatherData) => {
    setLoadingWarning(true);
    setAiWarning('');
    try {
      const prompt = `You are an agricultural expert in Bangladesh. Current weather in ${weatherData.city} is ${weatherData.temperature}°C with ${weatherData.humidity}% humidity. Provide a very short (max 2 sentences) practical warning for farmers. Reply ONLY in ${lang === 'bn' ? 'Bangla' : 'English'}. Do NOT use asterisks.`;
      const response = await api.post('/ai/chat', { message: prompt, lang });
      setAiWarning(response.data.reply);
    } catch {
      let fallback = lang === 'bn'
        ? 'আজকের আবহাওয়া স্বাভাবিক। ফসলের নিয়মিত যত্ন নিন।'
        : 'Weather is normal today. Take regular care of your crops.';
      const cond = weatherData.condition.toLowerCase();
      if (cond.includes('rain') || cond.includes('বৃষ্টি')) {
        fallback = lang === 'bn'
          ? 'আজ বৃষ্টির সম্ভাবনা আছে। জমিতে অতিরিক্ত পানি যাতে না জমে সেদিকে খেয়াল রাখুন।'
          : 'Rain expected today. Ensure proper drainage in your fields.';
      } else if (cond.includes('clear') || cond.includes('পরিষ্কার')) {
        fallback = lang === 'bn'
          ? 'আজ আকাশ পরিষ্কার। ফসলের প্রয়োজনে সেচ দিতে পারেন।'
          : 'Clear sky today. You can irrigate your crops if needed.';
      }
      setAiWarning(fallback);
    } finally {
      setLoadingWarning(false);
    }
  };

  // Dynamic search — supports every village / thana / district via backend geocoding
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get(`/weather/search?query=${encodeURIComponent(value.trim())}`);
        const results = (res.data.results || []).map((r) => ({
          display: r.state ? `${r.name}, ${r.state}` : r.name,
          lat: r.lat,
          lon: r.lon
        }));
        setSuggestions(results);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleSelectSuggestion = (s) => {
    setSearchQuery('');
    setSuggestions([]);
    fetchWeatherByCoords(s.lat, s.lon);
  };

  const toggleUnit = () => setUnit(unit === 'C' ? 'F' : 'C');
  const displayTemp = (t) => (unit === 'C' ? `${Math.round(t)}°` : `${Math.round((t * 9) / 5 + 32)}°`);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
  };

  const renderWeatherIcon = (iconCode, size = 24) => {
    if (!iconCode) return <Cloud size={size} className="text-green-700" />;
    const code = iconCode.substring(0, 2);
    if (code === '01') return <Sun size={size} className="text-yellow-500" />;
    if (['02', '03', '04'].includes(code)) return <Cloud size={size} className="text-gray-500" />;
    if (['09', '10'].includes(code)) return <CloudRain size={size} className="text-blue-500" />;
    if (code === '11') return <CloudLightning size={size} className="text-yellow-600" />;
    if (code === '13') return <Snowflake size={size} className="text-cyan-400" />;
    return <Cloud size={size} className="text-gray-500" />;
  };

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white">
          <ArrowLeft size={20} className="text-gray-700" />
        </Link>
        <h1 className="text-xl font-bold text-gray-800">{lang === 'bn' ? 'আবহাওয়া' : 'Weather'}</h1>
        <button
          onClick={toggleLang}
          className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white"
        >
          বাং | EN
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col justify-center items-center h-64">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-700 rounded-full animate-spin mb-4"></div>
          {locating && (
            <p className="text-green-700 font-semibold animate-pulse">
              {lang === 'bn' ? 'লোকেশন খোঁজা হচ্ছে...' : 'Locating...'}
            </p>
          )}
        </div>
      ) : weather ? (
        <div className="animate-fade-in pb-10">
          {/* Current weather card */}
          <div className="bg-[#1b5e20] text-white p-6 rounded-3xl mb-4 shadow-md relative overflow-hidden">
            <button
              onClick={toggleUnit}
              className="absolute top-4 right-4 bg-white/20 px-3 py-1 rounded-lg text-sm font-bold hover:bg-white/30 transition"
            >
              °{unit}
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="bg-white/20 p-3 rounded-full">
                {renderWeatherIcon(weather.icon, 40)}
              </div>
              <div>
                <h2 className="text-6xl font-bold">{displayTemp(weather.temperature)}</h2>
                <p className="text-sm text-gray-200 capitalize">{weather.condition}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-gray-200 border-t border-white/20 pt-4">
              <p className="flex items-center gap-1 font-bold">
                <MapPin size={16} /> {weather.city}
              </p>
              <p className="flex items-center gap-1">
                <Droplets size={16} /> {weather.humidity}%
              </p>
              <p className="flex items-center gap-1">
                <Wind size={16} /> {lang === 'bn' ? 'অনুভূত হচ্ছে' : 'Feels like'} {displayTemp(weather.feels_like)}
              </p>
            </div>
          </div>

          {/* AI warning */}
          <div className="bg-[#fff8e1] border border-yellow-200 p-4 rounded-xl flex items-start gap-3 mb-6 shadow-sm">
            {loadingWarning ? (
              <Sparkles size={24} className="text-yellow-600 animate-pulse mt-0.5" />
            ) : (
              <AlertTriangle size={24} className="text-yellow-600 mt-0.5 shrink-0" />
            )}
            <div>
              <p className="text-yellow-800 font-bold text-sm mb-1">
                {lang === 'bn' ? 'এআই কৃষি সতর্কতা:' : 'AI Agriculture Alert:'}
              </p>
              <p className="text-yellow-800 text-sm leading-relaxed">
                {loadingWarning
                  ? (lang === 'bn' ? 'বিশ্লেষণ করা হচ্ছে...' : 'Analyzing...')
                  : aiWarning}
              </p>
            </div>
          </div>

          {/* 5-day forecast */}
          <h3 className="text-lg font-bold text-gray-800 mb-3">
            {lang === 'bn' ? 'আগামী ৫ দিন' : 'Next 5 Days'}
          </h3>
          <div className="space-y-3">
            {weather.forecast.map((day, index) => (
              <div
                key={index}
                className="bg-white border border-gray-200 p-3 rounded-xl flex justify-between items-center shadow-sm"
              >
                <div className="flex items-center gap-3 w-1/2">
                  <div className="p-2 bg-gray-50 rounded-full">
                    {renderWeatherIcon(day.icon, 28)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{formatDate(day.date)}</p>
                    <p className="text-[10px] text-gray-500 capitalize">{day.condition}</p>
                  </div>
                </div>
                <div className="text-sm font-medium text-gray-600 text-right w-1/2">
                  <span className="text-gray-900 font-bold">
                    {displayTemp(day.temp_max)} / {displayTemp(day.temp_min)}
                  </span>
                  <span className="text-blue-500 ml-2 block text-xs">
                    {Math.round(day.pop)}% {lang === 'bn' ? 'বৃষ্টি' : 'rain'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Controls */}
          <div className="mt-6 space-y-3">
            <button
              onClick={fetchLiveLocation}
              className="w-full bg-[#e8f5e9] border border-green-300 text-green-800 py-3 rounded-xl font-bold shadow-sm hover:bg-green-200 transition flex items-center justify-center gap-2"
            >
              <LocateFixed size={18} />
              {lang === 'bn' ? 'আমার লোকেশন ব্যবহার করুন' : 'Use My Live Location'}
            </button>

            {!showSearch ? (
              <button
                onClick={() => setShowSearch(true)}
                className="w-full bg-white border border-gray-300 text-gray-800 py-3 rounded-xl font-semibold shadow-sm hover:bg-gray-50 transition flex items-center justify-center gap-2"
              >
                <Search size={18} />
                {lang === 'bn' ? 'গ্রাম/থানা/জেলা খুঁজুন' : 'Search Village/Thana/District'}
              </button>
            ) : (
              <div className="bg-white p-4 rounded-xl border border-gray-300 shadow-md">
                <div className="relative">
                  <input
                    type="text"
                    autoFocus
                    placeholder={lang === 'bn' ? 'গ্রাম, থানা বা জেলার নাম লিখুন...' : 'Type village, thana or district...'}
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-green-700"
                  />
                  <Search size={18} className="absolute left-3 top-2.5 text-gray-400" />
                </div>

                {searching && (
                  <p className="text-xs text-gray-500 mt-2">
                    {lang === 'bn' ? 'খোঁজা হচ্ছে...' : 'Searching...'}
                  </p>
                )}

                {!searching && searchQuery.trim().length >= 2 && suggestions.length === 0 && (
                  <p className="text-xs text-gray-500 mt-2">
                    {lang === 'bn' ? 'কোনো স্থান পাওয়া যায়নি।' : 'No locations found.'}
                  </p>
                )}

                {suggestions.length > 0 && (
                  <div className="mt-2 border border-gray-200 rounded-lg overflow-hidden max-h-56 overflow-y-auto">
                    {suggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectSuggestion(sug)}
                        className="w-full text-left px-4 py-2 hover:bg-green-50 border-b border-gray-100 last:border-0 text-sm font-medium text-gray-700"
                      >
                        {sug.display}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => {
                    setShowSearch(false);
                    setSearchQuery('');
                    setSuggestions([]);
                  }}
                  className="text-xs text-red-500 mt-2 font-semibold underline w-full text-right"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default WeatherPage;