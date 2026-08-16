import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Bell, Shield, Save, Camera, Eye, EyeOff, Monitor, Smartphone, History, CheckCircle2, AlertCircle, Loader2, Edit3, X, RefreshCw, Settings } from 'lucide-react';
import { getLabProfile, updateLabProfile, getMySignature, uploadSignature, getLabDashboardStats } from '../services/labService';
import { changePassword, logout, getSecurityPolicy, getMyTrustedDevices, revokeMyTrustedDevice } from '../../auth/services/authService';
import { useNavigate, Link } from 'react-router-dom';
import SignatureCanvas from 'react-signature-canvas';
import Swal from 'sweetalert2';

const LabSettings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const fileInputRef = useRef(null);

  // Profile data and editing state
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [assignedLab, setAssignedLab] = useState('');
  const [profilePic, setProfilePic] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [dashStats, setDashStats] = useState({ completed: 0, inProgress: 0, pending: 0 });

  // Password change form state
  const [loadingPass, setLoadingPass] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passData, setPassData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Notification preferences state
  const [notifAppt, setNotifAppt] = useState(true);
  const [notifReport, setNotifReport] = useState(true);
  const [notifSound, setNotifSound] = useState(false);

  // Security settings state
  const [policyTimeout, setPolicyTimeout] = useState("30");
  const [trustedDevices, setTrustedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  // Signature state
  const [signatureUrl, setSignatureUrl] = useState('');
  const [loadingSignature, setLoadingSignature] = useState(true);
  const [savingSig, setSavingSig] = useState(false);
  const sigCanvasRef = useRef(null);

  const fetchSignature = async () => {
    try {
      setLoadingSignature(true);
      const data = await getMySignature();
      setSignatureUrl(data.signatureUrl || '');
    } catch (e) {
      console.error("Failed to load signature:", e);
    } finally {
      setLoadingSignature(false);
    }
  };

  const [isDrawing, setIsDrawing] = useState(false);

  const handleSaveSignature = async () => {
    if (!sigCanvasRef.current || sigCanvasRef.current.isEmpty()) {
      Swal.fire({
        icon: 'warning',
        title: 'Empty Signature',
        text: 'Please draw your signature before saving.',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    try {
      setSavingSig(true);
      const canvas = sigCanvasRef.current.getCanvas();
      
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error("Could not capture drawing canvas."));
        }, 'image/png');
      });

      const file = new File([blob], `signature_${Date.now()}.png`, { type: 'image/png' });
      await uploadSignature(file);

      Swal.fire({
        icon: 'success',
        title: 'Signature Saved',
        text: 'Your digital signature has been updated successfully.',
        timer: 2000,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
      setIsDrawing(false);
      fetchSignature();
    } catch (error) {
      console.error("Signature save error:", error);
      Swal.fire({
        icon: 'error',
        title: 'Upload Failed',
        text: error.response?.data?.message || error.message || 'Could not upload signature.',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setSavingSig(false);
    }
  };

  // Fetch profile and signature on initial load
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoadingProfile(true);
        const data = await getLabProfile();
        setProfile(data);
        setName(data.fullName || data.name || '');
        setPhone(data.phoneNumber || data.phone || '');
        setEmail(data.emailAddress || data.email || '');
        setAssignedLab(data.assignedLab || '');
        if (data.profilePic) {
          setProfilePic(data.profilePic);
        }
      } catch (error) {
        console.error('Failed to load lab tech profile:', error);
      } finally {
        setLoadingProfile(false);
      }
    };

    const loadPolicy = async () => {
      try {
        const policyData = await getSecurityPolicy();
        if (policyData && policyData.sessionTimeoutMinutes) {
          setPolicyTimeout(policyData.sessionTimeoutMinutes);
        }
      } catch (err) {
        console.error('Failed to load security policy:', err);
      }
    };

    loadProfile();
    loadPolicy();
    fetchSignature();
    getLabDashboardStats().then(s => setDashStats({
      completed: s?.myCompleted || 0,
      inProgress: s?.myInProgress || 0,
      pending: s?.pendingTests || 0
    })).catch(() => {});
  }, []);

  const loadDevices = async () => {
    try {
      setLoadingDevices(true);
      const data = await getMyTrustedDevices();
      setTrustedDevices(data || []);
    } catch (err) {
      console.error('Failed to load trusted devices:', err);
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleRevokeDevice = async (deviceId) => {
    try {
      const result = await Swal.fire({
        title: 'Are you sure?',
        text: "This device will no longer be trusted for MFA bypass.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#061E8A',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, remove it!'
      });

      if (result.isConfirmed) {
        await revokeMyTrustedDevice(deviceId);
        Swal.fire({
          icon: 'success',
          title: 'Removed!',
          text: 'Trusted device has been removed.',
          timer: 2000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        loadDevices();
      }
    } catch (err) {
      console.error('Failed to revoke device:', err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to remove trusted device.',
        confirmButtonColor: '#061E8A'
      });
    }
  };

  useEffect(() => {
    if (activeTab === 'privacy') {
      loadDevices();
    }
  }, [activeTab]);

  const tabs = [
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'security', name: 'Security', icon: Lock },
    { id: 'signature', name: 'Signature', icon: Edit3 },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'privacy', name: 'Privacy', icon: Shield },
  ];

  const handleProfileClick = () => {
    if (isEditMode) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfilePic(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');
      await updateLabProfile({
        phone,
        profilePic
      });
      setSaveMessage('Profile updated successfully!');
      setIsEditMode(false);
      // Dispatch custom event to notify Sidebar to refresh profile
      window.dispatchEvent(new CustomEvent('labProfileUpdated'));
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      setSaveMessage('Failed to update profile. Please try again.');
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    // Reset fields to original values
    if (profile) {
      setPhone(profile.phone || '');
      setProfilePic(profile.profilePic || '');
    }
    setSaveMessage('');
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassError('');

    if (passData.newPassword !== passData.confirmPassword) {
      setPassError("New passwords do not match");
      return;
    }

    setLoadingPass(true);
    try {
      await changePassword(passData.currentPassword, passData.newPassword);
      setPassSuccess(true);

      // Delay logout to show success message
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

  return (

        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-6xl mx-auto flex flex-col gap-6 h-full">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
              <span>›</span>
              <span className="text-gray-600 font-semibold">Settings</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                  <Settings className="text-[#061E8A]" size={26} />
                  Settings
                </h1>
                <p className="text-sm text-gray-400 font-medium mt-0.5">
                  Manage your profile, preferences and lab configuration
                </p>
              </div>
            </div>

            <div className="flex flex-1 gap-8 min-h-0">
              {/* Sidebar navigation tabs */}
              <div className="w-[220px] flex flex-col gap-2 shrink-0">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-[13px] transition-all ${activeTab === tab.id ? 'bg-[#061E8A] text-white shadow-md' : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                        }`}
                    >
                      <Icon size={18} />
                      {tab.name}
                    </button>
                  );
                })}
              </div>

              {/* Main settings content panel */}
              <div className="flex-1 bg-white rounded-[2rem] shadow-[4px_0_20px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">

                {activeTab === 'profile' && (
                  <div className="flex flex-col h-full overflow-y-auto">
                    {loadingProfile ? (
                      <div className="flex items-center gap-2 text-gray-500 p-10">
                        <Loader2 className="animate-spin" size={20} />
                        Loading technician profile...
                      </div>
                    ) : profile ? (
                      <div className="flex flex-col gap-0">

                        {/* ── HERO BANNER ─────────────────────────────────────────────── */}
                        <div className="relative bg-gradient-to-br from-[#061E8A] to-[#0A2FA8] rounded-t-[2rem] px-8 pt-8 pb-16 overflow-hidden">
                          {/* Subtle decorative circles */}
                          <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
                          <div className="absolute -bottom-12 -left-4 w-32 h-32 bg-white/5 rounded-full" />

                          <div className="relative flex items-center gap-6">
                            {/* Profile picture */}
                            <div
                              className={`relative group ${isEditMode ? 'cursor-pointer' : 'cursor-default'}`}
                              onClick={handleProfileClick}
                            >
                              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white/30 shadow-xl">
                                <img
                                  src={profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                                  alt="Lab Tech"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              {isEditMode && (
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 rounded-full">
                                  <Camera className="text-white" size={22} />
                                </div>
                              )}
                              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                              {/* Online dot */}
                              <span className="absolute bottom-1 right-1 w-4 h-4 bg-emerald-400 border-2 border-white rounded-full" />
                            </div>

                            {/* Name and role */}
                            <div className="flex flex-col gap-1.5">
                              <h2 className="text-2xl font-black text-white tracking-tight">{name || 'Unnamed Technician'}</h2>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold bg-white/15 text-white px-3 py-1 rounded-full">
                                  Lab Technician
                                </span>
                                <span className="text-xs font-bold bg-white/10 text-white/80 px-3 py-1 rounded-full">
                                  ID: {profile.labTechId}
                                </span>
                                {assignedLab && (
                                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-200 px-3 py-1 rounded-full">
                                    {assignedLab}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* ── STATS ROW (overlapping the hero banner bottom) ──────────── */}
                        <div className="px-8 -mt-8 relative z-10">
                          <div className="grid grid-cols-3 gap-4">
                            {[
                              { label: 'Tests Completed', value: dashStats.completed ?? 0, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                              { label: 'In Progress', value: dashStats.inProgress ?? 0, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
                              { label: 'Pending', value: dashStats.pending ?? 0, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-100' },
                            ].map((stat) => (
                              <div key={stat.label} className={`${stat.bg} border ${stat.border} rounded-2xl p-4 text-center shadow-sm`}>
                                <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
                                <p className="text-xs font-bold text-gray-500 mt-1">{stat.label}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* ── INFO + QUICK ACTIONS GRID ────────────────────────────────── */}
                        <div className="grid grid-cols-2 gap-4 px-8 mt-5">

                          {/* Contact Info card */}
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Contact Info</h4>
                            <div className="flex flex-col gap-2.5">
                              <div>
                                <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Email</p>
                                <p className="text-[13px] font-bold text-gray-700 mt-0.5">{email || '—'}</p>
                              </div>
                              <div>
                                <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Phone</p>
                                {isEditMode ? (
                                  <input
                                    type="text"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                    placeholder="Enter phone number"
                                    autoFocus
                                  />
                                ) : (
                                  <p className="text-[13px] font-bold text-gray-700 mt-0.5">{phone || '—'}</p>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Work Info card */}
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Work Info</h4>
                            <div className="flex flex-col gap-2.5">
                              <div>
                                <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Assigned Lab</p>
                                <p className="text-[13px] font-bold text-gray-700 mt-0.5">{assignedLab || '—'}</p>
                              </div>
                              <div>
                                <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Full Name</p>
                                <p className="text-[13px] font-bold text-gray-700 mt-0.5">{name || '—'}</p>
                              </div>
                            </div>
                          </div>

                        </div>

                        {/* ── QUICK ACTIONS ────────────────────────────────────────────── */}
                        <div className="px-8 mt-8 mb-6">
                          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Quick Actions</h4>
                            <div className="flex gap-3 flex-wrap">
                              <button
                                onClick={() => setActiveTab('security')}
                                className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all"
                              >
                                <Lock size={14} />
                                Change Password
                              </button>
                              <button
                                onClick={() => setActiveTab('signature')}
                                className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all"
                              >
                                <Edit3 size={14} />
                                Manage Signature
                              </button>
                              <button
                                onClick={() => setActiveTab('notifications')}
                                className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all"
                              >
                                <Bell size={14} />
                                Notifications
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* ── SAVE / EDIT BUTTONS ──────────────────────────────────────── */}
                        <div className="px-8 pb-8">
                          {saveMessage && (
                            <div className={`mb-3 py-3 px-4 rounded-xl text-[13px] font-medium flex items-center gap-2 ${
                              saveMessage.includes('successfully')
                                ? 'bg-green-50 text-green-700 border border-green-100'
                                : 'bg-red-50 text-red-700 border border-red-100'
                            }`}>
                              {saveMessage.includes('successfully') ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                              {saveMessage}
                            </div>
                          )}
                          <div className="flex gap-2">
                            {!isEditMode ? (
                              <button
                                onClick={() => setIsEditMode(true)}
                                className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041357] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all shadow-md active:scale-[0.98]"
                              >
                                <Edit3 size={16} />
                                Edit Profile
                              </button>
                            ) : (
                              <div className="flex gap-2">
                                <button
                                  onClick={handleSaveProfile}
                                  disabled={isSaving}
                                  className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041357] disabled:bg-gray-300 text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all shadow-md active:scale-[0.98]"
                                >
                                  {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                                  {isSaving ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  disabled={isSaving}
                                  className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-600 px-6 py-3 rounded-xl font-bold text-[13px] transition-all active:scale-[0.98]"
                                >
                                  <X size={16} />
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                      </div>
                    ) : (
                      <div className="text-red-500 p-10 flex items-center gap-2">
                        <AlertCircle size={20} />
                        Failed to load technician profile.
                      </div>
                    )}
                  </div>
                )}

                {/* Security settings panel */}
                {activeTab === 'security' && (
                  <div className="flex-1 overflow-y-auto p-10">
                    <div className="max-w-md animate-in fade-in duration-300">
                      <div className="flex items-center gap-3 mb-8">
                        <div className="p-2.5 bg-blue-50 rounded-xl">
                          <Lock className="text-[#061E8A]" size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Security Settings</h3>
                      </div>

                      {passSuccess ? (
                        <div className="flex flex-col items-center justify-center py-8 text-center animate-in zoom-in duration-300">
                          <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle2 className="text-green-500" size={32} />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900">Password Changed!</h3>
                          <p className="text-gray-500 mt-2 text-sm">
                            Your password has been updated successfully.<br />
                            Logging out and redirecting to login...
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-6">
                          {passError && (
                            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-600 text-sm">
                              <AlertCircle size={18} className="shrink-0 mt-0.5" />
                              <p>{passError}</p>
                            </div>
                          )}

                          <div className="relative flex flex-col gap-2">
                            <label className="text-[13px] font-bold text-gray-700">Current Password</label>
                            <input
                              type={showCurrentPass ? "text" : "password"}
                              value={passData.currentPassword}
                              onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                              required
                              className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12 focus:ring-2 focus:ring-blue-100"
                              placeholder="••••••••"
                            />
                            <button type="button" onClick={() => setShowCurrentPass(!showCurrentPass)} className="absolute right-4 top-10 text-gray-400">
                              {showCurrentPass ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          <div className="relative flex flex-col gap-2">
                            <label className="text-[13px] font-bold text-gray-700">New Password</label>
                            <input
                              type={showNewPass ? "text" : "password"}
                              value={passData.newPassword}
                              onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                              required
                              className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12 focus:ring-2 focus:ring-blue-100"
                              placeholder="Min. 8 characters"
                            />
                            <button type="button" onClick={() => setShowNewPass(!showNewPass)} className="absolute right-4 top-10 text-gray-400">
                              {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>
                          <div className="relative flex flex-col gap-2">
                            <label className="text-[13px] font-bold text-gray-700">Confirm New Password</label>
                            <input
                              type={showConfirmPass ? "text" : "password"}
                              value={passData.confirmPassword}
                              onChange={(e) => setPassData({ ...passData, confirmPassword: e.target.value })}
                              required
                              className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12 focus:ring-2 focus:ring-blue-100"
                              placeholder="Repeat new password"
                            />
                            <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-4 top-10 text-gray-400">
                              {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                          </div>

                          <button
                            type="submit"
                            disabled={loadingPass}
                            className="bg-[#061E8A] hover:bg-[#041357] text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-900/10 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                          >
                            {loadingPass ? <Loader2 className="animate-spin" size={18} /> : <Lock size={18} />}
                            {loadingPass ? 'Updating...' : 'Update Password'}
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                )}

                {/* Signature settings panel */}
                {activeTab === 'signature' && (
                  <div className="flex-1 overflow-y-auto p-10 font-['Poppins',sans-serif]">
                    <div className="max-w-2xl animate-in fade-in duration-300">
                      <div className="flex items-center gap-3 mb-8">
                        <div className="p-2.5 bg-blue-55 rounded-xl">
                          <Edit3 className="text-[#061E8A]" size={20} />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">Digital Signature Configuration</h3>
                          <p className="text-xs text-gray-500 mt-0.5">Manage the signature used to authorize and validate clinical lab reports.</p>
                        </div>
                      </div>

                      {loadingSignature ? (
                        <div className="flex items-center gap-2 text-gray-500 font-medium py-8">
                          <Loader2 className="animate-spin text-[#061E8A]" size={20} />
                          Loading signature data...
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {/* Active Signature Image Display */}
                          {signatureUrl && !isDrawing ? (
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active Digital Signature</h4>
                              <div className="border border-dashed border-gray-200 rounded-xl bg-gray-50/50 p-4 flex items-center justify-center h-40 max-w-md">
                                <img
                                  src={`/api/lab/reports/file/${signatureUrl.replace(/^\/?uploads\//, '')}`}
                                  alt="Active Signature"
                                  className="max-h-full max-w-full object-contain mix-blend-multiply"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentNode.innerHTML = `<span class="text-xs text-gray-400 font-semibold italic">Failed to render signature image file</span>`;
                                  }}
                                />
                              </div>
                              <div className="flex gap-3">
                                <button
                                  onClick={() => setIsDrawing(true)}
                                  className="bg-[#061E8A] hover:bg-[#041357] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.98]"
                                >
                                  Redraw Signature
                                </button>
                              </div>
                            </div>
                          ) : isDrawing ? (
                            /* Drawing Canvas Card */
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Draw Your Signature</h4>
                                <button
                                  onClick={() => setIsDrawing(false)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                  title="Cancel"
                                >
                                  <X size={18} />
                                </button>
                              </div>

                              <div className="border-2 border-dashed border-[#061E8A]/30 rounded-2xl bg-white p-3 max-w-lg shadow-inner">
                                <SignatureCanvas
                                  ref={sigCanvasRef}
                                  penColor="#061E8A"
                                  canvasProps={{
                                    width: 480,
                                    height: 160,
                                    className: 'sigCanvas w-full h-40 bg-white rounded-xl outline-none cursor-crosshair'
                                  }}
                                />
                              </div>

                              <p className="text-[11px] text-gray-400 max-w-md leading-relaxed">
                                Use your mouse, trackpad, or touchscreen to sign inside the dotted box above. Please sign clearly.
                              </p>

                              <div className="flex items-center gap-3 pt-2">
                                <button
                                  onClick={handleSaveSignature}
                                  disabled={savingSig}
                                  className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041357] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.98] disabled:opacity-50"
                                >
                                  {savingSig ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                                  {savingSig ? 'Saving...' : 'Save Signature'}
                                </button>

                                <button
                                  onClick={() => sigCanvasRef.current?.clear()}
                                  disabled={savingSig}
                                  className="flex items-center gap-2 border border-gray-200 text-gray-500 hover:bg-gray-50 px-5 py-2.5 rounded-xl font-bold text-xs transition-all"
                                >
                                  <RefreshCw size={14} />
                                  Clear Canvas
                                </button>

                                {signatureUrl && (
                                  <button
                                    onClick={() => setIsDrawing(false)}
                                    disabled={savingSig}
                                    className="text-xs font-bold text-gray-500 hover:text-gray-700 ml-2"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            /* No Signature Configure view */
                            <div className="bg-white rounded-2xl border border-gray-150 shadow-sm p-8 text-center max-w-md">
                              <div className="w-12 h-12 bg-blue-50 text-[#061E8A] rounded-2xl flex items-center justify-center mx-auto mb-4">
                                <Edit3 size={24} />
                              </div>
                              <h4 className="text-sm font-bold text-gray-800">No Signature Configured</h4>
                              <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                                You do not have a digital signature saved. Configured signatures are appended as sign-off authorization to reports you release.
                              </p>
                              <button
                                onClick={() => setIsDrawing(true)}
                                className="mt-5 bg-[#061E8A] hover:bg-[#041357] text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-[0.98]"
                              >
                                Draw My Signature
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Notification preferences panel */}
                {activeTab === 'notifications' && (
                  <div className="flex-1 overflow-y-auto p-10">
                    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 rounded-xl">
                          <Bell className="text-[#061E8A]" size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Notification Preferences</h3>
                      </div>

                      <div className="grid gap-4 max-w-2xl">
                        <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl">
                          <div className="flex gap-4 items-center">
                            <Monitor className="text-[#061E8A]" size={22} />
                            <div>
                              <p className="text-[14px] font-bold text-gray-800">New Lab Order Alerts</p>
                              <p className="text-[12px] text-gray-500">Get notified when a doctor requests a new test.</p>
                            </div>
                          </div>
                          <input type="checkbox" checked={notifAppt} onChange={() => setNotifAppt(!notifAppt)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                        </div>

                        <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl">
                          <div className="flex gap-4 items-center">
                            <Smartphone className="text-[#061E8A]" size={22} />
                            <div>
                              <p className="text-[14px] font-bold text-gray-800">Critical Value Alerts</p>
                              <p className="text-[12px] text-gray-500">Immediate notifications for critical lab results.</p>
                            </div>
                          </div>
                          <input type="checkbox" checked={notifReport} onChange={() => setNotifReport(!notifReport)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                        </div>

                        <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl">
                          <div className="flex gap-4 items-center">
                            <Bell className="text-[#061E8A]" size={22} />
                            <div>
                              <p className="text-[14px] font-bold text-gray-800">Alert Sounds</p>
                              <p className="text-[12px] text-gray-500">Play a sound for incoming urgent notifications.</p>
                            </div>
                          </div>
                          <input type="checkbox" checked={notifSound} onChange={() => setNotifSound(!notifSound)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Privacy settings panel */}
                {activeTab === 'privacy' && (
                  <div className="flex-1 overflow-y-auto p-10">
                    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 rounded-xl">
                          <Shield className="text-[#061E8A]" size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">Privacy & Security</h3>
                      </div>

                      <div className="grid gap-8 max-w-2xl">
                        <div className="flex flex-col gap-3">
                          <label className="text-[14px] font-bold text-gray-700">Automatic Session Timeout</label>
                          <p className="text-[13px] text-gray-500 leading-relaxed">To protect sensitive patient data, your session will automatically end after a period of inactivity.</p>
                          <div className="bg-[#F0F5F9] border border-gray-100 rounded-xl px-4 py-3.5 max-w-xs transition-all flex items-center">
                            <span className="text-[14px] font-bold text-gray-700">{policyTimeout} Minutes</span>
                            <span className="text-[12px] text-gray-500 ml-2">— set by your administrator</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl text-left">
                          <div className="flex gap-4 items-center">
                            <Shield className="text-[#061E8A]" size={22} />
                            <div>
                              <p className="text-[14px] font-bold text-gray-800">Two-Step Verification</p>
                              <p className="text-[12px] text-gray-550 mt-1 font-semibold">
                                {profile?.mfaEnabled 
                                  ? "Two-Step Verification: Enabled — required by your organization" 
                                  : "Two-Step Verification: Disabled — contact your administrator"}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-4 border border-gray-100 rounded-2xl p-5 bg-white text-left">
                          <div className="flex items-center gap-3">
                            <Smartphone className="text-[#061E8A]" size={22} />
                            <div>
                              <p className="text-[14px] font-bold text-gray-800">Remembered / Trusted Devices</p>
                              <p className="text-[12px] text-gray-550">Devices that skip the MFA prompt when logging in.</p>
                            </div>
                          </div>

                          {loadingDevices ? (
                            <p className="text-sm text-gray-500 animate-pulse">Loading trusted devices...</p>
                          ) : trustedDevices.length === 0 ? (
                            <p className="text-xs text-gray-450 italic">No trusted devices registered.</p>
                          ) : (
                            <div className="flex flex-col gap-3 mt-2">
                              {trustedDevices.map((device) => (
                                <div key={device.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                                  <div className="flex flex-col gap-0.5">
                                    <p className="text-[13px] font-bold text-gray-800">{device.deviceLabel || 'Unknown Device'}</p>
                                    <p className="text-[11px] text-gray-500">
                                      IP: {device.lastUsedIp || 'N/A'} • Expires: {device.expiresAt ? new Date(device.expiresAt).toLocaleDateString() : 'N/A'}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => handleRevokeDevice(device.id)}
                                    className="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors border-none cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="p-5 bg-blue-50/50 rounded-2xl flex gap-4 items-start border border-blue-100">
                          <History className="text-[#355B85] mt-1 shrink-0" size={20} />
                          <div>
                            <p className="text-[14px] font-bold text-[#355B85]">Security Auditing</p>
                            <p className="text-[13px] text-[#355B85]/80 leading-relaxed mt-1">
                              All laboratory data access and results submissions are encrypted and logged in accordance with hospital security protocols.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
  );
};

export default LabSettings;
