import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const NotFoundPage = () => {
  const { lang } = useLanguage();

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <AlertCircle size={80} className="text-green-700 mb-6" />
      <h1 className="text-5xl font-bold text-gray-800 mb-2">404</h1>
      <h2 className="text-2xl font-semibold text-gray-600 mb-6">
        {lang === 'bn' ? 'পৃষ্ঠাটি খুঁজে পাওয়া যায়নি' : 'Page Not Found'}
      </h2>
      <p className="text-gray-500 mb-8 max-w-md">
        {lang === 'bn' 
          ? 'আপনি যে পৃষ্ঠাটি খুঁজছেন তা হয় মুছে ফেলা হয়েছে অথবা কখনও ছিল না।' 
          : 'The page you are looking for might have been removed or never existed.'}
      </p>
      <Link to="/" className="bg-green-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-green-800 transition">
        <ArrowLeft size={20} /> {lang === 'bn' ? 'হোমে ফিরে যান' : 'Back to Home'}
      </Link>
    </div>
  );
};

export default NotFoundPage;