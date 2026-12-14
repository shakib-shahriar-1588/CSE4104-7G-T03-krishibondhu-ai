import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Camera, Image as ImageIcon, Bookmark, MessageSquare, Send, Loader2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/axios';

const DiseasePage = () => {
  const { lang, toggleLang } = useLanguage();
  const navigate = useNavigate();

  const [selectedImages, setSelectedImages] = useState([]);   // File[]
  const [imagePreviews, setImagePreviews] = useState([]);     // string[] object URLs
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // Inline chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const chatEndRef = useRef(null);

  const MAX_IMAGES = 3;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      imagePreviews.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = (fileList) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;

    const remaining = MAX_IMAGES - selectedImages.length;
    if (remaining <= 0) {
      alert(lang === 'bn' ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে।' : 'Maximum 3 images allowed.');
      return;
    }

    const toAdd = files.slice(0, remaining);
    if (files.length > remaining) {
      alert(lang === 'bn' ? 'সর্বোচ্চ ৩টি ছবি যোগ করা যাবে।' : 'Maximum 3 images allowed.');
    }

    const newPreviews = toAdd.map((f) => URL.createObjectURL(f));
    setSelectedImages((prev) => [...prev, ...toAdd]);
    setImagePreviews((prev) => [...prev, ...newPreviews]);
  };

  const handleCameraChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleGalleryChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const removeImage = (index) => {
    const url = imagePreviews[index];
    if (url) URL.revokeObjectURL(url);
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAllImages = () => {
    imagePreviews.forEach((u) => URL.revokeObjectURL(u));
    setSelectedImages([]);
    setImagePreviews([]);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleScan = async () => {
    if (!selectedImages.length) return;
    setLoading(true);
    setChatMessages([]);
    try {
      const formData = new FormData();
      selectedImages.forEach((file) => formData.append('images', file));
      formData.append('lang', lang);

      const response = await api.post('/disease/scan', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const urls = response.data.image_urls || [response.data.image_url];

      setTimeout(() => {
        setResult({ images: urls, analysis: response.data.ai_analysis });
        setLoading(false);
        clearAllImages();
      }, 1000);
    } catch (error) {
      alert(lang === 'bn' ? 'ছবি বিশ্লেষণ করতে সমস্যা হয়েছে।' : 'Error analyzing image.');
      setLoading(false);
    }
  };

  const handleSaveAdvice = async () => {
    if (!result) return;
    try {
      await api.post('/saved', { content: result.analysis });
      alert(lang === 'bn' ? 'পরামর্শটি সংরক্ষণ করা হয়েছে!' : 'Advice saved successfully!');
    } catch (error) {
      alert(lang === 'bn' ? 'সংরক্ষণ করা সম্ভব হয়নি।' : 'Failed to save advice.');
    }
  };

  const handleAskAI = () => {
    if (!result) return;
    navigate('/chat', {
      state: { diagnosis: result.analysis, imageUrl: result.images[0] }
    });
  };

  const handleNewScan = () => {
    clearAllImages();
    setResult(null);
    setChatMessages([]);
    setChatInput('');
  };

  // Inline chat with diagnosis context
  const handleInlineChatSend = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading || !result) return;

    setChatInput('');
    setChatMessages((prev) => [...prev, { sender: 'user', text }]);
    setChatLoading(true);

    try {
      const baseHistory = [
        { role: 'user', parts: [{ text: 'Please analyze these images of my plant.' }] },
        { role: 'model', parts: [{ text: result.analysis }] }
      ];

      const previousChat = chatMessages.map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const response = await api.post('/ai/chat', {
        message: text,
        history: [...baseHistory, ...previousChat],
        lang
      });

      setChatMessages((prev) => [...prev, { sender: 'ai', text: response.data.reply }]);
    } catch (error) {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'ai', text: lang === 'bn' ? 'দুঃখিত, একটি সমস্যা হয়েছে।' : 'Sorry, an error occurred.' }
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="p-5 md:p-8 max-w-2xl mx-auto min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link to="/" className="p-2 border border-gray-300 rounded-lg bg-white">
          <ArrowLeft size={20} className="text-gray-700" />
        </Link>
        <h1 className="text-xl font-bold text-gray-800">
          {result ? (lang === 'bn' ? 'ফলাফল' : 'Result') : (lang === 'bn' ? 'রোগ শনাক্ত' : 'Disease Scan')}
        </h1>
        <button
          onClick={toggleLang}
          className="border border-gray-300 px-3 py-1 rounded-lg text-sm font-semibold text-gray-700 bg-white"
        >
          বাং | EN
        </button>
      </div>

      {!result && !loading && (
        <div className="animate-fade-in">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            ref={cameraInputRef}
            onChange={handleCameraChange}
            className="hidden"
          />
          <input
            type="file"
            accept="image/*"
            multiple
            ref={galleryInputRef}
            onChange={handleGalleryChange}
            className="hidden"
          />

          <button
            onClick={() => cameraInputRef.current.click()}
            className="w-full bg-[#1b5e20] text-white p-6 rounded-3xl mb-4 flex items-center gap-4 shadow-md hover:bg-green-800 transition"
          >
            <div className="bg-white/20 p-3 rounded-full">
              <Camera size={32} className="text-yellow-300" />
            </div>
            <div className="text-left">
              <h2 className="text-2xl font-bold">{lang === 'bn' ? 'ছবি তুলুন' : 'Take Photo'}</h2>
              <p className="text-sm text-gray-200 mt-1">{lang === 'bn' ? 'ক্যামেরা চালু হবে' : 'Camera will open'}</p>
            </div>
          </button>

          <button
            onClick={() => galleryInputRef.current.click()}
            className="w-full bg-white border border-gray-300 text-gray-800 p-4 rounded-2xl mb-4 flex items-center justify-center gap-2 font-semibold shadow-sm hover:bg-gray-50 transition"
          >
            <ImageIcon size={20} className="text-green-700" />
            {lang === 'bn' ? 'গ্যালারি থেকে নিন (সর্বোচ্চ ৩টি)' : 'Select from Gallery (max 3)'}
          </button>

          {imagePreviews.length > 0 && (
            <div className="mb-6 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
              <p className="text-xs text-gray-500 mb-2">
                {lang === 'bn'
                  ? `নির্বাচিত ছবি (${imagePreviews.length}/${MAX_IMAGES})`
                  : `Selected images (${imagePreviews.length}/${MAX_IMAGES})`}
              </p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {imagePreviews.map((src, i) => (
                  <div key={i} className="relative">
                    <img
                      src={src}
                      alt={`Selected ${i + 1}`}
                      className="w-full h-24 object-cover rounded-xl border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={handleScan}
                className="w-full bg-green-700 text-white font-bold py-3 rounded-xl hover:bg-green-800 transition"
              >
                {lang === 'bn' ? 'রোগ বিশ্লেষণ শুরু করুন' : 'Start Analysis'}
              </button>
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center h-64 text-center animate-pulse">
          <div className="w-16 h-16 border-4 border-green-200 border-t-green-700 rounded-full animate-spin mb-4"></div>
          <h3 className="text-xl font-bold text-gray-800">
            {lang === 'bn' ? 'এআই বিশ্লেষণ করছে...' : 'AI is analyzing...'}
          </h3>
        </div>
      )}

      {result && !loading && (
        <div className="animate-fade-in pb-10">
          {result.images.length === 1 ? (
            <div className="w-full h-56 bg-[#e8f5e9] rounded-2xl mb-4 overflow-hidden">
              <img src={result.images[0]} alt="Scanned" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 mb-4">
              {result.images.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`Scanned ${i + 1}`}
                  className="w-full h-24 object-cover rounded-xl border border-gray-200"
                />
              ))}
            </div>
          )}

          <div className="bg-white border border-gray-200 p-5 rounded-2xl mb-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-3 border-b pb-2">
              {lang === 'bn' ? 'বিস্তারিত পরামর্শ' : 'Detailed Advice'}
            </h3>
            <div className="text-gray-700 text-sm leading-relaxed prose prose-sm max-w-none prose-headings:text-green-800 prose-strong:text-gray-900">
              <ReactMarkdown>{result.analysis}</ReactMarkdown>
            </div>
          </div>

          {/* Inline chat */}
          <div className="bg-white border border-gray-200 p-5 rounded-2xl mb-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
              <MessageSquare size={18} className="text-green-700" />
              {lang === 'bn' ? 'এই রোগ সম্পর্কে জিজ্ঞাসা করুন' : 'Ask about this disease'}
            </h3>

            <div className="space-y-3 max-h-64 overflow-y-auto mb-3 pr-1">
              {chatMessages.length === 0 && !chatLoading && (
                <p className="text-sm text-gray-500">
                  {lang === 'bn'
                    ? 'এই রোগ, চিকিৎসা বা প্রতিকার সম্পর্কে আপনার প্রশ্ন লিখুন...'
                    : 'Ask any question about this disease or treatment...'}
                </p>
              )}

              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                      m.sender === 'user'
                        ? 'bg-[#1b5e20] text-white rounded-tr-none'
                        : 'bg-gray-50 border border-gray-200 text-gray-800 rounded-tl-none'
                    }`}
                  >
                    <ReactMarkdown>{m.text}</ReactMarkdown>
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-50 border border-gray-200 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-green-700 text-sm">
                    <Loader2 size={14} className="animate-spin" />
                    {lang === 'bn' ? 'ভাবছে...' : 'Thinking...'}
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleInlineChatSend} className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={lang === 'bn' ? 'এখানে লিখুন...' : 'Type here...'}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-700"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="bg-green-700 text-white p-2.5 rounded-xl shadow-md disabled:bg-gray-400 transition"
              >
                <Send size={18} />
              </button>
            </form>
          </div>

          <div className="flex gap-3 mb-6">
            <button
              onClick={handleSaveAdvice}
              className="flex-1 bg-white border border-gray-300 text-gray-800 py-3 rounded-xl flex items-center justify-center gap-2 font-semibold shadow-sm hover:bg-gray-50 transition"
            >
              <Bookmark size={18} className="text-green-700" />
              {lang === 'bn' ? 'সংরক্ষণ' : 'Save'}
            </button>
            <button
              onClick={handleAskAI}
              className="flex-1 bg-white border border-gray-300 text-gray-800 py-3 rounded-xl flex items-center justify-center gap-2 font-semibold shadow-sm hover:bg-gray-50 transition"
            >
              <MessageSquare size={18} className="text-green-700" />
              {lang === 'bn' ? 'পূর্ণ চ্যাটে যান' : 'Open Full Chat'}
            </button>
          </div>

          <button
            onClick={handleNewScan}
            className="w-full text-center text-gray-500 text-sm underline mt-2"
          >
            {lang === 'bn' ? 'নতুন ছবি স্ক্যান করুন' : 'Scan new image'}
          </button>
        </div>
      )}
    </div>
  );
};

export default DiseasePage;