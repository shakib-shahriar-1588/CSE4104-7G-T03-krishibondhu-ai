import { useState, useEffect } from 'react';
import { Camera, MessageSquare, Cloud, Leaf, BookOpen, Phone, FlaskConical, Sprout, Bell, Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const HomePage = () => {
  const { user } = useAuth();
  const { lang, toggleLang } = useLanguage();
  const [weatherTemp, setWeatherTemp] = useState('');

  useEffect(() => {
    const fetchHomeWeather = async () => {
      try {
        const savedLoc = localStorage.getItem('weatherLocation');
        let url = `/weather?city=Khulna&lang=${lang}`;
        if (savedLoc) {
          const loc = JSON.parse(savedLoc);
          if (loc.type === 'coords') url = `/weather?lat=${loc.lat}&lon=${loc.lon}&lang=${lang}`;
          else url = `/weather?city=${loc.value}&lang=${lang}`;
        }
        const res = await api.get(url);
        setWeatherTemp(`${Math.round(res.data.weather.temperature)}°C`);
      } catch (e) { setWeatherTemp('--°C'); }
    };
    fetchHomeWeather();
  }, [lang]);

  const handleHelp = () => {
    if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) window.location.href = 'tel:16123';
    else alert(lang === 'bn' ? 'মোবাইল থেকে ১৬১২৩ নম্বরে কল করুন।' : 'Please call 16123 from your mobile.');
  };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-4 md:hidden">
        <div className="text-green-700"><Leaf size={28} /></div>
        <button onClick={toggleLang} className="bg-green-700 text-white px-3 py-1.5 rounded-lg text-sm font-semibold">
          {lang === 'bn' ? 'English' : 'বাংলা'}
        </button>
      </div>

      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-5 md:mb-6">
        {lang === 'bn' ? `Hello, ${user?.full_name?.split(' ')[0] || 'কৃষক ভাই'}` : `Hello, ${user?.full_name?.split(' ')[0] || 'Farmer'}`}
      </h1>

      <Link to="/disease" className="block bg-[#1b5e20] text-white p-4 md:p-5 rounded-3xl mb-5 md:mb-6 shadow-md flex items-center gap-3 md:gap-4 hover:bg-green-800 transition">
        <div className="bg-white/20 p-2.5 md:p-3 rounded-full"><Camera size={28} className="text-yellow-300 md:w-8 md:h-8" /></div>
        <div>
          <h2 className="text-lg md:text-xl font-bold">{lang === 'bn' ? 'ছবি তুলে রোগ শনাক্ত' : 'Detect Disease'}</h2>
          <p className="text-xs md:text-sm text-gray-200">{lang === 'bn' ? 'Detect Disease' : 'ছবি তুলে রোগ শনাক্ত'}</p>
        </div>
      </Link>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        <Link to="/chat" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <MessageSquare size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'AI-কে জিজ্ঞাসা' : 'Ask AI'}</h3></div>
        </Link>

        <Link to="/weather" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <Cloud size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div>
            <h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'আবহাওয়া' : 'Weather'}</h3>
            <p className="text-xs text-blue-600 font-semibold">{weatherTemp}</p>
          </div>
        </Link>

        <Link to="/crops" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <Leaf size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'আমার ফসল' : 'My Crops'}</h3></div>
        </Link>

        <Link to="/guide" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <BookOpen size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'কৃষি জ্ঞান' : 'Guide'}</h3></div>
        </Link>

        <Link to="/fertilizer" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <FlaskConical size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'সার পরামর্শ' : 'Fertilizer'}</h3></div>
        </Link>

        <Link to="/recommendation" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <Sprout size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'ফসল নির্দেশনা' : 'Crop Rec.'}</h3></div>
        </Link>

        <Link to="/reminders" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <Bell size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'রিমাইন্ডার' : 'Reminders'}</h3></div>
        </Link>

        <Link to="/saved" className="bg-white p-3 md:p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between min-h-[110px] md:min-h-[130px] hover:shadow-md transition">
          <Bookmark size={24} className="text-green-700 mb-2 md:w-7 md:h-7" />
          <div><h3 className="text-[15px] md:text-lg font-bold text-gray-800 leading-tight">{lang === 'bn' ? 'সংরক্ষিত' : 'Saved'}</h3></div>
        </Link>
      </div>

      <button onClick={handleHelp} className="w-full bg-green-700 text-white font-semibold py-3.5 md:py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:bg-green-800 transition text-sm md:text-base">
        <Phone size={18} className="md:w-5 md:h-5" /> {lang === 'bn' ? 'সাহায্য ও হেল্পলাইন (কল করুন)' : 'Help & Helpline (Call)'}
      </button>

      {/* FOOTER */}
      <footer className="mt-10 md:mt-14 pt-6 border-t border-gray-200 text-center text-gray-500 text-xs md:text-sm space-y-1 pb-6 md:pb-0">
        <p className="font-semibold text-gray-600">
          © 2026 KrishiBondhu AI 
        </p>
        {/* <p>
          {lang === 'bn'
            ? 'টিম CSE4104-7G-T03 — শাকিব শাহরিয়ার · সামিয়া রহমান · তনুশ্রী মিস্ত্রী'
            : 'Team CSE4104-7G-T03 — Shakib Shahriar · Samia Rahman · Tanusree Mistry'}
        </p> */}
        <p className="italic text-gray-400 max-w-md mx-auto">
          {lang === 'bn'
            ? 'এআই-এর পরামর্শ প্রাথমিক — বড় সিদ্ধান্তের আগে আপনার উপজেলা কৃষি অফিসারের সাথে যাচাই করুন।'
            : 'AI advice is preliminary — confirm with your Upazila Agriculture Officer before big decisions.'}
        </p>
      </footer>
    </div>
  );
};

export default HomePage;