// ---------- Helper: WMO code → condition text ----------
const getConditionText = (code, lang) => {
  const en = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
    56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    66: 'Light freezing rain', 67: 'Heavy freezing rain',
    71: 'Slight snowfall', 73: 'Moderate snowfall', 75: 'Heavy snowfall',
    77: 'Snow grains',
    80: 'Slight rain showers', 81: 'Moderate rain showers', 82: 'Violent rain showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
  };
  const bn = {
    0: 'পরিষ্কার আকাশ', 1: 'প্রধানত পরিষ্কার', 2: 'আংশিক মেঘলা', 3: 'মেঘলা',
    45: 'কুয়াশা', 48: 'জমাট কুয়াশা',
    51: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি', 53: 'মাঝারি গুঁড়ি গুঁড়ি বৃষ্টি', 55: 'ঘন গুঁড়ি গুঁড়ি বৃষ্টি',
    56: 'হালকা হিমায়িত গুঁড়ি বৃষ্টি', 57: 'ঘন হিমায়িত গুঁড়ি বৃষ্টি',
    61: 'হালকা বৃষ্টি', 63: 'মাঝারি বৃষ্টি', 65: 'ভারী বৃষ্টি',
    66: 'হালকা হিমায়িত বৃষ্টি', 67: 'ভারী হিমায়িত বৃষ্টি',
    71: 'হালকা তুষারপাত', 73: 'মাঝারি তুষারপাত', 75: 'ভারী তুষারপাত',
    77: 'তুষার দানা',
    80: 'হালকা বৃষ্টির ঝাপটা', 81: 'মাঝারি বৃষ্টির ঝাপটা', 82: 'তীব্র বৃষ্টির ঝাপটা',
    85: 'হালকা তুষার ঝাপটা', 86: 'ভারী তুষার ঝাপটা',
    95: 'বজ্রঝড়', 96: 'হালকা শিলাবৃষ্টি সহ বজ্রঝড়', 99: 'ভারী শিলাবৃষ্টি সহ বজ্রঝড়'
  };
  const map = lang === 'bn' ? bn : en;
  return map[code] || (lang === 'bn' ? 'আবহাওয়া' : 'Weather');
};

const getIconCode = (code) => {
  if ([0, 1].includes(code)) return '01d';
  if ([2, 3].includes(code)) return '03d';
  if ([45, 48].includes(code)) return '50d';
  if ([51, 53, 55, 56, 57].includes(code)) return '09d';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '10d';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '13d';
  if ([95, 96, 99].includes(code)) return '11d';
  return '03d';
};

const USER_AGENT = 'KrishiBondhuAI/1.0 (https://krishibondhu.example.com; farming weather app)';

// Reverse geocode GPS → village, thana, district
const reverseGeocode = async (lat, lon, lang) => {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=14&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': lang === 'bn' ? 'bn' : 'en'
      }
    });
    if (!res.ok) return null;
    const geo = await res.json();
    const a = geo.address || {};
    const parts = [
      a.village || a.hamlet || a.neighbourhood || a.suburb || a.town || a.city,
      a.county,
      a.state_district || a.state
    ].filter(Boolean);
    const unique = [...new Set(parts)];
    return unique.length ? unique.join(', ') : null;
  } catch (e) {
    console.error('Reverse geocode failed:', e.message);
    return null;
  }
};

// Geocode a city name via Open-Meteo
const geocodeCity = async (cityName) => {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName.trim())}&count=1&language=en&countryCode=BD`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT }
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.results || !data.results.length) return null;
    const r = data.results[0];
    const displayName = r.admin1 ? `${r.name}, ${r.admin1}` : r.name;
    return { latitude: r.latitude, longitude: r.longitude, displayName };
  } catch (e) {
    console.error('Geocode city failed:', e.message);
    return null;
  }
};

const getWeather = async (req, res) => {
  try {
    const { city, lat, lon, lang } = req.query;
    const language = lang || 'en';

    let latitude, longitude, displayCity;

    if (lat && lon) {
      latitude = parseFloat(lat);
      longitude = parseFloat(lon);

      if (!isFinite(latitude) || !isFinite(longitude) ||
          latitude < -90 || latitude > 90 ||
          longitude < -180 || longitude > 180) {
        console.error(`Invalid coordinates received: lat=${lat}, lon=${lon}`);
        return res.status(400).json({ message: 'Invalid coordinates' });
      }

      displayCity = await reverseGeocode(latitude, longitude, language);
      if (!displayCity) displayCity = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    } else if (city) {
      const geo = await geocodeCity(city);
      if (!geo) return res.status(404).json({ message: 'City not found' });
      latitude = geo.latitude;
      longitude = geo.longitude;
      displayCity = geo.displayName;
    } else {
      return res.status(400).json({ message: 'Please provide a city or coordinates' });
    }

    // FIX: User-Agent header + no forecast_days (use default 7)
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto`;

    const weatherRes = await fetch(weatherUrl, {
      headers: { 'User-Agent': USER_AGENT }
    });

    const data = await weatherRes.json();

    if (!weatherRes.ok || data.error) {
      console.error('Open-Meteo API error:', {
        status: weatherRes.status,
        reason: data.reason || 'No reason provided',
        requestUrl: weatherUrl
      });
      return res.status(502).json({
        message: 'Weather service error',
        detail: data.reason || `HTTP ${weatherRes.status}`
      });
    }

    if (!data.current || !data.daily) {
      console.error('Open-Meteo response missing current/daily', Object.keys(data));
      return res.status(502).json({ message: 'Incomplete weather data' });
    }

    const current = data.current;
    const currentCode = current.weather_code;

    const daily = data.daily;
    const forecast = [];
    for (let i = 1; i < daily.time.length && forecast.length < 5; i++) {
      forecast.push({
        date: daily.time[i],
        temp_max: daily.temperature_2m_max[i],
        temp_min: daily.temperature_2m_min[i],
        condition: getConditionText(daily.weather_code[i], language),
        icon: getIconCode(daily.weather_code[i]),
        pop: daily.precipitation_probability_max[i] || 0
      });
    }

    const weatherResult = {
      city: displayCity,
      temperature: current.temperature_2m,
      feels_like: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      condition: getConditionText(currentCode, language),
      icon: getIconCode(currentCode),
      forecast
    };

    res.status(200).json({ success: true, weather: weatherResult });
  } catch (error) {
    console.error('Weather Error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const searchLocations = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.trim().length < 2) {
      return res.status(200).json({ success: true, results: [] });
    }

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=10&language=en&countryCode=BD`;
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT }
    });
    if (!response.ok) return res.status(200).json({ success: true, results: [] });

    const data = await response.json();
    const results = (data.results || []).map(item => ({
      name: item.name,
      state: item.admin1 || '',
      lat: item.latitude,
      lon: item.longitude
    }));

    res.status(200).json({ success: true, results });
  } catch (error) {
    console.error('Geocoding search error:', error);
    res.status(500).json({ message: 'Search failed' });
  }
};

module.exports = { getWeather, searchLocations };