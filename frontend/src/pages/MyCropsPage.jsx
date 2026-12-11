import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Leaf, Calendar, Trash2, Edit2, CheckCircle, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const MyCropsPage = () => {
  const { lang, toggleLang } = useLanguage();
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  // Edit State
  const [editingId, setEditingId] = useState(null);

  const [cropName, setCropName] = useState('');
  const [fieldName, setFieldName] = useState('');
  const [area, setArea] = useState('');
  const [sowingDate, setSowingDate] = useState('');

  useEffect(() => { fetchRecords(); }, []);

  const fetchRecords = async () => {
    try {
      const response = await api.get('/records');
      setRecords(response.data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = { crop_name: cropName, field_name: fieldName, area_decimal: Number(area), sowing_date: sowingDate };
      
      if (editingId) {
        await api.put(`/records/${editingId}`, payload);
      } else {
        await api.post('/records', payload);
      }
      
      setShowForm(false);
      setEditingId(null);
      setCropName(''); setFieldName(''); setArea(''); setSowingDate('');
      fetchRecords();
    } catch (error) {
      alert(lang === 'bn' ? 'সংরক্ষণ করতে সমস্যা হয়েছে।' : 'Failed to save.');
    }
  };

  const handleEditClick = (record) => {
    setEditingId(record._id);
    setCropName(record.crop_name);
    setFieldName(record.field_name);
    setArea(record.area_decimal);
    setSowingDate(record.sowing_date.split('T')[0]);
    setShowForm(true);
  };

  const handleMarkComplete = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === 'ACTIVE' ? 'COMPLETED' : 'ACTIVE';
      await api.put(`/records/${id}`, { status: newStatus });
      fetchRecords();
    } catch (error) {
      alert(lang === 'bn' ? 'আপডেট করা সম্ভব হয়নি।' : 'Failed to update status.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(lang === 'bn' ? 'মুছে ফেলতে চান?' : 'Are you sure?')) {
      try { await api.delete(`/records/${id}`); setRecords(records.filter(r => r._id !== id)); } catch (error) { alert('Failed'); }
    }
  };

  if (!user) return null;

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white"><ArrowLeft size={20} className="text-gray-700" /></Link>
        <h1 className="text-xl font-bold text-gray-800">{lang === 'bn' ? 'আমার ফসল' : 'My Crops'}</h1>
        <button onClick={toggleLang} className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white">{lang === 'bn' ? 'বাং | EN' : 'EN | বাং'}</button>
      </div>

      {!showForm && (
        <button onClick={() => { setEditingId(null); setCropName(''); setFieldName(''); setArea(''); setSowingDate(''); setShowForm(true); }} className="w-full bg-green-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 shadow-md hover:bg-green-800 transition mb-6">
          <Plus size={20} /> {lang === 'bn' ? 'নতুন ফসল যোগ করুন' : 'Add New Crop'}
        </button>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm mb-6">
          <h3 className="font-bold text-lg mb-4">{editingId ? (lang === 'bn' ? 'ফসল আপডেট করুন' : 'Edit Crop') : (lang === 'bn' ? 'নতুন ফসলের তথ্য' : 'New Crop Info')}</h3>
          <div className="space-y-3">
            <input type="text" placeholder={lang === 'bn' ? 'ফসলের নাম' : 'Crop Name'} value={cropName} onChange={e => setCropName(e.target.value)} required className="w-full border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-700" />
            <input type="text" placeholder={lang === 'bn' ? 'জমির নাম' : 'Field Name'} value={fieldName} onChange={e => setFieldName(e.target.value)} required className="w-full border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-700" />
            <input type="number" placeholder={lang === 'bn' ? 'পরিমাণ (শতক)' : 'Area (Decimal)'} value={area} onChange={e => setArea(e.target.value)} required className="w-full border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-700" />
            <div>
              <label className="block text-sm text-gray-500 mb-1 ml-1">{lang === 'bn' ? 'বপনের তারিখ' : 'Sowing Date'}</label>
              <input type="date" value={sowingDate} onChange={e => setSowingDate(e.target.value)} required className="w-full border border-gray-300 rounded-xl px-4 py-2.5 outline-none focus:border-green-700" />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button type="submit" className="flex-1 bg-green-700 text-white font-bold py-2.5 rounded-xl hover:bg-green-800">{lang === 'bn' ? 'সেভ করুন' : 'Save'}</button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="flex-1 bg-gray-200 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-300"><X size={20} className="inline mr-1"/>{lang === 'bn' ? 'বাতিল' : 'Cancel'}</button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {loading ? (
          <p className="text-center text-gray-500">{lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}</p>
        ) : records.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-gray-300">
            <Leaf size={48} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-500">{lang === 'bn' ? 'আপনার কোনো ফসলের রেকর্ড নেই।' : 'You have no crop records.'}</p>
          </div>
        ) : (
          records.map((record) => (
            <div key={record._id} className={`bg-white p-4 rounded-2xl border shadow-sm relative ${record.status === 'COMPLETED' ? 'border-gray-200 opacity-70' : 'border-green-200'}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className={`font-bold text-lg ${record.status === 'COMPLETED' ? 'text-gray-500 line-through' : 'text-green-800'}`}>{record.crop_name || 'Unknown'}</h3>
                  <p className="text-sm text-gray-600">{lang === 'bn' ? 'জমি:' : 'Field:'} {record.field_name} ({record.area_decimal} {lang === 'bn' ? 'শতক' : 'Dec'})</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                    <Calendar size={14} /> {new Date(record.sowing_date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}
                  </p>
                </div>
                
                <div className="flex flex-col items-end gap-2">
                  <button onClick={() => handleMarkComplete(record._id, record.status)} className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${record.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
                    <CheckCircle size={14} /> {record.status === 'ACTIVE' ? (lang === 'bn' ? 'সক্রিয়' : 'Active') : (lang === 'bn' ? 'সম্পন্ন' : 'Completed')}
                  </button>
                  
                  <div className="flex gap-2">
                    <button onClick={() => handleEditClick(record)} className="text-blue-500 hover:text-blue-700 bg-blue-50 p-1.5 rounded-md"><Edit2 size={16} /></button>
                    <button onClick={() => handleDelete(record._id)} className="text-red-500 hover:text-red-700 bg-red-50 p-1.5 rounded-md"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
export default MyCropsPage;