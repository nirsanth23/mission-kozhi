import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  User,
  Lock,
  Bell,
  Shield,
  Save,
  Eye,
  EyeOff,
  Monitor,
  Smartphone,
  History,
  Camera,
} from "lucide-react";
import {
  getPharmacistProfileSettings,
  updatePharmacistPreferences,
  updatePharmacistProfile,
} from "../api/pharmacistSettingsApi";
import { notifyPreferencesChanged } from "../utils/notificationUtils.js";

// Event name used to notify other parts of the app when profile settings are refreshed.
const PROFILE_SYNC_EVENT = "hms_pharmacist_profile_sync";

// Read the current session (if any) from localStorage or sessionStorage.
// Returns the parsed session object or null when not present.
const getSession = () => {
  const raw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
  return raw ? JSON.parse(raw) : null;
};

export default function Settings() {
  const session = useMemo(() => getSession(), []);

  const [activeTab, setActiveTab] = useState("profile");
  const [saveMessage, setSaveMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const profileFileInputRef = useRef(null);

  const [fullName, setFullName] = useState(session?.fullName || "Pharmacist User");
  const [emailAddress, setEmailAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [profilePicture, setProfilePicture] = useState("");

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [notifStockAlerts, setNotifStockAlerts] = useState(true);
  const [notifPrescriptionQueue, setNotifPrescriptionQueue] = useState(
    true
  );
  const [notifSound, setNotifSound] = useState(false);

  const [sessionTimeout, setSessionTimeout] = useState("30");
  const [twoFactor, setTwoFactor] = useState(false);

  useEffect(() => {
    let mounted = true;

    // Load profile/settings from the backend on mount. If the fetch fails we keep
    // reasonable defaults or session values so the UI remains usable.
    const loadFromBackend = async () => {
      try {
        const data = await getPharmacistProfileSettings();
        if (!mounted || !data) return;

        setFullName(data.fullName || session?.fullName || "Pharmacist User");
        setEmailAddress(data.emailAddress || "");
        setPhoneNumber(data.phoneNumber || "");
        setLicenseNo(data.licenseNumber || "");
        setProfilePicture(data.profilePicture || "");
        setNotifStockAlerts(data.notifStockAlerts ?? true);
        setNotifPrescriptionQueue(data.notifPrescriptionQueue ?? true);
        setNotifSound(data.notifSound ?? false);
        setSessionTimeout(String(data.sessionTimeout ?? 30));
        setTwoFactor(data.twoFactor ?? false);

        // Notify other components that profile values have been refreshed.
        window.dispatchEvent(new Event(PROFILE_SYNC_EVENT));
        notifyPreferencesChanged();
      } catch (error) {
        console.warn("Failed to load pharmacist settings from backend", error);
      }
    };

    loadFromBackend();
    return () => {
      mounted = false;
    };
  }, [session?.fullName]);

  const tabs = [
    { id: "profile", name: "Profile", icon: User },
    { id: "security", name: "Security", icon: Lock },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "privacy", name: "Privacy", icon: Shield },
  ];

  // Show a temporary saved/notification message to the user (auto-clears).
  const showSaved = (message) => {
    setSaveMessage(message);
    window.setTimeout(() => setSaveMessage(""), 2500);
  };

  // Save editable profile fields (phone number and profile picture) to backend.
  // Updates local state with the returned values and notifies other components.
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
      window.dispatchEvent(new Event(PROFILE_SYNC_EVENT));
      showSaved("Profile settings updated successfully.");
    } catch (error) {
      console.warn("Saving profile to backend failed", error);
      showSaved("Failed to save profile settings.");
    } finally {
      setIsSaving(false);
    }
  };

  // Handle profile picture file input: validate image type and store as data URL.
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

  
  // Validate password inputs locally and provide feedback. This example does
  // not contact the backend — replace with real API calls when available.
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

  // Save notification and privacy preferences to the backend. Updates local
  // state with values returned by the server and notifies other parts of the app.
  const savePreferences = async (next = {}) => {
    const payload = {
      notifStockAlerts,
      notifPrescriptionQueue,
      notifSound,
      sessionTimeout,
      twoFactor,
      ...next,
    };

    try {
      const updated = await updatePharmacistPreferences({
        notifStockAlerts: payload.notifStockAlerts,
        notifPrescriptionQueue: payload.notifPrescriptionQueue,
        notifSound: payload.notifSound,
        sessionTimeout: Number(payload.sessionTimeout),
        twoFactor: payload.twoFactor,
      });

      if (updated) {
        setNotifStockAlerts(updated.notifStockAlerts ?? true);
        setNotifPrescriptionQueue(updated.notifPrescriptionQueue ?? true);
        setNotifSound(updated.notifSound ?? false);
        setSessionTimeout(String(updated.sessionTimeout ?? 30));
        setTwoFactor(updated.twoFactor ?? false);
      }
      notifyPreferencesChanged();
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
        <div className="rounded-xl px-4 py-3 text-sm font-semibold bg-[#E8F6FD] text-[#1f6fa1] border border-[#b8ddf3]">
          {saveMessage}
        </div>
      )}

      <div className="flex flex-1 gap-8 min-h-0">
        <div className="w-[220px] flex flex-col gap-2 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-4 px-6 py-3.5 rounded-2xl font-bold text-[13px] transition-all ${
                  activeTab === tab.id
                    ? "bg-[#53B4E4] text-white shadow-md"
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
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className="flex items-center gap-2 bg-[#53B4E4] hover:bg-[#4a9fd6] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all"
                >
                  <Save size={18} />
                  {isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="flex-1 overflow-y-auto p-8">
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
                  <button
                    onClick={handleSaveSecurity}
                    className="flex items-center gap-2 bg-[#53B4E4] hover:bg-[#4a9fd6] text-white px-6 py-3 rounded-xl font-bold text-[13px] transition-all"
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
              <div className="flex flex-col gap-4">
                <h3 className="text-[16px] font-bold text-gray-900">Push Notifications</h3>

                <ToggleRow
                  icon={<Monitor className="text-[#4DA3D4]" size={20} />}
                  title="Low Stock & Expiry Alerts"
                  description="Get alerts when stock is low or medicine has expired."
                  checked={notifStockAlerts}
                  onChange={() => {
                    const next = !notifStockAlerts;
                    setNotifStockAlerts(next);
                    savePreferences({ notifStockAlerts: next });
                  }}
                />

                <ToggleRow
                  icon={<Smartphone className="text-[#4DA3D4]" size={20} />}
                  title="Prescription Queue Alerts"
                  description="Notify when new prescriptions arrive in the queue."
                  checked={notifPrescriptionQueue}
                  onChange={() => {
                    const next = !notifPrescriptionQueue;
                    setNotifPrescriptionQueue(next);
                    savePreferences({ notifPrescriptionQueue: next });
                  }}
                />

                <ToggleRow
                  icon={<Bell className="text-[#4DA3D4]" size={20} />}
                  title="Notification Sounds"
                  description="Play sounds for urgent pharmacist alerts."
                  checked={notifSound}
                  onChange={() => {
                    const next = !notifSound;
                    setNotifSound(next);
                    savePreferences({ notifSound: next });
                  }}
                />
              </div>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="flex-1 overflow-y-auto p-8">
              <div className="flex flex-col gap-6">
                <h3 className="text-[16px] font-bold text-gray-900">Privacy & Data Protection</h3>

                <div className="flex flex-col gap-2">
                  <label className="text-[13px] font-bold text-gray-700">Automatic Session Timeout</label>
                  <p className="text-[12px] text-gray-500 mb-1">
                    Log out automatically after inactivity for better account safety.
                  </p>
                  <select
                    value={sessionTimeout}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSessionTimeout(next);
                      savePreferences({ sessionTimeout: next });
                    }}
                    className="bg-[#F0F5F9] rounded-xl px-4 py-3 text-[14px] outline-none max-w-xs"
                  >
                    <option value="15">15 Minutes</option>
                    <option value="30">30 Minutes</option>
                    <option value="60">60 Minutes</option>
                  </select>
                </div>

                <ToggleRow
                  icon={<Shield className="text-[#4DA3D4]" size={20} />}
                  title="Two-Step Verification"
                  description="Require OTP verification when logging in from a new device."
                  checked={twoFactor}
                  onChange={() => {
                    const next = !twoFactor;
                    setTwoFactor(next);
                    savePreferences({ twoFactor: next });
                  }}
                />

                <div className="p-4 bg-blue-50/50 rounded-2xl flex gap-4 items-start border border-blue-100">
                  <History className="text-[#355B85] mt-1 shrink-0" size={18} />
                  <div>
                    <p className="text-[13px] font-bold text-[#355B85]">Audit Logs</p>
                    <p className="text-[12px] text-[#355B85]/80 leading-relaxed">
                      All medicine and patient dispensing actions are logged for safety and compliance.
                    </p>
                  </div>
                </div>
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
        className="w-10 h-5 appearance-none bg-gray-300 rounded-full relative cursor-pointer checked:bg-[#4DA3D4] transition-all before:content-[''] before:absolute before:w-4 before:h-4 before:bg-white before:rounded-full before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5"
      />
    </div>
  );
}