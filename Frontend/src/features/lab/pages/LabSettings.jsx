import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { changePassword, logout } from '../../auth/services/authService';

function LabSettings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (formData.newPassword !== formData.confirmPassword) {
      setError("New passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await changePassword(formData.currentPassword, formData.newPassword);
      setSuccess(true);
      
      // Delay logout to show success message
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 2000);
      
    } catch (err) {
      setError(err.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar aria-label="Sidebar navigation" />

        <div className="flex-1 overflow-auto">
          <div className="px-8 py-8 max-w-4xl">
            <header className="mb-8">
              <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
              <p className="text-gray-500 mt-1">Manage your account preferences and security</p>
            </header>

            <div className="grid gap-8">
              {/* Password Change Card */}
              <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 overflow-hidden">
                <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/30 flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Lock className="text-[#2aa7ff]" size={20} />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-800">Change Password</h2>
                </div>

                <div className="p-8">
                  {success ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center animate-in fade-in zoom-in duration-300">
                      <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
                        <CheckCircle2 className="text-green-500" size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Password Changed!</h3>
                      <p className="text-gray-500 mt-2">
                        Your password has been updated successfully.<br />
                        You will be redirected to the login page shortly.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6 max-w-md">
                      {error && (
                        <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600 text-sm">
                          <AlertCircle size={18} className="shrink-0 mt-0.5" />
                          <p>{error}</p>
                        </div>
                      )}

                      <div className="space-y-4">
                        {/* Current Password */}
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium text-gray-700">Current Password</label>
                          <div className="relative">
                            <input
                              type={showCurrent ? "text" : "password"}
                              required
                              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2aa7ff]/20 focus:border-[#2aa7ff] transition"
                              placeholder="Enter current password"
                              value={formData.currentPassword}
                              onChange={(e) => setFormData({...formData, currentPassword: e.target.value})}
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrent(!showCurrent)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>

                        {/* New Password */}
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium text-gray-700">New Password</label>
                          <div className="relative">
                            <input
                              type={showNew ? "text" : "password"}
                              required
                              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2aa7ff]/20 focus:border-[#2aa7ff] transition"
                              placeholder="Min. 8 characters"
                              value={formData.newPassword}
                              onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNew(!showNew)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>

                        {/* Confirm Password */}
                        <div className="space-y-1.5">
                          <label className="text-sm font-medium text-gray-700">Confirm New Password</label>
                          <div className="relative">
                            <input
                              type={showConfirm ? "text" : "password"}
                              required
                              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2aa7ff]/20 focus:border-[#2aa7ff] transition"
                              placeholder="Repeat new password"
                              value={formData.confirmPassword}
                              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirm(!showConfirm)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 px-6 bg-[#2aa7ff] hover:bg-[#0a84ff] text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-70"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="animate-spin" size={20} />
                            Updating...
                          </>
                        ) : (
                          'Update Password'
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Other settings placeholders */}
              <div className="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 opacity-60">
                <h3 className="font-semibold text-gray-400 uppercase text-xs tracking-wider mb-2">Advanced Settings</h3>
                <p className="text-gray-400 text-sm">Two-factor authentication and other security settings will be available soon.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LabSettings;
