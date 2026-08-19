import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Bell, Shield, Save, Camera, Eye, EyeOff, Monitor, Smartphone, History, CheckCircle2, AlertCircle, Loader2, Edit3, X, Settings as SettingsIcon } from 'lucide-react';
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import { changePassword, logout, getSecurityPolicy, getMyTrustedDevices, revokeMyTrustedDevice } from '../../auth/services/authService';
import { useNavigate } from 'react-router-dom';
import AdminConfirmModal from '../../admin/components/AdminConfirmModal';

export default function NurseSettings() {
  const navigate = useNavigate();
  const { profile, updateProfile } = useNurseProfile();
  const [activeTab, setActiveTab] = useState('profile');
  const fileInputRef = useRef(null);

  // Nurse Profile States
  const [formData, setFormData] = useState({
    id: profile?.id || '',
    nurseId: profile?.nurseId || '',
    name: profile?.name || '',
    nic: profile?.nic || '',
    dob: profile?.dob || '',
    nurseCategory: profile?.nurseCategory || '',
    phone: profile?.phone || '',
    email: profile?.email || '',
    department: profile?.wardNumber || '',
    profileImage: profile?.imageUrl || ''
  });

  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [errors, setErrors] = useState({});

  // Revoke device modal state
  const [revokeModal, setRevokeModal] = useState({ open: false, deviceId: null });
  const [revokeSuccessModal, setRevokeSuccessModal] = useState(false);
  const [revokeErrorModal, setRevokeErrorModal] = useState(false);

  // Synchronize local form state with context profile updates
  useEffect(() => {
    if (profile) {
      setFormData({
        id: profile.id || '',
        nurseId: profile.nurseId || '',
        name: profile.name || '',
        nic: profile.nic || '',
        dob: profile.dob || '',
        nurseCategory: profile.nurseCategory || '',
        phone: profile.phone || '',
        email: profile.email || '',
        department: profile.wardNumber || '',
        profileImage: profile.imageUrl || ''
      });
    }
  }, [
    profile?.id,
    profile?.nurseId,
    profile?.name,
    profile?.nic,
    profile?.dob,
    profile?.nurseCategory,
    profile?.phone,
    profile?.email,
    profile?.wardNumber,
    profile?.imageUrl
  ]);

  // Password change states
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

  // Notification States
  const [notifCritical, setNotifCritical] = useState(true);
  const [notifMissing, setNotifMissing] = useState(false);

  // Privacy States
  const [policyTimeout, setPolicyTimeout] = useState("30");
  const [trustedDevices, setTrustedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  // Fetch security policy on mount
  useEffect(() => {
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
    
    const loadDevices = async () => {
      try {
        setLoadingDevices(true);
        const data = await getMyTrustedDevices();
        setTrustedDevices(data || []);
      } catch (err) {
        console.error("Failed to load trusted devices:", err);
      } finally {
        setLoadingDevices(false);
      }
    };

    loadPolicy();
    loadDevices();
  }, []);

  const tabs = [
    { id: 'profile', name: 'Profile', icon: User },
    { id: 'security', name: 'Security', icon: Lock },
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
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, profileImage: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateField = (field, value) => {
    let error = null;
    if (!value.trim()) {
      error = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
    }
    setErrors(prev => ({ ...prev, [field]: error }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async () => {
    if (!validate()) return;

    try {
      setIsSaving(true);
      setSaveMessage('');

      await nurseService.put(`/profile`, {
        id: formData.id,
        nurseId: formData.nurseId || formData.id,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        wardNumber: formData.department,
        profilePic: formData.profileImage,
        imageUrl: formData.profileImage
      });

      // Update local profile context
      updateProfile({
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        wardNumber: formData.department,
        imageUrl: formData.profileImage,
        profilePic: formData.profileImage
      });

      setSaveMessage('Profile updated successfully!');
      setIsEditMode(false);
      window.dispatchEvent(new CustomEvent('nurseProfileUpdated'));
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      setSaveMessage('Failed to update profile. Please try again.');
      console.error('Failed to update nurse profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    if (profile) {
      setFormData({
        id: profile.id || '',
        nurseId: profile.nurseId || '',
        name: profile.name || '',
        nic: profile.nic || '',
        dob: profile.dob || '',
        nurseCategory: profile.nurseCategory || '',
        phone: profile.phone || '',
        email: profile.email || '',
        department: profile.wardNumber || '',
        profileImage: profile.imageUrl || ''
      });
    }
    setErrors({});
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

  const handleRevokeDevice = (deviceId) => {
    setRevokeModal({ open: true, deviceId });
  };

  const confirmRevokeDevice = async () => {
    const { deviceId } = revokeModal;
    setRevokeModal({ open: false, deviceId: null });
    try {
      await revokeMyTrustedDevice(deviceId);
      setTrustedDevices(prev => prev.filter(d => d.id !== deviceId));
      setRevokeSuccessModal(true);
    } catch (err) {
      console.error("Failed to revoke device:", err);
      setRevokeErrorModal(true);
    }
  };

  return (
    <NurseLayout title="Settings">
      <div className="flex flex-col gap-6 h-full font-['Poppins',sans-serif] text-left animate-in fade-in duration-500">
        <div className="max-w-6xl w-full flex flex-col gap-6">
          
          {/* Title */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight flex items-center gap-2">
                <SettingsIcon className="text-[#061E8A]" size={26} />
                Settings
              </h1>
              <p className="text-sm text-gray-400 font-medium mt-0.5">
                Manage your profile, credentials and notification preferences
              </p>
            </div>
          </div>

          <div className="flex gap-8 min-h-0">
            
            {/* Sidebar navigation tabs */}
            <div className="w-[220px] flex flex-col gap-2 shrink-0">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-[13px] transition-all cursor-pointer ${
                      activeTab === tab.id 
                        ? 'bg-[#061E8A] text-white shadow-md border-none' 
                        : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
                    }`}
                  >
                    <Icon size={18} />
                    {tab.name}
                  </button>
                );
              })}
            </div>

            {/* Main settings content panel */}
            <div className="flex-1 bg-white rounded-[2rem] shadow-[4px_0_20px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col min-h-[500px]">

              {/* Profile Tab */}
              {activeTab === 'profile' && (
                <div className="flex flex-col h-full overflow-y-auto">
                  <div className="flex flex-col gap-0">

                    {/* ── HERO BANNER ─────────────────────────────────────────────── */}
                    <div className="relative bg-gradient-to-br from-[#061E8A] to-[#0A2FA8] rounded-t-[2rem] px-8 pt-8 pb-8 overflow-hidden text-left">
                      {/* Subtle decorative circles */}
                      <div className="absolute -top-8 -right-8 w-40 h-40 bg-white/5 rounded-full" />
                      <div className="absolute -bottom-12 -left-4 w-32 h-32 bg-white/5 rounded-full" />

                      <div className="relative flex items-center gap-6">
                        {/* Profile picture */}
                        <div
                          className={`relative group ${isEditMode ? 'cursor-pointer' : 'cursor-default'}`}
                          onClick={handleProfileClick}
                        >
                          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white/30 shadow-xl bg-gray-150">
                            {formData.profileImage ? (
                              <img
                                src={formData.profileImage}
                                alt="Nurse"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-[#FAFAFA] flex items-center justify-center">
                                <User size={48} className="text-[#061E8A]/25" />
                              </div>
                            )}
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
                          <h2 className="text-2xl font-black text-white tracking-tight">{formData.name || 'Unnamed Nurse'}</h2>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold bg-white/15 text-white px-3 py-1 rounded-full">
                              {formData.nurseCategory || 'Staff Nurse'}
                            </span>
                            <span className="text-xs font-bold bg-white/10 text-white/80 px-3 py-1 rounded-full">
                              ID: {formData.nurseId || formData.id || 'N/A'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── INFO + QUICK ACTIONS GRID ────────────────────────────────── */}
                    <div className="grid grid-cols-2 gap-4 px-8 mt-6 text-left">
                      {/* Contact Info card */}
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Contact Info</h4>
                        <div className="flex flex-col gap-2.5">
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Email</p>
                            {isEditMode ? (
                              <div className="flex flex-col gap-1">
                                <input
                                  type="email"
                                  value={formData.email}
                                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                  className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                  placeholder="Enter email address"
                                />
                                {errors.email && <span className="text-[10px] text-red-500 font-semibold">{errors.email}</span>}
                              </div>
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.email || '—'}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Phone</p>
                            {isEditMode ? (
                              <div className="flex flex-col gap-1">
                                <input
                                  type="text"
                                  value={formData.phone}
                                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                  className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                  placeholder="Enter phone number"
                                />
                                {errors.phone && <span className="text-[10px] text-red-500 font-semibold">{errors.phone}</span>}
                              </div>
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.phone || '—'}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Work Info card */}
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Work Info</h4>
                        <div className="flex flex-col gap-2.5">
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Full Name</p>
                            {isEditMode ? (
                              <div className="flex flex-col gap-1">
                                <input
                                  type="text"
                                  value={formData.name}
                                  onChange={(e) => {
                                    setFormData({ ...formData, name: e.target.value });
                                    if (errors.name) validateField('name', e.target.value);
                                  }}
                                  onBlur={(e) => validateField('name', e.target.value)}
                                  className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                  placeholder="Enter full name"
                                />
                                {errors.name && <span className="text-[10px] text-red-500 font-semibold">{errors.name}</span>}
                              </div>
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.name || '—'}</p>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Nurse ID</p>
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.nurseId || formData.id || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Ward Number</p>
                              {isEditMode ? (
                                <input
                                  type="text"
                                  value={formData.department}
                                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                  className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                  placeholder="Ward/Dept"
                                />
                              ) : (
                                <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.department || '—'}</p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">NIC Number</p>
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.nic || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Date of Birth</p>
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.dob || '—'}</p>
                            </div>
                          </div>

                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Nurse Category</p>
                            <p className="text-[13px] font-bold text-gray-700 mt-0.5">{formData.nurseCategory || 'Normal Nurse'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── QUICK ACTIONS ────────────────────────────────────────────── */}
                    <div className="px-8 mt-6 mb-4 text-left">
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Quick Actions</h4>
                        <div className="flex gap-3 flex-wrap">
                          <button
                            onClick={() => setActiveTab('security')}
                            className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                          >
                            <Lock size={14} />
                            Change Password
                          </button>
                          <button
                            onClick={() => setActiveTab('notifications')}
                            className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                          >
                            <Bell size={14} />
                            Notifications
                          </button>
                          <button
                            onClick={() => setActiveTab('privacy')}
                            className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer"
                          >
                            <Shield size={14} />
                            Privacy & Safety
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* ── SAVE / EDIT BUTTONS ──────────────────────────────────────── */}
                    <div className="px-8 pb-8 text-left">
                      {saveMessage && (
                        <div className={`mb-3 py-3 px-4 rounded-xl text-[13px] font-medium flex items-center gap-2 ${
                          saveMessage.includes('successfully')
                            ? 'bg-green-50 text-green-700 border border-green-100'
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          <CheckCircle2 size={16} />
                          {saveMessage}
                        </div>
                      )}
                      <div className="flex gap-2">
                        {!isEditMode ? (
                          <button
                            onClick={() => setIsEditMode(true)}
                            className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041357] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all shadow-md active:scale-[0.98] cursor-pointer border-none"
                          >
                            <Edit3 size={16} />
                            Edit Profile
                          </button>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              onClick={handleSaveProfile}
                              disabled={isSaving}
                              className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041357] disabled:bg-gray-300 text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all shadow-md active:scale-[0.98] cursor-pointer border-none"
                            >
                              {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                              {isSaving ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={isSaving}
                              className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-600 px-6 py-3 rounded-xl font-bold text-[13px] transition-all active:scale-[0.98] cursor-pointer border-none"
                            >
                              <X size={16} />
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* Security Settings Tab */}
              {activeTab === 'security' && (
                <div className="flex-1 overflow-y-auto p-10 text-left">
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
                          <button type="button" onClick={() => setShowCurrentPass(!showCurrentPass)} className="absolute right-4 top-10 text-gray-400 border-none bg-transparent cursor-pointer">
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
                          <button type="button" onClick={() => setShowNewPass(!showNewPass)} className="absolute right-4 top-10 text-gray-400 border-none bg-transparent cursor-pointer">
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
                          <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-4 top-10 text-gray-400 border-none bg-transparent cursor-pointer">
                            {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={loadingPass}
                          className="bg-[#061E8A] hover:bg-[#041357] text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-900/10 transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer border-none"
                        >
                          {loadingPass ? <Loader2 className="animate-spin" size={18} /> : <Lock size={18} />}
                          {loadingPass ? 'Updating...' : 'Update Password'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* Notification Preferences Tab */}
              {activeTab === 'notifications' && (
                <div className="flex-1 overflow-y-auto p-10 text-left">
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
                            <p className="text-[14px] font-bold text-gray-800">Critical Staffing Alerts</p>
                            <p className="text-[12px] text-gray-500">Receive alerts when active wards have 0 assigned staff.</p>
                          </div>
                        </div>
                        <input type="checkbox" checked={notifCritical} onChange={() => setNotifCritical(!notifCritical)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                      </div>

                      <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl">
                        <div className="flex gap-4 items-center">
                          <Bell className="text-[#061E8A]" size={22} />
                          <div>
                            <p className="text-[14px] font-bold text-gray-800">Missing In-charge Alerts</p>
                            <p className="text-[12px] text-gray-500">Receive alerts when active shifts lack an in-charge nurse.</p>
                          </div>
                        </div>
                        <input type="checkbox" checked={notifMissing} onChange={() => setNotifMissing(!notifMissing)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Privacy Settings Tab */}
              {activeTab === 'privacy' && (
                <div className="flex-1 overflow-y-auto p-10 text-left">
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
                        <div className="bg-[#F0F5F9] border border-gray-100 rounded-xl px-4 py-3.5 max-w-sm transition-all flex items-center">
                          <span className="text-[14px] font-bold text-gray-700">{policyTimeout} Minutes</span>
                          <span className="text-[12px] text-gray-500 ml-2">— set by your administrator</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl text-left">
                        <div className="flex gap-4 items-center">
                          <Shield className="text-[#061E8A]" size={22} />
                          <div>
                            <p className="text-[14px] font-bold text-gray-800">Two-Step Verification</p>
                            <p className="text-[12px] text-gray-555 mt-1 font-semibold">
                              {profile?.mfaEnabled 
                                ? "Two-Step Verification: Enabled — required by your organization" 
                                : "Two-Step Verification: Disabled — contact your administrator"}
                            </p>
                          </div>
                        </div>
                      </div>

                      

                    <div className="flex flex-col gap-4 border border-gray-100 rounded-2xl p-5 bg-white text-left shadow-sm mt-8">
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
                            All actions performed within the nursing portal are fully audited for clinical compliance and data integrity policies.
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

      {/* Revoke Device Confirmation Modal */}
      <AdminConfirmModal
        open={revokeModal.open}
        title="Revoke Trusted Device?"
        message="Revoke trust for this device? You will need to complete MFA again on your next login from it."
        confirmText="Yes, Revoke"
        cancelText="Cancel"
        iconType="warning"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        onConfirm={confirmRevokeDevice}
        onCancel={() => setRevokeModal({ open: false, deviceId: null })}
      />

      {/* Revoke Success Modal */}
      <AdminConfirmModal
        open={revokeSuccessModal}
        title="Device Trust Revoked"
        message="Device trust has been successfully revoked."
        confirmText="OK"
        iconType="success"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
        hideCancel={true}
        onConfirm={() => setRevokeSuccessModal(false)}
        onCancel={() => setRevokeSuccessModal(false)}
      />

      {/* Revoke Error Modal */}
      <AdminConfirmModal
        open={revokeErrorModal}
        title="Revocation Failed"
        message="Failed to revoke trusted device. Please try again."
        confirmText="OK"
        iconType="danger"
        hideCancel={true}
        onConfirm={() => setRevokeErrorModal(false)}
        onCancel={() => setRevokeErrorModal(false)}
      />
    </NurseLayout>
  );
}
