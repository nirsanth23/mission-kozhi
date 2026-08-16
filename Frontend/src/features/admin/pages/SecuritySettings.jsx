import React, { useState, useEffect } from 'react';
import { Shield, Save, CheckCircle2, AlertCircle, Loader2, ChevronLeft, Unlock, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSecurityPolicy, updateSecurityPolicy } from '../../auth/services/authService';
import { getLockedAccounts, unlockAccount } from '../../../services/adminService';

/* -- Inject Poppins -- */
if (!document.getElementById("poppins-font")) {
    const link = document.createElement("link");
    link.id = "poppins-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
}

function SecuritySettings() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [lockedAccounts, setLockedAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [showLockedAccounts, setShowLockedAccounts] = useState(false);

  const [policy, setPolicy] = useState({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    sessionTimeoutMinutes: 30
  });

  useEffect(() => {
    fetchPolicy();
    fetchLockedAccounts();
  }, []);

  const fetchLockedAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const { data } = await getLockedAccounts();
      setLockedAccounts(data);
    } catch (err) {
      console.error("Failed to load locked accounts", err);
    } finally {
      setLoadingAccounts(false);
    }
  };

  const handleUnlock = async (id) => {
    try {
      await unlockAccount(id);
      fetchLockedAccounts();
    } catch (err) {
      console.error("Failed to unlock account", err);
    }
  };

  const fetchPolicy = async () => {
    try {
      const data = await getSecurityPolicy();
      setPolicy(data);
    } catch (err) {
      setError("Failed to load security policy.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess(false);
    try {
      await updateSecurityPolicy(policy);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError("Failed to update security policy.");
    } finally {
      setSaving(false);
    }
  };

  const [activeTab, setActiveTab] = useState('password');

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full animate-in fade-in slide-in-from-bottom-2 duration-500 pb-12">
      
      {/* Top Header Section */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-8">
        <div>
          <nav className="flex items-center gap-2 mb-2 text-xs font-bold tracking-widest text-slate-400 uppercase">
            <span className="cursor-pointer hover:text-primary transition-colors" onClick={() => navigate('/admin/settings')}>
              SETTINGS
            </span>
            <span className="text-slate-300">&gt;</span>
            <span className="text-[#061E8A]">SECURITY SETTINGS</span>
          </nav>
          <h1 className="text-[26px] font-bold text-[#061E8A] tracking-tight mb-1.5">Security Settings</h1>
          <p className="text-[14px] text-[#64748B] font-medium mt-1">Configure system-wide password policies and security rules.</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
            <button 
              onClick={() => setActiveTab('password')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'password' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              Password Requirements
            </button>
            <button 
              onClick={() => setActiveTab('session')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'session' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              Session Security
            </button>
            <button 
              onClick={() => setActiveTab('locked')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'locked' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              Locked Accounts
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-[#FDECEC] border border-[#FADBD8] rounded-2xl flex items-center gap-3 text-[#E74C3C] text-sm font-medium">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-[#E8F8F5] border border-[#D1F2EB] rounded-2xl flex items-center gap-3 text-[#16A085] text-sm font-medium">
          <CheckCircle2 size={18} />
          Security policy updated successfully!
        </div>
      )}

      {/* Tab Content */}
      <div className="w-full">
        
        {/* PASSWORD REQUIREMENTS TAB */}
        {activeTab === 'password' && (
          <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-50/80 rounded-xl">
                  <Shield className="text-blue-600" size={22} />
                </div>
                <div>
                  <h2 className="text-[18px] font-extrabold text-slate-800">Password Requirements</h2>
                  <p className="text-[13px] text-slate-500 mt-0.5">Define complexity rules for staff passwords.</p>
                </div>
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-[#061E8A] text-white px-6 py-2.5 rounded-xl text-[14px] font-bold shadow hover:bg-[#04155f] hover:shadow-md transition active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                Save Policy
              </button>
            </div>

            <div className="p-8 space-y-8">
              {/* Minimum Length */}
              <div className="flex items-center justify-between pb-6 border-b border-slate-100">
                <div>
                  <h3 className="text-[15px] font-bold text-slate-800">Minimum Password Length</h3>
                  <p className="text-[13px] text-slate-500 mt-1">Passwords shorter than this will be rejected.</p>
                </div>
                <div className="flex items-center gap-4">
                  <input 
                    type="range" 
                    min="6" 
                    max="20" 
                    value={policy.minLength}
                    onChange={(e) => setPolicy({...policy, minLength: parseInt(e.target.value)})}
                    className="w-40 accent-[#061E8A]"
                  />
                  <span className="w-10 h-10 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-xl text-[15px] font-bold text-slate-800">
                    {policy.minLength}
                  </span>
                </div>
              </div>

              {/* Logical Swiches */}
              <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                <PolicyToggle 
                  label="Require Uppercase" 
                  description="At least one character must be uppercase (A-Z)."
                  value={policy.requireUppercase}
                  onChange={(val) => setPolicy({...policy, requireUppercase: val})}
                />
                <PolicyToggle 
                  label="Require Lowercase" 
                  description="At least one character must be lowercase (a-z)."
                  value={policy.requireLowercase}
                  onChange={(val) => setPolicy({...policy, requireLowercase: val})}
                />
                <PolicyToggle 
                  label="Require Numbers" 
                  description="Password must contain at least one digit (0-9)."
                  value={policy.requireNumbers}
                  onChange={(val) => setPolicy({...policy, requireNumbers: val})}
                />
                <PolicyToggle 
                  label="Require Special Characters" 
                  description="Must contain at least one symbol (!@#$%^&*)."
                  value={policy.requireSpecialChars}
                  onChange={(val) => setPolicy({...policy, requireSpecialChars: val})}
                />
              </div>
            </div>
          </div>
        )}

        {/* SESSION SECURITY TAB */}
        {activeTab === 'session' && (
          <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50/80 rounded-xl">
                  <Shield className="text-indigo-600" size={22} />
                </div>
                <div>
                  <h2 className="text-[18px] font-extrabold text-slate-800">Session Security</h2>
                  <p className="text-[13px] text-slate-500 mt-0.5">Control inactivity timeouts for staff accounts.</p>
                </div>
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 bg-[#061E8A] text-white px-6 py-2.5 rounded-xl text-[14px] font-bold shadow hover:bg-[#04155f] hover:shadow-md transition active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                Save Settings
              </button>
            </div>

            <div className="p-8">
              <div className="flex flex-col gap-3 max-w-xl">
                <label className="text-[15px] font-bold text-slate-800">Automatic Session Timeout</label>
                <p className="text-[13px] text-slate-500 leading-relaxed">
                  To protect sensitive patient data, staff sessions will automatically end after a period of inactivity. This applies to all logged-in staff members.
                </p>
                <div className="mt-2">
                  <select
                    value={policy.sessionTimeoutMinutes || 30}
                    onChange={(e) => setPolicy({...policy, sessionTimeoutMinutes: parseInt(e.target.value)})}
                    className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[14px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                  >
                    <option value="15">15 Minutes</option>
                    <option value="30">30 Minutes</option>
                    <option value="60">60 Minutes</option>
                    <option value="120">2 Hours</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LOCKED ACCOUNTS TAB */}
        {activeTab === 'locked' && (
          <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-red-50/80 rounded-xl">
                  <Lock className="text-red-600" size={22} />
                </div>
                <div>
                  <h2 className="text-[18px] font-extrabold text-slate-800">Locked Accounts</h2>
                  <p className="text-[13px] text-slate-500 mt-0.5">Manage users locked out due to multiple failed logins (5 attempts).</p>
                </div>
              </div>
            </div>

            <div className="p-0">
              {loadingAccounts ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-slate-400" size={32} />
                </div>
              ) : lockedAccounts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                    <CheckCircle2 className="text-emerald-500" size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">All Clear</h3>
                  <p className="text-slate-500 text-sm max-w-xs">There are currently no locked accounts in the system.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 border-b border-slate-100">
                        <th className="py-4 px-8 text-xs font-bold text-slate-500 uppercase tracking-wider">Username</th>
                        <th className="py-4 px-8 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                        <th className="py-4 px-8 text-xs font-bold text-slate-500 uppercase tracking-wider">Failed Attempts</th>
                        <th className="py-4 px-8 text-xs font-bold text-slate-500 uppercase tracking-wider">Locked Until</th>
                        <th className="py-4 px-8 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lockedAccounts.map((acc) => (
                        <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-5 px-8 text-[15px] font-bold text-slate-800">{acc.username}</td>
                          <td className="py-5 px-8 text-[14px] text-slate-600">
                            <span className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold">
                              {acc.role}
                            </span>
                          </td>
                          <td className="py-5 px-8 text-[15px] font-extrabold text-red-500">{acc.failedLoginAttempts}</td>
                          <td className="py-5 px-8 text-[14px] font-medium text-slate-600">{new Date(acc.lockedUntil).toLocaleString()}</td>
                          <td className="py-5 px-8 text-right">
                            <button
                              onClick={() => handleUnlock(acc.id)}
                              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                            >
                              <Unlock size={16} />
                              Unlock Access
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

function PolicyToggle({ label, description, value, onChange }) {
  return (
    <div className="flex items-start justify-between">
      <div className="max-w-[80%]">
        <h3 className="text-sm font-bold text-slate-800">{label}</h3>
        <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${value ? 'bg-primary' : 'bg-slate-200'}`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${value ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </div>
  );
}

export default SecuritySettings;
