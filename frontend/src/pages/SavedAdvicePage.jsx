import { useState, useEffect } from 'react';
import { ArrowLeft, Bookmark, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown'; // <-- ADDED IMPORT
import { useLanguage } from '../context/LanguageContext';
import api from '../api/axios';

const SavedAdvicePage = () => {
  const { lang, toggleLang } = useLanguage();
  const [advices, setAdvices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSavedAdvice();
  }, []);

  const fetchSavedAdvice = async () => {
    try {
      const res = await api.get('/saved');
      setAdvices(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const deleteAdvice = async (id) => {
    const confirm = window.confirm(lang === 'bn' ? 'মুছে ফেলতে চান?' : 'Are you sure you want to delete?');
    if (!confirm) return;

    try {
      await api.delete(`/saved/${id}`);
      setAdvices(advices.filter(adv => adv._id !== id));
    } catch (error) {
      alert(lang === 'bn' ? "মুছে ফেলা সম্ভব হয়নি।" : "Failed to delete.");
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white"><ArrowLeft size={20} className="text-gray-700" /></Link>
        <h1 className="text-xl font-bold text-gray-800">{lang === 'bn' ? 'সংরক্ষিত পরামর্শ' : 'Saved Advice'}</h1>
        <button onClick={toggleLang} className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white">বাং | EN</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin"></div></div>
      ) : advices.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-gray-300">
          <Bookmark size={48} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500">{lang === 'bn' ? 'আপনার কোনো সংরক্ষিত পরামর্শ নেই।' : 'No saved advice found.'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {advices.map((advice) => (
            <div key={advice._id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative">
              <p className="text-xs text-gray-400 mb-2">
                {new Date(advice.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}
              </p>
              
              {/* FIXED: Using ReactMarkdown with Tailwind typography classes */}
              <div className="text-gray-700 leading-relaxed text-sm prose prose-sm max-w-none pr-8">
                <ReactMarkdown>{advice.content}</ReactMarkdown>
              </div>

              <button 
                onClick={() => deleteAdvice(advice._id)}
                className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition p-2 bg-red-50 rounded-lg"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedAdvicePage;