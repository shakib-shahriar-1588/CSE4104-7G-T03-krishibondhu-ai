import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Leaf, ArrowLeft, Mail, Key, Lock } from 'lucide-react';
import api from '../api/axios'; 

const ForgotPasswordPage = () => {
  const [step, setStep] = useState(1); 
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError(''); setMessage(''); setLoading(true);
    try {
      await api.post('/auth/request-otp', { email });
      setMessage('OTP sent to your email! Please check your inbox.');
      setStep(2); 
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(''); setMessage(''); setLoading(true);
    try {
      await api.post('/auth/verify-otp', { email, otp, newPassword });
      setMessage('Password reset successful! Redirecting to login...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-md w-full max-w-md border border-gray-100 relative">
        
        <Link to="/login" className="absolute top-6 left-6 text-gray-400 hover:text-green-700 transition">
          <ArrowLeft size={24} />
        </Link>

        <div className="flex justify-center mb-6 mt-4">
          <Leaf size={48} className="text-green-700" />
        </div>
        
        <h2 className="text-2xl font-bold text-center mb-2 text-gray-800">
          {step === 1 ? 'Forgot Password' : 'Enter OTP'}
        </h2>
        <p className="text-center text-gray-500 text-sm mb-6">
          {step === 1 ? 'Enter your email to receive a 6-digit OTP.' : `Enter the OTP sent to ${email}`}
        </p>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        {message && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{message}</div>}

        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-green-700"
                  placeholder="your@email.com"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-green-700 text-white font-bold py-3 rounded-xl hover:bg-green-800 transition disabled:bg-gray-400">
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">6-Digit OTP</label>
              <div className="relative">
                <Key size={18} className="absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  maxLength="6"
                  className="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-green-700 tracking-widest text-lg"
                  placeholder="------"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength="6"
                  className="w-full border border-gray-300 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-green-700"
                  placeholder="••••••••"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-green-700 text-white font-bold py-3 rounded-xl hover:bg-green-800 transition disabled:bg-gray-400">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
            <button type="button" onClick={() => setStep(1)} className="w-full text-center text-sm text-gray-500 hover:underline mt-2">
              Didn't receive code? Try again.
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;