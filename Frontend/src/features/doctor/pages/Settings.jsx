import React, { useState, useRef, useEffect } from 'react';
import { User, Lock, Bell, Shield, Save, Camera, Eye, EyeOff, Monitor, Smartphone, History, CheckCircle2, AlertCircle, Loader2, Edit3, X, RefreshCw, Settings as SettingsIcon } from 'lucide-react';
import { getDoctorProfile, updateDoctorProfile } from '../api/doctorProfileApi';
import { changePassword, logout, getSecurityPolicy, getMyTrustedDevices, revokeMyTrustedDevice } from '../../auth/services/authService';
import { useNavigate } from 'react-router-dom';
import Swal from '../utils/DoctorSwal';

const Settings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const fileInputRef = useRef(null);

  // Doctor Profile States
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [profilePic, setProfilePic] = useState("https://randomuser.me/api/portraits/men/32.jpg");
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);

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
  const [notifAppt, setNotifAppt] = useState(true);
  const [notifReport, setNotifReport] = useState(true);
  const [notifSound, setNotifSound] = useState(false);

  // Privacy States
  const [policyTimeout, setPolicyTimeout] = useState("30");
  const [trustedDevices, setTrustedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  const resolvePhotoUrl = (pic, fallback) => {
    if (!pic) return fallback;
    if (pic.startsWith('data:') || pic.startsWith('http') || pic.startsWith('/') || pic.startsWith('/uploads/')) return pic;
    return `/uploads/${pic}?t=${Date.now()}`;
  };

  // Load doctor profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoadingDoctor(true);
        const data = await getDoctorProfile();
        setDoctor(data);
        setFullName(data.fullName || '');
        setPhoneNumber(data.phoneNumber || '');
        setEmailAddress(data.emailAddress || '');
        setSpecialization(data.specialization || '');
        if (data.profilePicture) {
          setProfilePic(resolvePhotoUrl(data.profilePicture, "https://randomuser.me/api/portraits/men/32.jpg"));
        }
      } catch (error) {
        console.error('Failed to load doctor profile:', error);
      } finally {
        setLoadingDoctor(false);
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

    loadProfile();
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
      reader.onloadend = () => setProfilePic(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');
      await updateDoctorProfile({
        fullName,
        phoneNumber,
        emailAddress,
        specialization,
        profilePicture: profilePic
      });
      setSaveMessage('Profile updated successfully!');
      setIsEditMode(false);
      // Dispatch custom event to notify Layout to refresh doctor profile
      window.dispatchEvent(new CustomEvent('doctorProfileUpdated'));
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
    if (doctor) {
      setFullName(doctor.fullName || '');
      setPhoneNumber(doctor.phoneNumber || '');
      setEmailAddress(doctor.emailAddress || '');
      setSpecialization(doctor.specialization || '');
      if (doctor.profilePicture) {
        setProfilePic(resolvePhotoUrl(doctor.profilePicture, "https://randomuser.me/api/portraits/men/32.jpg"));
      }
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

  const handleRevokeDevice = async (deviceId) => {
    try {
      const result = await Swal.fire({
        title: 'Are you sure?',
        text: "Revoke trust for this device? You will have to complete MFA again.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#0A1B44',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, revoke it!'
      });

      if (result.isConfirmed) {
        await revokeMyTrustedDevice(deviceId);
        Swal.fire({
          icon: 'success',
          title: 'Revoked!',
          text: 'Device trust has been revoked.',
          timer: 2000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        setTrustedDevices(prev => prev.filter(d => d.id !== deviceId));
      }
    } catch (err) {
      console.error("Failed to revoke device:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to revoke trusted device.',
        confirmButtonColor: '#0A1B44'
      });
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full px-8 py-6 bg-[#F8F9FB] font-['Poppins',sans-serif] overflow-auto animate-in fade-in duration-500">
      <div className="max-w-6xl mx-auto w-full flex flex-col gap-6">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-gray-400 font-medium">
          <span className="hover:text-[#061E8A] cursor-pointer transition-colors" onClick={() => navigate('/doctor')}>Dashboard</span>
          <span>›</span>
          <span className="text-gray-600 font-semibold">Settings</span>
        </div>

        {/* Title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
              <SettingsIcon className="text-[#061E8A]" size={26} />
              Settings
            </h1>
            <p className="text-sm text-gray-400 font-medium mt-0.5">
              Manage your profile, preferences and account settings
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
                {loadingDoctor ? (
                  <div className="flex items-center gap-2 text-gray-500 p-10 font-semibold">
                    <Loader2 className="animate-spin text-[#061E8A]" size={20} />
                    Loading profile...
                  </div>
                ) : doctor ? (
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
                            <img
                              src={profilePic}
                              alt="Doctor"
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
                          <h2 className="text-2xl font-black text-white tracking-tight">Dr. {fullName || 'Unnamed'}</h2>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold bg-white/15 text-white px-3 py-1 rounded-full">
                              {specialization || 'General Medicine'}
                            </span>
                            <span className="text-xs font-bold bg-white/10 text-white/80 px-3 py-1 rounded-full">
                              ID: {doctor.doctorCode}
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
                              <input
                                type="email"
                                value={emailAddress}
                                onChange={(e) => setEmailAddress(e.target.value)}
                                className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                placeholder="Enter email address"
                              />
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{emailAddress || '—'}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Phone</p>
                            {isEditMode ? (
                              <input
                                type="text"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                placeholder="Enter phone number"
                              />
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{phoneNumber || '—'}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Work Info card */}
                      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                        <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Work Info</h4>
                        <div className="flex flex-col gap-2.5">
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Specialization</p>
                            {isEditMode ? (
                              <input
                                type="text"
                                value={specialization}
                                onChange={(e) => setSpecialization(e.target.value)}
                                className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                placeholder="Enter specialization"
                              />
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{specialization || '—'}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Full Name</p>
                            {isEditMode ? (
                              <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="mt-0.5 w-full bg-white border-2 border-[#061E8A]/20 focus:border-[#061E8A] rounded-xl px-3 py-2 text-[13px] font-medium outline-none transition-all"
                                placeholder="Enter full name"
                              />
                            ) : (
                              <p className="text-[13px] font-bold text-gray-700 mt-0.5">{fullName || '—'}</p>
                            )}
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
                          {saveMessage.includes('successfully') ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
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
                ) : (
                  <div className="text-red-500 p-10 flex items-center gap-2 text-left">
                    <AlertCircle size={20} />
                    Failed to load profile. Please check your connection.
                  </div>
                )}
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
                          <p className="text-[14px] font-bold text-gray-800">New Appointment Alerts</p>
                          <p className="text-[12px] text-gray-500">Get notified when a patient books a new appointment.</p>
                        </div>
                      </div>
                      <input type="checkbox" checked={notifAppt} onChange={() => setNotifAppt(!notifAppt)} className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#061E8A] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5" />
                    </div>

                    <div className="flex items-center justify-between p-5 bg-gray-50/50 border border-gray-100 rounded-2xl">
                      <div className="flex gap-4 items-center">
                        <Smartphone className="text-[#061E8A]" size={22} />
                        <div>
                          <p className="text-[14px] font-bold text-gray-800">Patient Report Updates</p>
                          <p className="text-[12px] text-gray-500">Receive alerts when lab reports become available.</p>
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
                          <p className="text-[12px] text-gray-550 mt-1 font-semibold">
                            {doctor?.mfaEnabled 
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
                          All doctor portal actions and clinic record access are logged and monitored in compliance with medical data access policies.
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

export default Settings;
