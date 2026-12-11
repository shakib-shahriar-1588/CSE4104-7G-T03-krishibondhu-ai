import { useState, useEffect } from 'react';
import { ArrowLeft, Bell, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/axios';

const RemindersPage = () => {
  const { lang, toggleLang } = useLanguage();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');

  // Fetch reminders on load
  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    try {
      const res = await api.get('/reminders');
      setReminders(res.data);
    } catch (error) {
      console.error("Failed to fetch reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const addReminder = async (e) => {
    e.preventDefault();
    if (!title || !date) return;
    
    try {
      const res = await api.post('/reminders', { title, due_datetime: date });
      setReminders([...reminders, res.data]); // Add to UI immediately
      setTitle(''); 
      setDate('');
    } catch (error) {
      alert(lang === 'bn' ? 'রিমাইন্ডার তৈরি করতে সমস্যা হয়েছে।' : 'Failed to create reminder.');
    }
  };

  const deleteReminder = async (id) => {
    const confirm = window.confirm(lang === 'bn' ? 'মুছে ফেলতে চান?' : 'Are you sure you want to delete?');
    if (!confirm) return;

    try {
      await api.delete(`/reminders/${id}`);
      setReminders(reminders.filter(r => r._id !== id)); // Remove from UI immediately
    } catch (error) {
      alert(lang === 'bn' ? 'মুছে ফেলা সম্ভব হয়নি।' : 'Failed to delete reminder.');
    }
  };

  const toggleDone = async (id) => {
    try {
      const res = await api.put(`/reminders/${id}`);
      setReminders(reminders.map(r => r._id === id ? res.data : r));
    } catch (error) {
      alert(lang === 'bn' ? 'আপডেট করা সম্ভব হয়নি।' : 'Failed to update reminder.');
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white"><ArrowLeft size={20} className="text-gray-700" /></Link>
        <h1 className="text-xl font-bold text-gray-800">{lang === 'bn' ? 'রিমাইন্ডার' : 'Reminders'}</h1>
        <button onClick={toggleLang} className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white">বাং | EN</button>
      </div>

      <form onSubmit={addReminder} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 mb-6 flex gap-2 flex-col sm:flex-row">
        <input type="text" placeholder={lang === 'bn' ? 'কাজের নাম (e.g. সেচ)' : 'Task name'} value={title} onChange={e => setTitle(e.target.value)} required className="flex-1 border border-gray-300 rounded-lg p-2 outline-none focus:border-green-700" />
        <input type="date" value={date} onChange={e => setDate(e.target.value)} required className="border border-gray-300 rounded-lg p-2 outline-none focus:border-green-700" />
        <button type="submit" className="bg-green-700 text-white p-2 rounded-lg hover:bg-green-800"><Plus size={20}/></button>
      </form>

      {loading ? (
        <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin"></div></div>
      ) : (
        <div className="space-y-3">
          {reminders.map(r => (
            <div key={r._id} className={`bg-white p-4 rounded-2xl shadow-sm border flex justify-between items-center ${r.status === 'COMPLETED' ? 'border-gray-200 opacity-60' : 'border-green-200'}`}>
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={r.status === 'COMPLETED'} onChange={() => toggleDone(r._id)} className="w-5 h-5 accent-green-700 cursor-pointer" />
                <div>
                  <p className={`font-bold text-gray-800 ${r.status === 'COMPLETED' ? 'line-through' : ''}`}>{r.title}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1"><Bell size={12}/> {new Date(r.due_datetime).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</p>
                </div>
              </div>
              <button onClick={() => deleteReminder(r._id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={18}/></button>
            </div>
          ))}
          {reminders.length === 0 && <p className="text-center text-gray-500 py-10">{lang === 'bn' ? 'কোনো রিমাইন্ডার নেই।' : 'No reminders found.'}</p>}
        </div>
      )}
    </div>
  );
};
// jbkfahs
export default RemindersPage;