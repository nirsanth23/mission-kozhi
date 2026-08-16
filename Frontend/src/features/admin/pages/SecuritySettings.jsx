import React, { useState, useEffect } from 'react';
import { Shield, Save, CheckCircle2, AlertCircle, Loader2, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSecurityPolicy, updateSecurityPolicy } from '../../auth/services/authService';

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
  }, []);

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

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="max-w-4xl animate-in fade-in slide-in-from-bottom-2 duration-500">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <button 
            onClick={() => navigate('/admin/settings')}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-600 transition mb-1 text-xs font-medium"
          >
            <ChevronLeft size={14} /> Back to Settings
          </button>
          <h1 className="text-[26px] font-extrabold text-slate-900 leading-tight">Security Settings</h1>
          <p className="text-sm text-slate-400 mt-1">Configure system-wide password policies and security rules.</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-full text-[14px] font-semibold shadow-sm hover:shadow-md transition active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          Save Policy
        </button>
      </header>

      {error && (
        <div className="mb-6 p-4 bg-[#FDECEC] border border-[#FADBD8] rounded-2xl flex items-center gap-3 text-[#E74C3C] text-sm">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-[#E8F8F5] border border-[#D1F2EB] rounded-2xl flex items-center gap-3 text-[#16A085] text-sm">
          <CheckCircle2 size={18} />
          Security policy updated successfully!
        </div>
      )}

      <div className="grid gap-6">
        {/* Password Policy Card */}
        <div className="rounded-3xl bg-white shadow-card overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-50 flex items-center gap-3 bg-slate-50/30">
            <div className="p-2 bg-blue-50 rounded-xl">
              <Shield className="text-primary" size={20} />
            </div>
            <h2 className="text-[17px] font-bold text-slate-800">Password Requirements</h2>
          </div>

          <div className="p-8 space-y-8">
            {/* Minimum Length */}
            <div className="flex items-center justify-between pb-6 border-b border-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Minimum Password Length</h3>
                <p className="text-xs text-slate-400 mt-1">Passwords shorter than this will be rejected.</p>
              </div>
              <div className="flex items-center gap-3">
                <input 
                  type="range" 
                  min="6" 
                  max="20" 
                  value={policy.minLength}
                  onChange={(e) => setPolicy({...policy, minLength: parseInt(e.target.value)})}
                  className="w-32 accent-primary"
                />
                <span className="w-8 h-8 flex items-center justify-center bg-slate-100 rounded-lg text-sm font-bold text-slate-700">
                  {policy.minLength}
                </span>
              </div>
            </div>

            {/* Logical Swiches */}
            <div className="grid sm:grid-cols-2 gap-x-12 gap-y-8">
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

        {/* Automatic Session Timeout Card */}
        <div className="rounded-3xl bg-white shadow-card overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-50 flex items-center gap-3 bg-slate-50/30">
            <div className="p-2 bg-blue-50 rounded-xl">
              <Shield className="text-primary" size={20} />
            </div>
            <h2 className="text-[17px] font-bold text-slate-800">Session Security</h2>
          </div>

          <div className="p-8">
            <div className="flex flex-col gap-3">
              <label className="text-[14px] font-bold text-slate-800">Automatic Session Timeout</label>
              <p className="text-[13px] text-slate-400 leading-relaxed">To protect sensitive patient data, staff sessions will automatically end after a period of inactivity.</p>
              <select
                value={policy.sessionTimeoutMinutes || 30}
                onChange={(e) => setPolicy({...policy, sessionTimeoutMinutes: parseInt(e.target.value)})}
                className="bg-[#F0F5F9] border border-gray-100 rounded-xl px-4 py-3.5 text-[14px] outline-none max-w-xs focus:ring-2 focus:ring-blue-100 transition-all"
              >
                <option value="15">15 Minutes</option>
                <option value="30">30 Minutes</option>
                <option value="60">60 Minutes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Future placeholders */}
        <div className="rounded-3xl border-2 border-dashed border-slate-100 p-8 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
                <Shield className="text-slate-300" size={24} />
            </div>
            <p className="text-sm font-bold text-slate-400">Multi-Factor Authentication (MFA)</p>
            <p className="text-xs text-slate-300 mt-1 max-w-xs">Additional security measures like SMS or Email verification can be enabled here in the future.</p>
        </div>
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
