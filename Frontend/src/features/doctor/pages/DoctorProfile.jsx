import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  User,
  Bell,
  Shield,
  Settings,
  Camera,
  Save,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Lock,
  CheckCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { getDoctorProfile, updateDoctorProfile } from '../api/doctorProfileApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/** Resolve a profile picture URL – handles base64, http URLs and upload paths */
const resolvePhotoUrl = (pic, fallback) => {
  if (!pic) return fallback;
  if (pic.startsWith('data:') || pic.startsWith('http')) return pic;
  return `/uploads/${pic}?t=${Date.now()}`;
};

const FALLBACK_PHOTO = 'https://randomuser.me/api/portraits/men/32.jpg';

// ─── TOGGLE SWITCH ───────────────────────────────────────────────────────────
const Toggle = ({ enabled, onToggle }) => (
  <button
    onClick={onToggle}
    className={`relative inline-flex w-[46px] h-[26px] rounded-full transition-colors duration-200 ease-in-out outline-none cursor-pointer shrink-0 ${
      enabled ? 'bg-[#061E8A]' : 'bg-gray-300'
    }`}
  >
    <span
      className={`inline-block w-[20px] h-[20px] rounded-full bg-white shadow transition-transform duration-200 ease-in-out mt-[3px] ${
        enabled ? 'translate-x-[23px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
const DoctorProfile = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const fileInputRef = useRef(null);

  // ── LOADING / ERROR STATE ──
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // ── PROFILE FIELDS (populated from API) ──
  const [doctorCode, setDoctorCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [photo, setPhoto] = useState(FALLBACK_PHOTO);
  const [photoChanged, setPhotoChanged] = useState(false);   // track if user picked a new file
  const [bio, setBio] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState('');
  const [languages, setLanguages] = useState('');

  // ── SECURITY FIELDS ──
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [editEmail, setEditEmail] = useState(false);
  const [editPhone, setEditPhone] = useState(false);

  // ── NOTIFICATION PREFS (local-only, no backend endpoint yet) ──
  const [emailNotif, setEmailNotif] = useState(true);
  const [smsNotif, setSmsNotif] = useState(true);
  const [apptReminders, setApptReminders] = useState(true);
  const [reportAlerts, setReportAlerts] = useState(false);

  // ── PREFERENCES ──
  const [language, setLanguage] = useState('English');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [theme, setTheme] = useState('light');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');

  // ── LOAD PROFILE ─────────────────────────────────────────────────────────
  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const data = await getDoctorProfile();

      setDoctorCode(data.doctorCode || '');
      setFullName(data.fullName || '');
      setBio(data.bio || '');
      setSpecialization(data.specialization || '');
      setQualification(data.qualifications || '');
      setEmail(data.emailAddress || '');
      setPhone(data.phoneNumber || '');

      if (data.profilePicture) {
        setPhoto(resolvePhotoUrl(data.profilePicture, FALLBACK_PHOTO));
      }
    } catch (err) {
      console.error('Failed to load doctor profile:', err);
      setLoadError('Unable to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // ── PHOTO CHANGE ─────────────────────────────────────────────────────────
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhoto(reader.result);
      setPhotoChanged(true);
    };
    reader.readAsDataURL(file);
  };

  // ── SAVE PROFILE ─────────────────────────────────────────────────────────
  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);

      const payload = {
        fullName,
        bio,
        specialization,
        qualifications: qualification,
        emailAddress: email,
        phoneNumber: phone,
        // only send photo data if user explicitly changed it
        ...(photoChanged ? { profilePicture: photo } : {}),
      };

      const updated = await updateDoctorProfile(payload);

      // Refresh local state from the server response
      setFullName(updated.fullName || fullName);
      setSpecialization(updated.specialization || specialization);
      setQualification(updated.qualifications || qualification);
      setBio(updated.bio || bio);
      setEmail(updated.emailAddress || email);
      setPhone(updated.phoneNumber || phone);
      setPhotoChanged(false);

      // Notify Layout sidebar to refresh the doctor's name/avatar
      window.dispatchEvent(new CustomEvent('doctorProfileUpdated'));

      setEditEmail(false);
      setEditPhone(false);

      Swal.fire({
        title: 'Profile Updated',
        text: 'Your changes have been saved successfully.',
        icon: 'success',
        confirmButtonColor: '#061E8A',
      });
    } catch (err) {
      console.error('Failed to save profile:', err);
      Swal.fire({
        title: 'Save Failed',
        text: 'Could not save your changes. Please check your connection and try again.',
        icon: 'error',
        confirmButtonColor: '#061E8A',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // ── TABS ──────────────────────────────────────────────────────────────────
  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'security', label: 'Login & Security' },
    { id: 'preferences', label: 'Preferences' },
  ];

  const displayName = formatDoctorDisplayName(fullName);

  // ── SAVE BUTTON (reusable) ────────────────────────────────────────────────
  const SaveBtn = ({ onClick }) => (
    <button
      onClick={onClick || handleSaveProfile}
      disabled={isSaving}
      className="self-start flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] disabled:opacity-60 text-white rounded-xl font-bold text-[13.5px] transition-colors shadow-sm cursor-pointer outline-none"
    >
      {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
      {isSaving ? 'Saving…' : 'Save Changes'}
    </button>
  );

  // ── LOADING SKELETON ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full pb-8">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight">Profile</h1>
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-4">
            <Loader2 size={36} className="animate-spin text-[#061E8A]" />
            <p className="text-gray-400 font-semibold text-[13.5px]">Loading profile…</p>
          </div>
        </div>
      </div>
    );
  }

  // ── LOAD ERROR STATE ──────────────────────────────────────────────────────
  if (loadError) {
    return (
      <div className="flex flex-col gap-6 w-full pb-8">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight">Profile</h1>
        <div className="flex items-center justify-center py-24">
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <AlertTriangle size={36} className="text-red-500" />
            <p className="text-gray-700 font-bold text-[14px]">{loadError}</p>
            <button
              onClick={loadProfile}
              className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl font-bold text-[13.5px] hover:bg-[#0A2BA8] transition-colors cursor-pointer outline-none"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 w-full pb-8">
      {/* PAGE TITLE */}
      <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Profile</h1>

      {/* TABS */}
      <div className="flex items-center gap-0 border-b border-gray-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 pb-3 text-[13.5px] font-bold transition-colors outline-none cursor-pointer bg-transparent border-none relative ${
              activeTab === tab.id ? 'text-[#061E8A]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab.label}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#061E8A] rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          PROFILE TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── LEFT: Photo + Credentials ── */}
          <div className="flex flex-col gap-5">
            {/* Photo Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col items-center gap-4">
              <div className="relative group">
                <img
                  src={photo}
                  alt={displayName}
                  className="w-[155px] h-[165px] object-cover rounded-2xl border border-gray-200"
                  onError={(e) => { e.target.src = FALLBACK_PHOTO; }}
                />
                <button
                  onClick={() => fileInputRef.current.click()}
                  className="absolute bottom-2 right-2 w-8 h-8 bg-[#061E8A] rounded-full flex items-center justify-center shadow-md hover:bg-[#0A2BA8] transition-colors cursor-pointer border-2 border-white outline-none"
                >
                  <Camera size={14} className="text-white" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </div>
              <div className="text-center">
                <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">{displayName}</h3>
                <p className="text-[11px] font-bold text-[#061E8A] uppercase tracking-wider mt-0.5">
                  {specialization || 'Doctor'}
                </p>
              </div>
              <button
                onClick={() => fileInputRef.current.click()}
                className="w-full py-2.5 border-2 border-[#061E8A] text-[#061E8A] rounded-xl font-bold text-[13px] hover:bg-[#061E8A] hover:text-white transition-colors cursor-pointer outline-none"
              >
                Change Photo
              </button>
            </div>

            {/* Credentials Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4">
              <h4 className="text-[14px] font-extrabold text-gray-900 tracking-tight">Credentials</h4>

              {/* Doctor Code */}
              <div className="bg-[#F7F9FF] rounded-xl p-4 flex items-start gap-3 border border-gray-100">
                <div className="w-8 h-8 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <Shield size={15} className="text-[#061E8A]" />
                </div>
                <div>
                  <p className="text-[10.5px] text-gray-400 font-semibold uppercase tracking-wider">Doctor ID</p>
                  <p className="text-[13.5px] font-extrabold text-gray-900 mt-0.5">{doctorCode || '—'}</p>
                </div>
              </div>

              {/* Qualification */}
              <div className="bg-[#F7F9FF] rounded-xl p-4 flex items-start gap-3 border border-gray-100">
                <div className="w-8 h-8 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <CheckCircle size={15} className="text-[#061E8A]" />
                </div>
                <div>
                  <p className="text-[10.5px] text-gray-400 font-semibold uppercase tracking-wider">Qualifications</p>
                  <p className="text-[13.5px] font-extrabold text-gray-900 mt-0.5">{qualification || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT: Professional Bio + summary cards ── */}
          <div className="lg:col-span-2 flex flex-col gap-5">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-5">
              {/* Header */}
              <div className="flex items-center gap-2 pb-1">
                <User size={16} className="text-gray-500" />
                <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Professional Bio</h3>
              </div>

              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="bg-[#F7F9FF] border border-gray-100 rounded-xl px-4 py-2.5 text-[13.5px] text-gray-800 font-semibold outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                />
              </div>

              {/* About Me */}
              <div className="flex flex-col gap-2">
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">About Me</label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a short professional bio…"
                  className="w-full bg-[#F7F9FF] border border-gray-100 rounded-xl px-4 py-3 text-[13.5px] text-gray-700 font-medium leading-relaxed outline-none resize-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30"
                />
              </div>

              {/* 2-col fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="bg-[#F0F4FF] border border-[#DBEAFE]/60 rounded-xl px-4 py-2.5 text-[13.5px] text-[#061E8A] font-bold outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Qualification</label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="bg-[#F0F4FF] border border-[#DBEAFE]/60 rounded-xl px-4 py-2.5 text-[13.5px] text-[#061E8A] font-bold outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Experience</label>
                  <input
                    type="text"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="e.g. 12+ Years"
                    className="bg-[#F0F4FF] border border-[#DBEAFE]/60 rounded-xl px-4 py-2.5 text-[13.5px] text-[#061E8A] font-bold outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Languages</label>
                  <input
                    type="text"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="e.g. English, Hindi"
                    className="bg-[#F0F4FF] border border-[#DBEAFE]/60 rounded-xl px-4 py-2.5 text-[13.5px] text-[#061E8A] font-bold outline-none focus:ring-1 focus:ring-[#061E8A]/20"
                  />
                </div>
              </div>
            </div>

            {/* Summary cards: Security + Notifications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Security mini-card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Shield size={15} className="text-gray-500" />
                  <h4 className="text-[14px] font-extrabold text-gray-900">Login &amp; Security</h4>
                </div>
                <div className="flex flex-col gap-3">
                  {/* Email row */}
                  <div>
                    <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Email Address</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-semibold text-gray-800 truncate max-w-[160px]">{email || '—'}</p>
                      <button onClick={() => setActiveTab('security')} className="text-[#061E8A] text-[12px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer shrink-0">Change</button>
                    </div>
                  </div>
                  <div className="border-t border-gray-100" />
                  {/* Phone row */}
                  <div>
                    <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Phone Number</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-semibold text-gray-800">{phone || '—'}</p>
                      <button onClick={() => setActiveTab('security')} className="text-[#061E8A] text-[12px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer shrink-0">Change</button>
                    </div>
                  </div>
                  <div className="border-t border-gray-100" />
                  {/* Password row */}
                  <div>
                    <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Password</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-semibold text-gray-800 tracking-widest">••••••••••••</p>
                      <button onClick={() => setActiveTab('security')} className="text-[#061E8A] text-[12px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer shrink-0">Change</button>
                    </div>
                  </div>
                  <div className="border-t border-gray-100" />
                  {/* 2FA row */}
                  <div>
                    <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Two-Factor Authentication</p>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-extrabold text-green-600">Enabled</span>
                      <button onClick={() => setActiveTab('security')} className="text-[#061E8A] text-[12px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer shrink-0">Manage</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notifications mini-card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Bell size={15} className="text-gray-500" />
                  <h4 className="text-[14px] font-extrabold text-gray-900">Notifications</h4>
                </div>
                <div className="flex flex-col gap-4">
                  {[
                    { label: 'Email Notifications', value: emailNotif, set: setEmailNotif },
                    { label: 'SMS Notifications', value: smsNotif, set: setSmsNotif },
                    { label: 'Appointment Reminders', value: apptReminders, set: setApptReminders },
                    { label: 'Report Alerts', value: reportAlerts, set: setReportAlerts },
                  ].map(({ label, value, set }) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-gray-700">{label}</span>
                      <Toggle enabled={value} onToggle={() => set(!value)} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          GLOBAL SAVE BUTTON — Profile tab
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'profile' && (
        <div className="flex justify-end">
          <SaveBtn />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          NOTIFICATIONS TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col gap-6 max-w-2xl">
          <div className="flex items-center gap-2 pb-1 border-b border-gray-100">
            <Bell size={16} className="text-gray-500" />
            <h3 className="text-[15px] font-extrabold text-gray-900">Notification Preferences</h3>
          </div>
          <div className="flex flex-col gap-5">
            {[
              { label: 'Email Notifications', desc: 'Receive updates and alerts via email', value: emailNotif, set: setEmailNotif },
              { label: 'SMS Notifications', desc: 'Get urgent alerts sent directly to your phone', value: smsNotif, set: setSmsNotif },
              { label: 'Appointment Reminders', desc: 'Reminders before scheduled patient appointments', value: apptReminders, set: setApptReminders },
              { label: 'Report Alerts', desc: 'Notify when new lab reports are ready for review', value: reportAlerts, set: setReportAlerts },
            ].map(({ label, desc, value, set }) => (
              <div key={label} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-[13.5px] font-bold text-gray-900">{label}</p>
                  <p className="text-[12px] text-gray-400 font-medium mt-0.5">{desc}</p>
                </div>
                <Toggle enabled={value} onToggle={() => set(!value)} />
              </div>
            ))}
          </div>
          <button
            onClick={() => Swal.fire({ title: 'Preferences Saved', text: 'Notification settings updated.', icon: 'success', confirmButtonColor: '#061E8A' })}
            className="self-start flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-xl font-bold text-[13.5px] transition-colors shadow-sm cursor-pointer outline-none"
          >
            <Save size={15} />
            Save Changes
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          LOGIN & SECURITY TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'security' && (
        <div className="flex flex-col gap-5 max-w-2xl">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7 flex flex-col gap-5">
            <div className="flex items-center gap-2 pb-1 border-b border-gray-100">
              <Lock size={16} className="text-gray-500" />
              <h3 className="text-[15px] font-extrabold text-gray-900">Login &amp; Security</h3>
            </div>

            {/* Email */}
            <div>
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block mb-1.5">Email Address</label>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    disabled={!editEmail}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full h-[42px] rounded-xl border pl-10 pr-4 text-[13.5px] font-medium outline-none transition-all ${
                      editEmail ? 'border-[#061E8A]/40 bg-white focus:ring-1 focus:ring-[#061E8A]/20 text-gray-900' : 'border-gray-200 bg-[#F7F9FF] text-gray-700'
                    }`}
                  />
                </div>
                <button onClick={() => setEditEmail(!editEmail)} className="text-[#061E8A] text-[12.5px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer whitespace-nowrap">
                  {editEmail ? 'Done' : 'Change'}
                </button>
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block mb-1.5">Phone Number</label>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={phone}
                    disabled={!editPhone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`w-full h-[42px] rounded-xl border pl-10 pr-4 text-[13.5px] font-medium outline-none transition-all ${
                      editPhone ? 'border-[#061E8A]/40 bg-white focus:ring-1 focus:ring-[#061E8A]/20 text-gray-900' : 'border-gray-200 bg-[#F7F9FF] text-gray-700'
                    }`}
                  />
                </div>
                <button onClick={() => setEditPhone(!editPhone)} className="text-[#061E8A] text-[12.5px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer whitespace-nowrap">
                  {editPhone ? 'Done' : 'Change'}
                </button>
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block mb-1.5">Password</label>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    defaultValue="supersecurepassword"
                    className="w-full h-[42px] rounded-xl border border-gray-200 bg-[#F7F9FF] pl-10 pr-10 text-[13.5px] font-medium outline-none text-gray-700"
                  />
                  <button onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 outline-none bg-transparent border-none cursor-pointer">
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <button
                  onClick={() => Swal.fire({ title: 'Change Password', text: 'A password reset link will be sent to your registered email.', icon: 'info', showCancelButton: true, confirmButtonColor: '#061E8A', confirmButtonText: 'Send Link' })}
                  className="text-[#061E8A] text-[12.5px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer whitespace-nowrap"
                >
                  Change
                </button>
              </div>
            </div>

            {/* 2FA */}
            <div className="border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13.5px] font-bold text-gray-900">Two-Factor Authentication</p>
                  <p className="text-[12px] text-gray-400 font-medium mt-0.5">Adds an extra layer of security to your account</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] font-extrabold text-green-600 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">Enabled</span>
                  <button
                    onClick={() => Swal.fire({ title: 'Manage 2FA', text: 'Two-factor authentication is active. Disabling it may reduce account security.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#BA1A1A', confirmButtonText: 'Disable 2FA' })}
                    className="text-[#061E8A] text-[12.5px] font-bold hover:underline outline-none bg-transparent border-none cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Save email/phone changes back to API */}
          <SaveBtn />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          PREFERENCES TAB
      ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'preferences' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col gap-6 max-w-2xl">
          <div className="flex items-center gap-2 pb-1 border-b border-gray-100">
            <Settings size={16} className="text-gray-500" />
            <h3 className="text-[15px] font-extrabold text-gray-900">Preferences</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Display Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="h-[42px] rounded-xl border border-gray-200 px-3.5 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 cursor-pointer">
                <option>English</option>
                <option>Hindi</option>
                <option>Gujarati</option>
                <option>French</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Timezone</label>
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="h-[42px] rounded-xl border border-gray-200 px-3.5 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 cursor-pointer">
                <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Date Format</label>
              <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)} className="h-[42px] rounded-xl border border-gray-200 px-3.5 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 cursor-pointer">
                <option>DD/MM/YYYY</option>
                <option>MM/DD/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">Theme</label>
              <select value={theme} onChange={(e) => setTheme(e.target.value)} className="h-[42px] rounded-xl border border-gray-200 px-3.5 text-[13.5px] text-gray-800 font-medium outline-none focus:ring-1 focus:ring-[#061E8A]/20 cursor-pointer">
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System Default</option>
              </select>
            </div>
          </div>
          <button
            onClick={() => Swal.fire({ title: 'Preferences Saved', text: 'Your display preferences have been updated.', icon: 'success', confirmButtonColor: '#061E8A' })}
            className="self-start flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-xl font-bold text-[13.5px] transition-colors shadow-sm cursor-pointer outline-none"
          >
            <Save size={15} />
            Save Changes
          </button>
        </div>
      )}
    </div>
  );
};

export default DoctorProfile;
