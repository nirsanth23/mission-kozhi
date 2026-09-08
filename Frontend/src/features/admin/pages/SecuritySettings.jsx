import React, { useState, useEffect } from 'react';
import { Shield, Save, CheckCircle2, AlertCircle, Loader2, ChevronLeft, Unlock, Lock, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSecurityPolicy, updateSecurityPolicy, changePassword, logout } from '../../auth/services/authService';
import { getLockedAccounts, unlockAccount } from '../../../services/adminService';
import Breadcrumbs from '../components/Breadcrumbs';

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

  // Admin's own password change — uses the shared /api/user/change-password
  // endpoint that the other staff portals already call.
  const [passData, setPassData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPass, setShowPass] = useState({ currentPassword: false, newPassword: false, confirmPassword: false });
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);
  const [loadingPass, setLoadingPass] = useState(false);

  const [lockedAccounts, setLockedAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [showLockedAccounts, setShowLockedAccounts] = useState(false);

  const [policy, setPolicy] = useState({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    sessionTimeoutMinutes: 30,
    mfaEnabledGlobally: false,
    mfaEnforcedRoles: '',
    mfaMethod: 'EMAIL',
    mfaCodeExpiryMinutes: 10,
    trustedDeviceDays: 14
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
      const data = await getSecurityPolicy() || {};
      setPolicy({
        minLength: data.minLength ?? 8,
        requireUppercase: data.requireUppercase ?? true,
        requireLowercase: data.requireLowercase ?? true,
        requireNumbers: data.requireNumbers ?? true,
        requireSpecialChars: data.requireSpecialChars ?? true,
        sessionTimeoutMinutes: data.sessionTimeoutMinutes ?? 30,
        mfaEnabledGlobally: data.mfaEnabledGlobally ?? false,
        mfaEnforcedRoles: data.mfaEnforcedRoles || '',
        mfaMethod: data.mfaMethod || 'EMAIL',
        mfaCodeExpiryMinutes: (data.mfaCodeExpiryMinutes !== undefined && data.mfaCodeExpiryMinutes !== null) ? data.mfaCodeExpiryMinutes : 10,
        trustedDeviceDays: (data.trustedDeviceDays !== undefined && data.trustedDeviceDays !== null) ? data.trustedDeviceDays : 14
      });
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

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError('');

    if (passData.newPassword !== passData.confirmPassword) {
      setPassError("New passwords do not match");
      return;
    }

    if (passData.newPassword === passData.currentPassword) {
      setPassError("New password must be different from your current password");
      return;
    }

    setLoadingPass(true);
    try {
      await changePassword(passData.currentPassword, passData.newPassword);
      setPassSuccess(true);

      // The backend clears every staff session on success, so the current
      // token is already dead — sign out and return to login.
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 2000);
    } catch (err) {
      setPassError(err.message || "Failed to update password");
    } finally {
      setLoadingPass(false);
    }
  };

  const [activeTab, setActiveTab] = useState('password');

  if (loading) {
    return (
      <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full p-6 space-y-6 animate-in fade-in duration-300">
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="animate-spin text-[#061E8A]" size={36} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="w-full p-6 space-y-6 animate-in fade-in duration-300 pb-12">

      {/* Top Header Section */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 mb-8">
        <div>
          <Breadcrumbs
            items={[
              { label: "Settings", to: "/admin/settings/hospital-profile" },
              { label: "Security & Permissions" }
            ]}
          />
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
              onClick={() => setActiveTab('mfa')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'mfa' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              MFA Policy
            </button>
            <button
              onClick={() => setActiveTab('locked')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'locked' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              Locked Accounts
            </button>
            <button
              onClick={() => setActiveTab('myPassword')}
              className={`px-5 py-2 text-[14px] font-semibold rounded-lg transition-all ${activeTab === 'myPassword' ? 'bg-[#061E8A] text-white shadow-sm' : 'text-gray-500 hover:text-[#061E8A] hover:bg-slate-50'}`}
            >
              My Password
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
                className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                <span>{saving ? "Saving..." : "Save Policy"}</span>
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
                    onChange={(e) => setPolicy({ ...policy, minLength: parseInt(e.target.value) })}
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
                  onChange={(val) => setPolicy({ ...policy, requireUppercase: val })}
                />
                <PolicyToggle
                  label="Require Lowercase"
                  description="At least one character must be lowercase (a-z)."
                  value={policy.requireLowercase}
                  onChange={(val) => setPolicy({ ...policy, requireLowercase: val })}
                />
                <PolicyToggle
                  label="Require Numbers"
                  description="Password must contain at least one digit (0-9)."
                  value={policy.requireNumbers}
                  onChange={(val) => setPolicy({ ...policy, requireNumbers: val })}
                />
                <PolicyToggle
                  label="Require Special Characters"
                  description="Must contain at least one symbol (!@#$%^&*)."
                  value={policy.requireSpecialChars}
                  onChange={(val) => setPolicy({ ...policy, requireSpecialChars: val })}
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
                className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                <span>{saving ? "Saving..." : "Save Settings"}</span>
              </button>
            </div>

            <div className="p-8">
              <div className="flex flex-col gap-3 max-w-xl">
                <label className="text-[15px] font-bold text-slate-800">Automatic Session Timeout</label>
                <p className="text-[13px] text-slate-500 leading-relaxed">
                  To protect sensitive patient data, staff sessions will automatically end after a period of inactivity. This applies to all logged-in staff members.
                </p>

                <div className="flex items-center justify-between mt-2 mb-1 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <div>
                    <p className="text-[14px] font-bold text-slate-800">Enforce Session Timeout</p>
                    <p className="text-[12px] text-slate-500 mt-1">Automatically log out inactive users</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={policy.sessionTimeoutMinutes > 0}
                      onChange={(e) => setPolicy({ ...policy, sessionTimeoutMinutes: e.target.checked ? 30 : 0 })}
                    />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#061E8A]"></div>
                  </label>
                </div>

                {policy.sessionTimeoutMinutes === 0 && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-[13px] text-rose-700 font-medium">
                    <strong className="font-bold text-rose-800">Warning:</strong> Disabling session timeouts poses a security risk and is not recommended for standard user accounts.
                  </div>
                )}

                {policy.sessionTimeoutMinutes > 0 && (
                  <div className="mt-2">
                    <label className="text-[13px] font-bold text-slate-700 block mb-2">Timeout Duration</label>
                    <select
                      value={policy.sessionTimeoutMinutes || 30}
                      onChange={(e) => setPolicy({ ...policy, sessionTimeoutMinutes: parseInt(e.target.value) })}
                      className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[14px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                    >
                      <option value="15">15 Minutes</option>
                      <option value="30">30 Minutes</option>
                      <option value="60">60 Minutes</option>
                      <option value="120">2 Hours</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MFA POLICY TAB */}
        {activeTab === 'mfa' && (
          <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-purple-50/80 rounded-xl">
                  <Shield className="text-purple-600" size={22} />
                </div>
                <div>
                  <h2 className="text-[18px] font-extrabold text-slate-800">MFA Policy</h2>
                  <p className="text-[13px] text-slate-500 mt-0.5">Configure multi-factor authentication requirements.</p>
                </div>
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                <span>{saving ? "Saving..." : "Save Policy"}</span>
              </button>
            </div>

            <div className="p-8 space-y-8">
              {/* Enable MFA */}
              <div className="flex items-start justify-between pb-6 border-b border-slate-100">
                <div className="max-w-[70%]">
                  <h3 className="text-[15px] font-bold text-slate-800">Enable MFA</h3>
                  <p className="text-[13px] text-slate-500 mt-1">Require multi-factor authentication organization-wide.</p>
                </div>
                <button
                  onClick={() => setPolicy({ ...policy, mfaEnabledGlobally: !policy.mfaEnabledGlobally })}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${policy.mfaEnabledGlobally ? 'bg-primary' : 'bg-slate-200'}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${policy.mfaEnabledGlobally ? 'translate-x-5' : 'translate-x-0'}`}
                  />
                </button>
              </div>

              {/* Enforced Roles */}
              <div className="pb-6 border-b border-slate-100">
                <h3 className="text-[15px] font-bold text-slate-800">Enforced for Roles</h3>
                <p className="text-[13px] text-slate-500 mt-1 mb-4">Select the user roles for which MFA will be enforced.</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {['ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'LAB_TECHNICIAN', 'RECEPTIONIST'].map((role) => {
                    const rolesArray = typeof policy.mfaEnforcedRoles === 'string'
                      ? policy.mfaEnforcedRoles.split(',').map(r => r.trim()).filter(Boolean)
                      : [];
                    const isChecked = rolesArray.includes(role);

                    const handleRoleToggle = () => {
                      let newRoles;
                      if (isChecked) {
                        newRoles = rolesArray.filter(r => r !== role);
                      } else {
                        newRoles = [...rolesArray, role];
                      }
                      setPolicy({ ...policy, mfaEnforcedRoles: newRoles.join(',') });
                    };

                    return (
                      <label key={role} className="flex items-center gap-3 cursor-pointer p-3 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={handleRoleToggle}
                          className="w-4.5 h-4.5 text-[#061E8A] border-slate-300 rounded focus:ring-[#061E8A] accent-[#061E8A]"
                        />
                        <span className="text-[13px] font-semibold text-slate-700">{role.replace('_', ' ')}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Verification Method */}
              <div className="flex flex-col gap-3 max-w-xl pb-6 border-b border-slate-100">
                <label className="text-[15px] font-bold text-slate-800">Verification Method</label>
                <p className="text-[13px] text-slate-500 leading-relaxed">
                  Select the default delivery method for multi-factor authentication codes.
                </p>
                <div className="mt-1">
                  <select
                    value={policy.mfaMethod || 'EMAIL'}
                    onChange={(e) => setPolicy({ ...policy, mfaMethod: e.target.value })}
                    className="h-11 w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[14px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all cursor-pointer"
                  >
                    <option value="EMAIL">Email OTP</option>
                  </select>
                </div>
              </div>

              {/* Code Expiry & Remember Device */}
              <div className="grid md:grid-cols-2 gap-8 pb-4">
                <div className="flex flex-col gap-3">
                  <label className="text-[15px] font-bold text-slate-800">Code Expiry (Minutes)</label>
                  <p className="text-[13px] text-slate-500 leading-relaxed">
                    Set the validity period of the generated verification code.
                  </p>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={policy.mfaCodeExpiryMinutes !== undefined ? policy.mfaCodeExpiryMinutes : 5}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setPolicy({ ...policy, mfaCodeExpiryMinutes: Math.min(5, Math.max(1, val)) });
                    }}
                    className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[14px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <label className="text-[15px] font-bold text-slate-800">Remember Device (Days)</label>
                  <p className="text-[13px] text-slate-500 leading-relaxed">
                    Set how long a user's device will be trusted after a successful MFA validation.
                  </p>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={policy.trustedDeviceDays !== undefined ? policy.trustedDeviceDays : 14}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setPolicy({ ...policy, trustedDeviceDays: Math.min(30, Math.max(1, val)) });
                    }}
                    className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3.5 text-[14px] font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                  />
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
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold">
                                {acc.role}
                              </span>
                              {acc.lockType && (
                                <span className={`px-2 py-1.5 rounded-lg text-xs font-bold ${acc.lockType === 'MFA' ? 'bg-purple-100 text-purple-700 border border-purple-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
                                  {acc.lockType}
                                </span>
                              )}
                            </div>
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

        {/* MY PASSWORD TAB */}
        {activeTab === 'myPassword' && (
          <div className="rounded-3xl bg-white shadow-sm border border-slate-100 overflow-hidden max-w-2xl">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center gap-3 bg-slate-50/50">
              <div className="p-2.5 bg-blue-50/80 rounded-xl">
                <KeyRound className="text-blue-600" size={22} />
              </div>
              <div>
                <h2 className="text-[18px] font-extrabold text-slate-800">Change My Password</h2>
                <p className="text-[13px] text-slate-500 mt-0.5">Update the password for your own admin account.</p>
              </div>
            </div>

            <div className="p-8">
              {passSuccess ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4 border border-emerald-100">
                    <CheckCircle2 className="text-emerald-500" size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 mb-1">Password Updated</h3>
                  <p className="text-slate-500 text-sm max-w-xs">
                    For your security you have been signed out. Redirecting you to the login page...
                  </p>
                </div>
              ) : (
                <form onSubmit={handlePasswordSubmit} className="space-y-5">
                  <p className="text-[13px] text-slate-500 -mt-1">
                    Your new password must satisfy the policy configured under
                    <span className="font-semibold text-slate-700"> Password Requirements</span>.
                    Changing it signs you out of all active sessions.
                  </p>

                  {passError && (
                    <div className="p-4 bg-[#FDECEC] border border-[#FADBD8] rounded-2xl flex items-center gap-3 text-[#E74C3C] text-sm font-medium">
                      <AlertCircle size={18} />
                      {passError}
                    </div>
                  )}

                  {[
                    { key: 'currentPassword', label: 'Current Password' },
                    { key: 'newPassword', label: 'New Password' },
                    { key: 'confirmPassword', label: 'Confirm New Password' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="block text-[13px] font-bold text-slate-700 mb-1.5">{label}</label>
                      <div className="relative">
                        <input
                          type={showPass[key] ? 'text' : 'password'}
                          value={passData[key]}
                          onChange={(e) => {
                            setPassData({ ...passData, [key]: e.target.value });
                            setPassError('');
                          }}
                          disabled={loadingPass}
                          required
                          autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
                          className="w-full px-4 py-3 pr-11 border border-slate-200 rounded-xl text-[14px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all disabled:bg-slate-50"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowPass({ ...showPass, [key]: !showPass[key] })}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          aria-label={showPass[key] ? 'Hide password' : 'Show password'}
                        >
                          {showPass[key] ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="submit"
                    disabled={loadingPass}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loadingPass ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                    <span>{loadingPass ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </form>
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
