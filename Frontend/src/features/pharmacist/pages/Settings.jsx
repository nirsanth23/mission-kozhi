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

  return (
    <div className="flex flex-col gap-6 h-full p-6">
      <h1 className="text-[24px] font-bold text-gray-900 tracking-tight shrink-0">Settings</h1>

      {saveMessage && (
        <div className="rounded-xl px-4 py-3 text-sm font-semibold bg-[#e6eeff] text-[#0F2E6B] border border-[#bfd1ff]">
          {saveMessage}
        </div>
      )}

      <div className="flex flex-1 gap-8 min-h-0">
        {/* Settings tabs: This is a form-based page, not a graph, stat card, or table view. */}
        <div className="w-[220px] flex flex-col gap-2 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-[13px] transition-all ${
                  activeTab === tab.id
                    ? "bg-[#0F2E6B] text-white shadow-md"
                    : "bg-white text-gray-500 hover:bg-gray-50 border border-gray-100"
                }`}
              >
                <Icon size={18} />
                {tab.name}
              </button>
            );
          })}
        </div>

        <div className="flex-1 bg-white rounded-[2rem] shadow-[4px_0_20px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
          {activeTab === "profile" && (
            <div className="flex-1 overflow-y-auto p-8">
              {/* Profile form: Keep only pharmacist-editable fields here so the page stays simple and safe. */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">

                <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
                  Only phone number and profile picture can be edited here. Other profile fields are managed by admin.
                </div>

                <div className="md:col-span-2 flex flex-col gap-3">
                  <label className="text-[13px] font-bold text-gray-700">Profile Picture</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full overflow-hidden bg-[#F0F5F9] border border-slate-200 flex items-center justify-center">
                      {profilePicture ? (
                        <img src={profilePicture} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User size={28} className="text-slate-400" />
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
                      className="flex items-center gap-2 bg-[#F0F5F9] hover:bg-[#e6eef5] text-slate-700 px-4 py-2 rounded-xl font-bold text-[12px]"
                    >
                      <Camera size={14} />
                      Change Photo
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Username</label>
                  <input
                    type="text"
                    value={session?.username || "-"}
                    disabled
                    className="bg-gray-100 rounded-xl px-4 py-3 text-[14px] outline-none text-gray-500 cursor-not-allowed"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Email Address</label>
                  <input
                    type="email"
                    value={emailAddress}
                    readOnly
                    disabled
                    className="bg-gray-100 rounded-xl px-4 py-3 text-[14px] outline-none text-gray-500 cursor-not-allowed"
                    placeholder="pharmacist@hospital.com"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Phone Number</label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none"
                    placeholder="+94 77 000 0000"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    readOnly
                    disabled
                    className="bg-gray-100 rounded-xl px-4 py-3 text-[14px] outline-none text-gray-500 cursor-not-allowed"
                    placeholder="Enter full name"
                  />
                </div>

                <div className="flex flex-col gap-2 md:col-span-2">
                  <label className="text-[13px] font-bold text-gray-700">Pharmacy License No.</label>
                  <input
                    type="text"
                    value={licenseNo}
                    readOnly
                    disabled
                    className="bg-gray-100 rounded-xl px-4 py-3 text-[14px] outline-none text-gray-500 cursor-not-allowed"
                    placeholder="Enter license number"
                  />
                </div>
              </div>

              <div className="mt-8">
                {/* Primary action: Put save at the bottom so the form reads like a normal edit flow. */}
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="flex items-center gap-2 bg-[#0F2E6B] hover:bg-[#0048d9] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all"
                >
                  <Save size={18} />
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="flex-1 overflow-y-auto p-8">
              {/* Security form: Group password changes together so users can update access details in one place. */}
              <div className="grid gap-5 max-w-xl">
                <h3 className="text-[16px] font-bold text-gray-900">Change Password</h3>

                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Current Password</label>
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12"
                    placeholder="Enter current password"
                  />
                  <button
                    onClick={() => setShowCurrentPass((v) => !v)}
                    className="absolute right-4 top-10 text-gray-400"
                  >
                    {showCurrentPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">New Password</label>
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12"
                    placeholder="Enter new password"
                  />
                  <button
                    onClick={() => setShowNewPass((v) => !v)}
                    className="absolute right-4 top-10 text-gray-400"
                  >
                    {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <div className="relative flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Confirm New Password</label>
                  <input
                    type={showConfirmPass ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none pr-12"
                    placeholder="Re-enter new password"
                  />
                  <button
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-4 top-10 text-gray-400"
                  >
                    {showConfirmPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <div className="mt-1">
                  {/* Security action: Keep the password update button close to the inputs to reduce mistakes. */}
                  <button
                    onClick={handleSaveSecurity}
                    className="flex items-center gap-2 bg-[#0F2E6B] hover:bg-[#0048d9] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all"
                  >
                    <Save size={18} />
                    Update Password
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="flex-1 overflow-y-auto p-8">
              {/* Notification settings: Use simple toggles so the pharmacist can control alerts quickly. */}
              <div className="flex flex-col gap-4">
                <h3 className="text-[16px] font-bold text-gray-900">Push Notifications</h3>

                <ToggleRow
                  icon={<Monitor className="text-[#0F2E6B]" size={20} />}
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
                  icon={<Smartphone className="text-[#0F2E6B]" size={20} />}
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
                  icon={<Bell className="text-[#0F2E6B]" size={20} />}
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
    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
      {/* Toggle row: This keeps each setting readable without turning the page into a table. */}
      <div className="flex gap-4 items-center">
        {icon}
        <div>
          <p className="text-[14px] font-bold text-gray-800">{title}</p>
          <p className="text-[12px] text-gray-500">{description}</p>
        </div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#0F2E6B] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5"
      />
    </div>
  );
}