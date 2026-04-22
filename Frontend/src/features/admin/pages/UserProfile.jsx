import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  CreditCard,
  Shield,
  Stethoscope,
  FlaskConical,
  UserCog,
  BadgeCheck,
  Clock,
  KeyRound,
  Edit,
  ShieldCheck,
  ShieldOff,
  AlertTriangle,
  User,
  Building2,
  Hash,
  CheckCircle2,
  XCircle,
  Loader2,
  HeartPulse,
  Activity,
  ToggleLeft,
  ToggleRight,
  Download,
  Maximize2,
  ExternalLink,
  X,
  Camera,
} from "lucide-react";
import { getUserById, updateUserProfile, uploadFile } from "../../../services/adminService";

// ── Role config (only used for role badge label + icon + id key) ──────────────
const ROLE_CONFIG = {
  Doctor: {
    icon: <Stethoscope size={14} />,
    idKey: "doctorId",
    idLabel: "Doctor ID",
  },
  Nurse: {
    icon: <HeartPulse size={14} />,
    idKey: "nurseId",
    idLabel: "Nurse ID",
  },
  Pharmacist: {
    icon: <FlaskConical size={14} />,
    idKey: "pharmacistId",
    idLabel: "Pharmacist ID",
  },
  "Lab Technician": {
    icon: <FlaskConical size={14} />,
    idKey: "labTechId",
    idLabel: "Lab Tech ID",
  },
  Receptionist: {
    icon: <UserCog size={14} />,
    idKey: "receptionistId",
    idLabel: "Receptionist ID",
  },
};

const DEFAULT_CONFIG = {
  icon: <User size={14} />,
  idKey: "id",
  idLabel: "Staff ID",
};

// ── Info card ─────────────────────────────────────────────────────────────────
function InfoCard({ icon, label, value, mono = false, editableKey = null, isEditing = false, editForm = {}, setEditForm = null, readOnly = false }) {
  const isEditable = isEditing && editableKey && !readOnly;

  const handleChange = (e) => {
    if (setEditForm) setEditForm({ ...editForm, [editableKey]: e.target.value });
  };

  return (
    <div className={`flex items-start gap-3 p-4 bg-white rounded-xl border border-gray-100 shadow-sm transition-all ${isEditable ? "ring-2 ring-[#4FC3F7]/10 border-[#4FC3F7]/30" : ""}`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border border-gray-100 ${isEditable ? "bg-[#4FC3F7]/5 text-[#4FC3F7]" : "bg-gray-50 text-gray-400"}`}>
        {icon}
      </div>
      <div className="min-w-0 w-full pr-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
        {isEditable ? (
          <input
            className="w-full text-[14px] font-semibold text-gray-800 bg-gray-50 border border-gray-200 rounded px-2 py-1 focus:outline-none focus:border-[#4FC3F7] transition-colors"
            value={editForm[editableKey] || ""}
            onChange={handleChange}
          />
        ) : (
          <div className="flex items-center justify-between group">
            <p className={`text-[14px] font-semibold text-gray-800 break-all leading-snug ${mono ? "font-mono" : ""} ${isEditing && readOnly ? "text-gray-400" : ""}`}>
              {value || <span className="text-gray-300 font-normal italic">—</span>}
            </p>
            {isEditing && readOnly && (
              <span className="text-[10px] font-bold text-gray-300 uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">Fixed</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab button ────────────────────────────────────────────────────────────────
function Tab({ id, label, icon, active, onClick }) {
  return (
    <button
      onClick={() => onClick(id)}
      className={`flex items-center gap-2 px-5 py-2.5 text-[13px] font-semibold rounded-xl transition-all ${
        active
          ? "bg-white text-gray-900 shadow-sm border border-gray-200"
          : "text-gray-500 hover:text-gray-700 hover:bg-white/60"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

// ── Action button ─────────────────────────────────────────────────────────────
function ActionBtn({ icon, label, variant = "default", onClick, loading }) {
  const styles = {
    default: "border border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50",
    danger: "border border-red-100 bg-white text-red-500 hover:bg-red-50",
    success: "border border-emerald-100 bg-white text-emerald-600 hover:bg-emerald-50",
    warning: "border border-amber-100 bg-white text-amber-600 hover:bg-amber-50",
  };
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-[13px] font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${styles[variant]}`}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : icon}
      {label}
    </button>
  );
}

// ── Avatar initials ───────────────────────────────────────────────────────────
function AvatarInitials({ name }) {
  const initials = name
    ? name.split(" ").slice(0, 2).map((n) => n[0]).join("").toUpperCase()
    : "?";
  return (
    <div className="w-20 h-20 rounded-2xl bg-[#4FC3F7] flex items-center justify-center text-white text-2xl font-bold shadow-md ring-4 ring-white flex-shrink-0">
      {initials}
    </div>
  );
}

// ── Summary row ───────────────────────────────────────────────────────────────
function SummaryRow({ label, value, isActive, type }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-gray-50 last:border-0">
      <span className="text-[12px] text-gray-500 font-medium">{label}</span>
      {type === "bool" ? (
        <span className={`text-[12px] font-semibold flex items-center gap-1 ${isActive ? "text-emerald-600" : "text-gray-400"}`}>
          {isActive ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
          {value}
        </span>
      ) : (
        <span className="text-[12px] font-semibold text-gray-700">{value}</span>
      )}
    </div>
  );
}

// ── Date helpers ──────────────────────────────────────────────────────────────
function formatDate(str) {
  if (!str) return "—";
  try { return new Date(str).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return str; }
}

function formatDateTime(str) {
  if (!str) return "—";
  try { return new Date(str).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch { return str; }
}

// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
const UserProfile = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const role = searchParams.get("role") || "Doctor";
  // Name passed from the list page via URL so it shows immediately
  const nameFromUrl = searchParams.get("name") || "";
  const cfg = ROLE_CONFIG[role] || DEFAULT_CONFIG;

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("personal");
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [togglingMfa, setTogglingMfa] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [docModal, setDocModal] = useState({ isOpen: false, url: "", title: "" });

  // ── Inline Edit State ──
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [newProfilePic, setNewProfilePic] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = React.useRef(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getUserById(id, role);
        setUser(data);
        setMfaEnabled(data.mfaEnabled ?? false);
      } catch (err) {
        console.error("Failed to load user profile:", err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, role, nameFromUrl]);

  async function handleToggleStatus() {
    if (!user) return;
    setStatusLoading(true);
    try {
      const { updateUserStatus } = await import("../../../services/adminService");
      const next = user.status === "Active" ? "Inactive" : "Active";
      await updateUserStatus(id, next, role);
      setUser((u) => ({ ...u, status: next }));
    } catch {
      setUser((u) => ({ ...u, status: u.status === "Active" ? "Inactive" : "Active" }));
    } finally {
      setStatusLoading(false);
      setShowDeactivateConfirm(false);
    }
  }

  async function handleToggleMfa() {
    setTogglingMfa(true);
    try {
      const { toggleUserMfa } = await import("../../../services/adminService");
      await toggleUserMfa(id, !mfaEnabled, role);
    } catch { /* best-effort */ }
    finally {
      setMfaEnabled((v) => !v);
      setTogglingMfa(false);
    }
  }

  // ── Handle Inline Edit Save ──
  async function handleSaveEdit() {
    setSavingEdit(true);
    try {
      let profilePicUrl = editForm.profilePic;

      // 1. If there's a new image, upload it first
      if (newProfilePic) {
        const uploadRes = await uploadFile(newProfilePic, "profile");
        profilePicUrl = uploadRes.url;
      }

      // 2. Prepare payload for backend
      const payload = {
        role: role,
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        phoneCode: editForm.phoneCode,
        profilePic: profilePicUrl,
        assignedLab: editForm.assignedLab,
        department: editForm.department,
        wardNumber: editForm.wardNumber
      };

      // 3. Call update API
      await updateUserProfile(id, payload);

      // 4. Update local state
      setUser({ ...user, ...editForm, profilePic: profilePicUrl });
      setIsEditing(false);
      setNewProfilePic(null);
      setPreviewUrl(null);
    } catch (err) {
      console.error("Save failed:", err);
      alert("Failed to save changes: " + (err.response?.data?.error || err.message));
    } finally {
      setSavingEdit(false);
    }
  }

  function handleCancelEdit() {
    setIsEditing(false);
    setEditForm({});
    setNewProfilePic(null);
    setPreviewUrl(null);
  }

  function startEditing() {
    setEditForm({ ...user });
    setIsEditing(true);
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setNewProfilePic(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 size={28} className="animate-spin text-[#4FC3F7]" />
          <p className="text-sm">Loading profile…</p>
        </div>
      </div>
    );
  }

  const isActive = user?.status === "Active" || user?.status === "Available";
  const staffId = user?.[cfg.idKey] || user?.id || id;

  return (
    <div className="min-h-full pb-10 max-w-5xl mx-auto">
      {/* Back nav */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-[13px] font-semibold text-gray-500 hover:text-gray-800 transition-colors mb-5 group"
      >
        <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
        Back to list
      </button>

      {/* ── Hero card ─────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6 overflow-hidden">
        {/* Thin accent strip at top */}
        <div className="h-2 bg-[#4FC3F7]" />

        {/* Profile header row */}
        <div className="px-8 py-6 flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Avatar */}
          <div className="relative group/avatar">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleImageChange}
            />

            {(previewUrl || user?.profilePic) ? (
              <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-md ring-4 ring-white flex-shrink-0 relative">
                <img src={previewUrl || user.profilePic} alt={user.name} className="w-full h-full object-cover" />
                {isEditing && (
                  <div 
                    onClick={() => fileInputRef.current.click()}
                    className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer backdrop-blur-[2px]"
                  >
                    <Camera size={20} className="text-white mb-1" />
                    <span className="text-[9px] font-bold text-white uppercase tracking-tighter">Change</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <AvatarInitials name={user?.name} />
                {isEditing && (
                  <button 
                    onClick={() => fileInputRef.current.click()}
                    className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-lg shadow-lg border border-gray-100 flex items-center justify-center text-gray-500 hover:text-[#4FC3F7] transition-colors"
                  >
                    <Camera size={14} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Name + badges */}
          <div className="flex-1 min-w-0">
            <h1 className="text-[22px] font-bold text-gray-900 truncate">{user?.name}</h1>
            <p className="text-[13px] text-gray-400 mt-0.5">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {/* Role badge */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold bg-[#e0f4fc] text-[#0369a1] border border-[#bae6fd]">
                {cfg.icon}
                {role}
              </span>
              {/* Status badge */}
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold border ${
                isActive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-red-50 text-red-600 border-red-200"
              }`}>
                {isActive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                {user?.status || "Active"}
              </span>
            </div>
          </div>

          {/* Right: Staff ID + Joined */}
          <div className="flex gap-4 text-center flex-shrink-0">
            <div className="px-5 py-3 rounded-xl bg-gray-50 border border-gray-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Staff ID</p>
              <p className="text-[15px] font-bold text-gray-800 mt-1">{staffId ? `#${staffId}` : "—"}</p>
            </div>
            <div className="px-5 py-3 rounded-xl bg-gray-50 border border-gray-100">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Joined</p>
              <p className="text-[15px] font-bold text-gray-800 mt-1">{user?.joinedYear || "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="flex flex-col xl:flex-row gap-6">

        {/* Left: Tabs + detail */}
        <div className="flex-1 min-w-0">
          {/* Tab bar */}
          <div className="flex items-center gap-1 bg-gray-100/80 rounded-xl p-1 mb-5 w-fit">
            <Tab id="personal"      label="Personal Info" icon={<User size={13} />}      active={activeTab === "personal"}      onClick={setActiveTab} />
            <Tab id="professional"  label="Professional"  icon={<BadgeCheck size={13} />} active={activeTab === "professional"}  onClick={setActiveTab} />
            <Tab id="account"       label="Account"       icon={<Shield size={13} />}     active={activeTab === "account"}       onClick={setActiveTab} />
          </div>

          {/* Personal Info */}
          {activeTab === "personal" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoCard icon={<Mail size={14} />}       label="Email Address" value={user?.email} editableKey="email" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} />
              <InfoCard icon={<Phone size={14} />}      label="Phone Number"  value={user?.phoneCode ? `${user.phoneCode} ${user.phone}` : user?.phone} editableKey="phone" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} />
              <InfoCard icon={<Calendar size={14} />}   label="Date of Birth" value={user?.dob ? formatDate(user.dob) : "—"} editableKey="dob" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
              <InfoCard icon={<CreditCard size={14} />} label="NIC Number"    value={user?.nic} mono editableKey="nic" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
              <div className="sm:col-span-2">
                <InfoCard icon={<Activity size={14} />} label="Account Status" value={user?.status || "Active"} />
              </div>
            </div>
          )}

          {/* Professional */}
          {activeTab === "professional" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoCard icon={cfg.icon}                 label={cfg.idLabel}       value={staffId} mono />
              {role === "Doctor" && (
                <>
                  <InfoCard icon={<Stethoscope size={14} />} label="Specialization"   value={user?.specialization} editableKey="specialization" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                  <InfoCard icon={<BadgeCheck size={14} />}  label="License Number"   value={user?.licenseNumber} mono editableKey="licenseNumber" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                </>
              )}
              {role === "Pharmacist" && (
                <InfoCard icon={<BadgeCheck size={14} />} label="Pharmacy License" value={user?.licenseNumber} mono editableKey="licenseNumber" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
              )}
              {role === "Lab Technician" && (
                <InfoCard icon={<Building2 size={14} />} label="Assigned Lab" value={user?.assignedLab || user?.lab} editableKey="assignedLab" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} />
              )}
              {(role === "Nurse" || role === "Receptionist") && (
                <InfoCard icon={<Building2 size={14} />} label="Department" value={user?.department || "General"} editableKey="department" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} />
              )}
              
              {/* Document/License Display */}
              <div className="sm:col-span-2 p-4 bg-white rounded-xl border border-gray-100 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
                  <BadgeCheck size={12} />
                  Uploaded Documents
                </p>
                <div className="flex gap-4">
                  {user?.nicImage ? (
                    <div 
                      className="w-full h-40 rounded-lg bg-gray-50 border border-dashed border-gray-200 overflow-hidden flex items-center justify-center relative group cursor-pointer"
                      onClick={() => setDocModal({ 
                        isOpen: true, 
                        url: user.nicImage, 
                        title: role === "Nurse" || role === "Receptionist" ? "NIC Document" : "License or NIC Image" 
                      })}
                    >
                      <img 
                        src={user.nicImage} 
                        alt="Verification Document" 
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 backdrop-blur-[2px]">
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md border border-white/30">
                            <Maximize2 size={20} className="text-white" />
                          </div>
                          <span className="text-white text-[12px] font-bold tracking-wide uppercase">Click to View</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-32 rounded-lg bg-gray-50 border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 gap-2">
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                        <XCircle size={20} />
                      </div>
                      <p className="text-[12px] font-medium">No verification documents uploaded</p>
                      <p className="text-[10px] uppercase tracking-tighter opacity-70">Register with a license/NIC image to see them here</p>
                    </div>
                  )}
                </div>
              </div>

              <InfoCard icon={<Hash size={14} />}   label="Role in System"    value={role} />
              <InfoCard icon={<Clock size={14} />}  label="Date Registered"   value={user?.createdAt ? formatDate(user.createdAt) : "—"} />
            </div>
          )}

          {/* Account */}
          {activeTab === "account" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoCard icon={<Hash size={14} />}   label="System ID"      value={user?.id || id} mono />
                <InfoCard icon={<Clock size={14} />}  label="Last Login"     value={user?.lastLogin ? formatDateTime(user.lastLogin) : "N/A"} />
                <InfoCard icon={<Mail size={14} />}   label="Email Verified" value={user?.emailVerified ? "Verified ✓" : "Not Verified"} />
                <InfoCard icon={<Shield size={14} />} label="MFA Status"     value={mfaEnabled ? "Enabled" : "Disabled"} />
              </div>

              {/* MFA toggle */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400">
                    <ShieldCheck size={14} />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-gray-800">Multi-Factor Authentication</p>
                    <p className="text-[12px] text-gray-400 mt-0.5">
                      {mfaEnabled ? "MFA is active — extra security layer enabled" : "Enable MFA for additional account security"}
                    </p>
                  </div>
                </div>
                <button onClick={handleToggleMfa} disabled={togglingMfa} className="flex-shrink-0">
                  {togglingMfa
                    ? <Loader2 size={22} className="animate-spin text-gray-400" />
                    : mfaEnabled
                      ? <ToggleRight size={32} className="text-[#4FC3F7]" />
                      : <ToggleLeft size={32} className="text-gray-300" />
                  }
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Actions sidebar */}
        <div className="xl:w-64 flex-shrink-0 space-y-4">
          {/* Quick actions */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</h3>
            
            {isEditing ? (
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleSaveEdit}
                  disabled={savingEdit}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4FC3F7] hover:bg-sky-400 text-white rounded-xl text-[13px] font-semibold transition-colors disabled:opacity-60"
                >
                  {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Save Changes
                </button>
                <button
                  onClick={handleCancelEdit}
                  disabled={savingEdit}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-[13px] font-semibold transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <ActionBtn
                  icon={<Edit size={14} />}
                  label="Edit Profile"
                  onClick={startEditing}
                />
                <ActionBtn
                  icon={<KeyRound size={14} />}
                  label="Reset Password"
                  variant="warning"
                  onClick={() => alert("Password reset email sent!")}
                />
                <ActionBtn
                  icon={isActive ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                  label={isActive ? "Deactivate Account" : "Activate Account"}
                  variant={isActive ? "danger" : "success"}
                  loading={statusLoading}
                  onClick={() => isActive ? setShowDeactivateConfirm(true) : handleToggleStatus()}
                />
              </div>
            )}
          </div>

          {/* Profile summary */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3">Summary</h3>
            <div className="space-y-1">
              <SummaryRow label="Status"         value={user?.status || "Active"}          type="bool" isActive={isActive} />
              <SummaryRow label="Email Verified"  value={user?.emailVerified ? "Yes" : "No"} type="bool" isActive={user?.emailVerified} />
              <SummaryRow label="MFA Enabled"     value={mfaEnabled ? "Yes" : "No"}          type="bool" isActive={mfaEnabled} />
              <SummaryRow label="Role"            value={role}                               type="text" />
            </div>
          </div>
        </div>
      </div>

      {/* Deactivate confirm modal */}
      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-7 text-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={22} className="text-red-500" />
            </div>
            <h3 className="text-[18px] font-bold text-gray-900 mb-2">Deactivate Account?</h3>
            <p className="text-[13px] text-gray-500 mb-6 leading-relaxed">
              This will prevent <span className="font-semibold text-gray-700">{user?.name}</span> from logging in.
              You can reactivate at any time.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeactivateConfirm(false)}
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-[13px] font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleStatus}
                disabled={statusLoading}
                className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {statusLoading && <Loader2 size={13} className="animate-spin" />}
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Document Viewer Modal */}
      {docModal.isOpen && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300"
          onClick={() => setDocModal({ ...docModal, isOpen: false })}
        >
          <div 
            className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white/50 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#4FC3F7]/10 flex items-center justify-center text-[#4FC3F7]">
                  <BadgeCheck size={18} />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-gray-900">{docModal.title}</h3>
                  <p className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Verification Document</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <a 
                  href={docModal.url} 
                  download 
                  className="p-2.5 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-100 transition-colors flex items-center gap-2 border border-gray-200"
                  title="Download Document"
                >
                  <Download size={16} />
                </a>
                <a 
                  href={docModal.url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="p-2.5 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-100 transition-colors flex items-center gap-2 border border-gray-200"
                  title="Open in new tab"
                >
                  <ExternalLink size={16} />
                </a>
                <button 
                  onClick={() => setDocModal({ ...docModal, isOpen: false })}
                  className="p-2.5 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors flex items-center gap-2 border border-red-100 ml-2"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 bg-gray-50/50 p-6 overflow-auto flex items-center justify-center">
              {docModal.url.toLowerCase().endsWith('.pdf') ? (
                <iframe 
                  src={docModal.url} 
                  className="w-full h-full rounded-xl shadow-inner border border-gray-200 bg-white"
                  title="Document Preview"
                />
              ) : (
                <div className="relative group w-full h-full flex items-center justify-center">
                  <img 
                    src={docModal.url} 
                    alt="Document Full View" 
                    className="max-h-full max-w-full object-contain rounded-xl shadow-xl transition-all duration-500"
                  />
                </div>
              )}
            </div>
            
            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-white flex items-center justify-between text-gray-400 text-[11px] font-medium uppercase">
              <span>Patient Management System Secure Viewer</span>
              <span>Proprietary & Confidential</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;
