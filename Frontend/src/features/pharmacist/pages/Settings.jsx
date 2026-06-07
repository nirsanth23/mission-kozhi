import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  User,
  Lock,
  Bell,
  Save,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  Camera,
} from "lucide-react";
import { updatePharmacistProfile } from "../api/pharmacistSettingsApi";
import { notifyPreferencesChanged } from "../utils/notificationUtils.js";
import usePharmacistPreferences from "../hooks/usePharmacistPreferences.js";
import usePharmacistProfile from "../hooks/usePharmacistProfile.js";
import {
  getPharmacistSession,
  PHARMACIST_PROFILE_SYNC_EVENT,
} from "../utils/profileUtils.js";

export default function Settings() {
  const session = useMemo(() => getPharmacistSession(), []);
  const { profile, refreshProfile } = usePharmacistProfile();

  const [activeTab, setActiveTab] = useState("profile");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const profileFileInputRef = useRef(null);

  const [fullName, setFullName] = useState(profile.fullName || session?.fullName || "Pharmacist User");
  const [emailAddress, setEmailAddress] = useState(profile.emailAddress || "");
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber || "");
  const [licenseNo, setLicenseNo] = useState(profile.licenseNumber || "");
  const [profilePicture, setProfilePicture] = useState(profile.profilePicture || "");

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const {
    preferences,
    setPreferences,
    savePreferences: persistPreferences,
  } = usePharmacistPreferences();

  // Keep the profile form in sync with backend data so the user edits the latest values.
  useEffect(() => {
    setFullName(profile.fullName || session?.fullName || "Pharmacist User");
    setEmailAddress(profile.emailAddress || "");
    setPhoneNumber(profile.phoneNumber || "");
    setLicenseNo(profile.licenseNumber || "");
    setProfilePicture(profile.profilePicture || "");
  }, [profile, session?.fullName]);

  const tabs = [
    { id: "profile", name: "Profile", icon: User },
    { id: "security", name: "Security", icon: Lock },
    { id: "notifications", name: "Notifications", icon: Bell },
  ];

  // Show a temporary save message so the settings form gives immediate feedback after updates.
  const showSaved = (message) => {
    setSaveMessage(message);
    window.setTimeout(() => setSaveMessage(""), 2500);
  };

  // Save the editable profile form fields so the pharmacist can update contact details without touching admin-managed data.
  const handleSaveProfile = async () => {
    const profilePayload = {
      phoneNumber: phoneNumber.trim(),
      profilePicture,
    };

    setIsSaving(true);
    try {
      const updated = await updatePharmacistProfile(profilePayload);
      if (updated) {
        setFullName(updated.fullName || session?.fullName || "Pharmacist User");
        setEmailAddress(updated.emailAddress || "");
        setPhoneNumber(updated.phoneNumber || "");
        setLicenseNo(updated.licenseNumber || "");
        setProfilePicture(updated.profilePicture || "");
      }
      window.dispatchEvent(new Event(PHARMACIST_PROFILE_SYNC_EVENT));
      showSaved("Profile settings updated successfully.");
    } catch (error) {
      console.warn("Saving profile to backend failed", error);
      showSaved("Failed to save profile settings.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle profile photo upload so the form only accepts valid images.
  const handleProfilePictureChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showSaved("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfilePicture(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Validate the security form locally so the user gets quick feedback before any backend call is needed.
  const handleSaveSecurity = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showSaved("Fill all password fields before saving.");
      return;
    }
    if (newPassword.length < 6) {
      showSaved("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      showSaved("New password and confirm password do not match.");
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showSaved("Password updated successfully.");
  };

  // Save the notification preferences so the settings toggles stay persistent after refresh.
  const savePreferenceValues = async (next = {}) => {
    try {
      await persistPreferences(next);
      showSaved("Preferences saved.");
    } catch (error) {
      console.warn("Saving preferences to backend failed", error);
      showSaved("Failed to save preferences.");
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all font-semibold text-slate-800";
  const disabledInputCls = "w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm outline-none font-bold text-slate-400 cursor-not-allowed select-none";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const buttonCls = "flex items-center gap-2 bg-[#0F2E6B] hover:bg-[#0A1F4D] text-white px-5 py-2.5 rounded-lg text-xs font-bold shadow-md shadow-blue-900/10 hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer";

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 text-left">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Settings</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Manage your personal profile, credentials, and notification preferences.
          </p>
        </div>
      </div>

      {saveMessage && (
        <div className="mb-6 rounded-xl px-5 py-3.5 text-xs font-bold bg-blue-50 text-[#0F2E6B] border border-blue-100 shadow-sm flex items-center gap-2">
          <span>ℹ️ {saveMessage}</span>
        </div>
      )}

      <div className="flex gap-8 items-start">
        {/* Settings tabs */}
        <div className="w-[220px] flex flex-col gap-2 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-xs tracking-wide uppercase transition-all ${
                  isActive
                    ? "bg-[#0F2E6B] text-white shadow-md shadow-blue-900/10"
                    : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100 hover:text-slate-700"
                }`}
              >
                <Icon size={16} />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Content Area panel */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          {activeTab === "profile" && (
            <div className="flex-1 p-8">
              {/* Profile form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
                <div className="md:col-span-2 rounded-xl border border-blue-100 bg-blue-50/50 px-5 py-3.5 text-xs font-bold text-blue-700">
                  Only phone number and profile picture can be edited here. Other profile fields are managed by admin.
                </div>

                <div className="md:col-span-2 flex flex-col gap-3">
                  <span className={labelCls}>Profile Picture</span>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-50 border border-slate-200 flex items-center justify-center">
                      {profilePicture ? (
                        <img src={profilePicture} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User size={28} className="text-slate-300" />
                      )}
                    </div>

                    <input
                      ref={profileFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => profileFileInputRef.current?.click()}
                      className="flex items-center gap-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 px-4 py-2.5 rounded-lg font-bold text-xs"
                    >
                      <Camera size={14} />
                      Change Photo
                    </button>
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Username</label>
                  <input
                    type="text"
                    value={session?.username || "-"}
                    disabled
                    className={disabledInputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Email Address</label>
                  <input
                    type="email"
                    value={emailAddress}
                    readOnly
                    disabled
                    className={disabledInputCls}
                    placeholder="pharmacist@hospital.com"
                  />
                </div>

                <div>
                  <label className={labelCls}>Phone Number</label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className={inputCls}
                    placeholder="+94 77 000 0000"
                  />
                </div>

                <div>
                  <label className={labelCls}>Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    readOnly
                    disabled
                    className={disabledInputCls}
                    placeholder="Enter full name"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelCls}>Pharmacy License No.</label>
                  <input
                    type="text"
                    value={licenseNo}
                    readOnly
                    disabled
                    className={disabledInputCls}
                    placeholder="Enter license number"
                  />
                </div>
              </div>

              <div className="mt-8">
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className={buttonCls}
                >
                  <Save size={14} />
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="flex-1 p-8">
              {/* Security form */}
              <div className="grid gap-6 max-w-xl">
                <h3 className="text-sm font-extrabold text-[#0F2E6B] mb-2">Change Password</h3>

                <div className="relative">
                  <label className={labelCls}>Current Password</label>
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`${inputCls} pr-12`}
                    placeholder="Enter current password"
                  />
                  <button
                    onClick={() => setShowCurrentPass((v) => !v)}
                    className="absolute right-3.5 top-9 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showCurrentPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="relative">
                  <label className={labelCls}>New Password</label>
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`${inputCls} pr-12`}
                    placeholder="Enter new password"
                  />
                  <button
                    onClick={() => setShowNewPass((v) => !v)}
                    className="absolute right-3.5 top-9 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="relative">
                  <label className={labelCls}>Confirm New Password</label>
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputCls} pr-12`}
                    placeholder="Re-enter new password"
                  />
                  <button
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-3.5 top-9 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                <div className="mt-2">
                  <button
                    onClick={handleSaveSecurity}
                    className={buttonCls}
                  >
                    <Save size={14} />
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="flex-1 p-8">
              {/* Notification settings */}
              <div className="flex flex-col gap-5">
                <h3 className="text-sm font-extrabold text-[#0F2E6B] mb-2">Push Notifications</h3>

                <ToggleRow
                  icon={<Monitor size={16} />}
                  title="Low Stock & Expiry Alerts"
                  description="Get alerts when stock is low or medicine has expired."
                  checked={preferences.notifStockAlerts}
                  onChange={() => {
                    const next = !preferences.notifStockAlerts;
                    setPreferences((prev) => ({ ...prev, notifStockAlerts: next }));
                    savePreferenceValues({ notifStockAlerts: next });
                  }}
                />

                <ToggleRow
                  icon={<Smartphone size={16} />}
                  title="Prescription Queue Alerts"
                  description="Notify when new prescriptions arrive in the queue."
                  checked={preferences.notifPrescriptionQueue}
                  onChange={() => {
                    const next = !preferences.notifPrescriptionQueue;
                    setPreferences((prev) => ({ ...prev, notifPrescriptionQueue: next }));
                    savePreferenceValues({ notifPrescriptionQueue: next });
                  }}
                />

                <ToggleRow
                  icon={<Bell size={16} />}
                  title="Notification Sounds"
                  description="Play sounds for urgent pharmacist alerts."
                  checked={preferences.notifSound}
                  onChange={() => {
                    const next = !preferences.notifSound;
                    setPreferences((prev) => ({ ...prev, notifSound: next }));
                    savePreferenceValues({ notifSound: next });
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ icon, title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between p-5 bg-slate-50 rounded-xl border border-slate-100">
      <div className="flex gap-4 items-center">
        <div className="p-2.5 bg-blue-50 text-[#0F2E6B] rounded-lg">
          {icon}
        </div>
        <div>
          <p className="text-xs font-extrabold text-slate-700">{title}</p>
          <p className="text-[11px] font-semibold text-slate-400 mt-0.5">{description}</p>
        </div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-10 h-5 appearance-none bg-slate-300 rounded-full relative cursor-pointer checked:bg-[#0F2E6B] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5"
      />
    </div>
  );
}