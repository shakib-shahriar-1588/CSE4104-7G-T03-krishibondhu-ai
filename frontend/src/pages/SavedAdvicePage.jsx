import { useState, useEffect } from 'react';
import { ArrowLeft, Bookmark, Trash2, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/axios';

const SavedAdvicePage = () => {
  const { lang, toggleLang } = useLanguage();
  const [advices, setAdvices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { fetchSavedAdvice(); }, []);

  const fetchSavedAdvice = async () => {
    try { const res = await api.get('/saved'); setAdvices(res.data); } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const deleteAdvice = async (id) => {
    if (window.confirm(lang === 'bn' ? 'মুছে ফেলতে চান?' : 'Are you sure?')) {
      try { await api.delete(`/saved/${id}`); setAdvices(advices.filter(adv => adv._id !== id)); } catch (error) { alert('Failed'); }
    }
  };

  const filteredAdvices = advices.filter(adv => adv.content.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white"><ArrowLeft size={20} className="text-gray-700" /></Link>
        <h1 className="text-xl font-bold text-gray-800">{lang === 'bn' ? 'সংরক্ষিত পরামর্শ' : 'Saved Advice'}</h1>
        <button onClick={toggleLang} className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white">বাং | EN</button>
      </div>

      <div className="relative mb-6">
        <input type="text" placeholder={lang === 'bn' ? 'খুঁজুন...' : 'Search...'} value={search} onChange={(e) => setSearch(e.target.value)} className="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-green-700 shadow-sm" />
        <Search size={20} className="absolute left-3 top-3.5 text-gray-400" />
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin"></div></div>
      ) : filteredAdvices.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-gray-300">
          <Bookmark size={48} className="mx-auto text-gray-300 mb-2" />
          <p className="text-gray-500">{lang === 'bn' ? 'কোনো পরামর্শ পাওয়া যায়নি।' : 'No saved advice found.'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAdvices.map((advice) => (
            <div key={advice._id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative">
              <p className="text-xs text-gray-400 mb-2">{new Date(advice.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</p>
              <div className="text-gray-700 leading-relaxed text-sm prose prose-sm max-w-none pr-8">
                <ReactMarkdown>{advice.content}</ReactMarkdown>
              </div>
              <button onClick={() => deleteAdvice(advice._id)} className="absolute top-4 right-4 text-red-400 hover:text-red-600 transition p-2 bg-red-50 rounded-lg"><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default SavedAdvicePage;