import React, { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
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
  ChevronRight,
  Smartphone,
} from "lucide-react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { getUserById, updateUserProfile, uploadFile, sendPasswordResetLink, sendOtp, verifyOtp, getUserTrustedDevices, revokeUserTrustedDevice } from "../../../services/adminService";
import AdminConfirmModal from "../components/AdminConfirmModal";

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
function InfoCard({ icon, label, value, mono = false, editableKey = null, isEditing = false, editForm = {}, setEditForm = null, readOnly = false, maxLength }) {
  const isEditable = isEditing && editableKey && !readOnly;

  const handleChange = (e) => {
    if (setEditForm) setEditForm({ ...editForm, [editableKey]: e.target.value });
  };

  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${isEditable
      ? "bg-white ring-2 ring-[#0A1B44]/10 border-[#0A1B44] shadow-sm"
      : "bg-[#F8FAFC] border-slate-200/60 hover:bg-slate-100/40 hover:border-slate-300 hover:shadow-sm"
      }`}>
      <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${isEditable
        ? "bg-[#0A1B44]/5 text-[#0A1B44] border-[#0A1B44]/20 shadow-sm"
        : "bg-[#D8E6F8] text-[#0A1B44] border-[#D8E6F8]/40 shadow-sm"
        }`}>
        {icon}
      </div>
      <div className="min-w-0 w-full pr-2">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
        {isEditable ? (
          <input
            className="w-full text-[13.5px] font-semibold text-gray-800 bg-white border border-gray-250 rounded px-2.5 py-1 focus:outline-none focus:border-[#0A1B44] transition-colors"
            value={editForm[editableKey] || ""}
            onChange={handleChange}
            maxLength={maxLength}
          />
        ) : (
          <div className="flex items-center justify-between group">
            <div className={`text-[13.5px] font-semibold text-slate-800 break-all leading-snug ${mono ? "font-mono" : ""} ${isEditing && readOnly ? "text-slate-400" : ""}`}>
              {value || <span className="text-slate-350 font-normal italic">—</span>}
            </div>
            {isEditing && readOnly && (
              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">Fixed</span>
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
      className={`flex items-center gap-2 px-5 py-2.5 text-[13px] font-bold rounded-xl transition-all border ${active
        ? "bg-[#D8E6F8] text-[#0A1B44] border-[#D8E6F8]/50 shadow-sm font-black"
        : "text-slate-500 border-transparent hover:text-[#0A1B44] hover:bg-white/80"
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
    default: "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-slate-350 hover:bg-slate-100 hover:text-[#0A1B44]",
    danger: "border border-red-150 bg-red-50/50 text-red-600 hover:bg-red-50 hover:border-red-300",
    success: "border border-emerald-150 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300",
    warning: "border border-amber-150 bg-amber-50/50 text-amber-700 hover:bg-amber-50 hover:border-amber-300",
  };
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[12.5px] font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm ${styles[variant]}`}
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
    <div className="w-20 h-20 rounded-2xl bg-white/10  flex items-center justify-center text-white text-2xl font-bold shadow-lg border border-white/20 ring-4 ring-white/10 flex-shrink-0">
      {initials}
    </div>
  );
}

// ── Summary row ───────────────────────────────────────────────────────────────
function SummaryRow({ label, value, isActive, type }) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-[12.5px] text-slate-500 font-semibold">{label}</span>
      {type === "bool" ? (
        <span className={`text-[11.5px] font-bold flex items-center gap-1 px-2.5 py-0.5 rounded-full border ${isActive
          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
          : "bg-slate-50 text-slate-400 border-slate-100"
          }`}>
          {value}
        </span>
      ) : (
        <span className="text-[12px] font-bold text-slate-800 bg-[#D8E6F8]/50 px-2.5 py-0.5 rounded border border-[#D8E6F8]/40">{value}</span>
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
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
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

  const [trustedDevices, setTrustedDevices] = useState([]);
  const [loadingDevices, setLoadingDevices] = useState(false);

  const loadDevices = async () => {
    try {
      setLoadingDevices(true);
      const staffId = user?.[cfg.idKey] || user?.id || id;
      const res = await getUserTrustedDevices(staffId);
      setTrustedDevices(res.data || []);
    } catch (err) {
      console.error("Failed to load user trusted devices:", err);
    } finally {
      setLoadingDevices(false);
    }
  };

  const handleRevokeDevice = async (deviceId) => {
    try {
      const result = await Swal.fire({
        title: 'Are you sure?',
        text: "Revoke trust for this device? The user will have to complete MFA again.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#0A1B44',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, revoke it!'
      });

      if (result.isConfirmed) {
        const staffId = user?.[cfg.idKey] || user?.id || id;
        await revokeUserTrustedDevice(staffId, deviceId);
        Swal.fire({
          icon: 'success',
          title: 'Revoked!',
          text: 'Device trust has been revoked.',
          timer: 2000,
          showConfirmButton: false,
          toast: true,
          position: 'top-end'
        });
        loadDevices();
      }
    } catch (err) {
      console.error("Failed to revoke user device:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to revoke trusted device.',
        confirmButtonColor: '#0A1B44'
      });
    }
  };

  useEffect(() => {
    if (activeTab === "account") {
      loadDevices();
    }
  }, [activeTab, id]);

  async function handleToggleStatus() {
    if (!user) return;
    setStatusLoading(true);
    try {
      const { updateUserStatus } = await import("../../../services/adminService");
      const isCurrentlyActive = user.status === "Active" || user.status === "Available";
      const next = isCurrentlyActive ? "Deactivated" : "Active";
      await updateUserStatus(id, next, role);
      setUser((u) => ({ ...u, status: next }));
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update user status.";
      Swal.fire({ icon: "error", title: "Error", text: msg, confirmButtonColor: "#061E8A" });
    } finally {
      setStatusLoading(false);
    }
  }

  const [emailOtpModal, setEmailOtpModal] = useState({ open: false, email: "", otp: "", profilePicUrl: "" });

  async function handleToggleMfa() {
    setTogglingMfa(true);
    try {
      const { toggleUserMfa } = await import("../../../services/adminService");
      const staffId = user?.[cfg.idKey] || user?.id || id;
      const res = await toggleUserMfa(staffId, !mfaEnabled, role);
      const updatedVal = (res && typeof res.mfaEnabled === 'boolean') ? res.mfaEnabled : !mfaEnabled;
      setMfaEnabled(updatedVal);
      if (user) {
        setUser((u) => ({ ...u, mfaEnabled: updatedVal }));
      }
      Swal.fire({
        title: 'Success',
        text: `MFA has been ${updatedVal ? 'enabled' : 'disabled'} successfully.`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (err) {
      console.error("Failed to toggle MFA", err);
      Swal.fire({
        title: 'Error',
        text: err.response?.data?.error || err.message || 'Failed to update MFA status.',
        icon: 'error',
        confirmButtonColor: '#0A1B44'
      });
    } finally {
      setTogglingMfa(false);
    }
  }

  async function handlePasswordReset() {
    setIsResettingPassword(true);
    try {
      const response = await sendPasswordResetLink(id, role);
      toast.success(response.message || 'Password reset link sent successfully.');
    } catch (error) {
      console.error("Password reset error:", error);
      toast.error(error.response?.data?.error || 'Failed to send password reset link.');
    } finally {
      setIsResettingPassword(false);
    }
  }

  const handleQuickResetPassword = () => {
    setActiveTab("account");
    setTimeout(() => {
      const el = document.getElementById("password-reset-section");
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add("ring-2", "ring-indigo-500", "ring-offset-2", "bg-indigo-50/50");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-indigo-500", "ring-offset-2", "bg-indigo-50/50");
        }, 2000);
      }
    }, 100);
  };

  // ── Handle Inline Edit Save ──
  async function finalizeSaveProfile(profilePicUrl) {
    const payload = {
      role: role,
      name: editForm.name,
      email: editForm.email,
      phone: editForm.phone,
      phoneCode: editForm.phoneCode,
      profilePic: profilePicUrl,
      assignedLab: editForm.assignedLab,
      department: editForm.department,
      wardNumber: editForm.wardNumber,
      nurseType: editForm.nurseType
    };

    await updateUserProfile(id, payload);
    setUser({ ...user, ...editForm, profilePic: profilePicUrl });
    setIsEditing(false);
    setNewProfilePic(null);
    setPreviewUrl(null);
    toast.success("Profile saved successfully.");
  }

  async function handleSaveEdit() {
    setSavingEdit(true);
    try {
      let profilePicUrl = editForm.profilePic;

      // 1. If there's a new image, upload it first
      if (newProfilePic) {
        const uploadRes = await uploadFile(newProfilePic, "profile");
        profilePicUrl = uploadRes.url;
      }

      // 1.5. If email changed, require OTP verification
      if (editForm.email !== user.email) {
        setSavingEdit(false);
        try {
          await sendOtp(editForm.email);
          let resendTimer = 60;
          let expiryTimer = 300;
          let swalTimerInterval;

          const formatTime = (seconds) => {
            const m = Math.floor(seconds / 60);
            const s = seconds % 60;
            return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
          };

          window.handleSwalResendOtp = async () => {
            if (resendTimer > 0) return;
            try {
              const btn = document.getElementById('swal-resend-btn');
              if (btn) btn.innerText = 'Sending...';
              await sendOtp(editForm.email);
              resendTimer = 60;
              expiryTimer = 300;
            } catch (err) {
              console.error("Failed to resend OTP", err);
            }
          };

          const updateTimers = () => {
             const resendBtn = document.getElementById('swal-resend-btn');
             const expiryText = document.getElementById('swal-expiry-text');
             if (resendBtn && resendTimer > 0) {
                 resendBtn.innerText = `Resend in ${resendTimer}s`;
                 resendBtn.disabled = true;
                 resendBtn.style.cursor = 'not-allowed';
             } else if (resendBtn) {
                 resendBtn.innerText = 'Resend OTP';
                 resendBtn.disabled = false;
                 resendBtn.style.cursor = 'pointer';
             }
             if (expiryText) {
                 expiryText.innerText = expiryTimer > 0 ? `Expires in ${formatTime(expiryTimer)}` : 'OTP Expired';
             }
          };

          const { isConfirmed } = await Swal.fire({
            title: 'Verify New Email',
            html: `We sent a 6-digit verification code to <b>${editForm.email}</b>.<br/>Please enter it below to authorize this change.<br/>
                   <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; margin-top: 15px;">
                      <span id="swal-expiry-text" style="color: #ef4444; font-weight: bold;">Expires in 05:00</span>
                      <button id="swal-resend-btn" onclick="window.handleSwalResendOtp()" type="button" disabled style="padding: 4px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; cursor: not-allowed; font-weight: 600; color: #0A1B44;">Resend in 60s</button>
                   </div>`,
            input: 'text',
            inputAttributes: {
              maxlength: 6,
              autocapitalize: 'off',
              autocorrect: 'off',
              placeholder: '123456'
            },
            didOpen: () => {
                updateTimers();
                swalTimerInterval = setInterval(() => {
                   if (resendTimer > 0) resendTimer--;
                   if (expiryTimer > 0) expiryTimer--;
                   updateTimers();
                }, 1000);
            },
            willClose: () => {
                clearInterval(swalTimerInterval);
                delete window.handleSwalResendOtp;
            },
            showCancelButton: true,
            confirmButtonText: 'Verify & Save',
            showLoaderOnConfirm: true,
            confirmButtonColor: '#0A1B44',
            preConfirm: async (otpInput) => {
              if (!otpInput) {
                Swal.showValidationMessage('Please enter the OTP');
                return false;
              }
              if (expiryTimer === 0) {
                Swal.showValidationMessage('OTP has expired. Please resend.');
                return false;
              }
              try {
                await verifyOtp(editForm.email, otpInput);
                return true;
              } catch (error) {
                Swal.showValidationMessage(error.response?.data?.error || 'Invalid OTP');
                return false;
              }
            },
            allowOutsideClick: () => !Swal.isLoading()
          });

          if (!isConfirmed) {
            return; // Admin cancelled the OTP prompt
          }
          setSavingEdit(true); // Resume saving state
        } catch (error) {
          toast.error(error.response?.data?.error || 'Failed to send OTP to the new email address.');
          return;
        }
      }

      await finalizeSaveProfile(profilePicUrl);
    } catch (err) {
      console.error("Save failed:", err);
      toast.error("Failed to save changes: " + (err.response?.data?.error || err.message));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleVerifyOtpAndSave() {
    if (!emailOtpModal.otp || emailOtpModal.otp.trim().length !== 6) {
      toast.error("Please enter the 6-digit OTP.");
      return;
    }
    setSavingEdit(true);
    try {
      await verifyOtp(emailOtpModal.email, emailOtpModal.otp.trim());
      const picUrl = emailOtpModal.profilePicUrl;
      setEmailOtpModal({ open: false, email: "", otp: "", profilePicUrl: "" });
      await finalizeSaveProfile(picUrl);
    } catch (error) {
      toast.error(error.response?.data?.error || "Invalid OTP");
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
          <Loader2 size={28} className="animate-spin text-[#0A1B44]" />
          <p className="text-sm">Loading profile…</p>
        </div>
      </div>
    );
  }

  const isActive = user?.status === "Active" || user?.status === "Available";
  const staffId = user?.[cfg.idKey] || user?.id || id;

  return (
    <div className="min-h-full pb-10 max-w-5xl mx-auto">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-400 mb-5 select-none">
        <Link to="/admin/management/users" className="hover:text-[#0A1B44] transition-colors cursor-pointer">
          User & Role Management
        </Link>
        <ChevronRight size={12} className="text-slate-350" />
        <span className="text-slate-650">Staff Profile</span>
        <ChevronRight size={12} className="text-slate-350" />
        <span className="text-[#0A1B44] font-bold">{user?.name}</span>
      </div>

      {/* ── Hero card with Corporate Blue Gradient Banner ─────────────────── */}
      <div className="bg-gradient-to-r from-[#0A1B44] to-[#162f6b] rounded-2xl shadow-md mb-6 overflow-hidden relative border border-[#0A1B44]/20">
        {/* Subtle background graphics decoration */}
        <div className="absolute right-0 top-0 w-64 h-full bg-white/5 opacity-10 pointer-events-none transform skew-x-12 translate-x-16" />

        {/* Profile header row */}
        <div className="px-8 py-8 flex flex-col sm:flex-row sm:items-center gap-6 relative z-10">
          {/* Avatar */}
          <div className="relative group/avatar flex-shrink-0">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleImageChange}
            />

            {(previewUrl || user?.profilePic) ? (
              <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-lg ring-4 ring-white/20 flex-shrink-0 relative">
                <img src={previewUrl || user.profilePic} alt={user.name} className="w-full h-full object-cover" />
                {isEditing && (
                  <div
                    onClick={() => fileInputRef.current.click()}
                    className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-opacity cursor-pointer "
                  >
                    <Camera size={18} className="text-white mb-1" />
                    <span className="text-[8px] font-extrabold text-white uppercase tracking-wider">Change</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <AvatarInitials name={user?.name} />
                {isEditing && (
                  <button
                    onClick={() => fileInputRef.current.click()}
                    className="absolute -bottom-1 -right-1 w-7 h-7 bg-white rounded-lg shadow-md border border-slate-100 flex items-center justify-center text-[#0A1B44] hover:text-[#152a5a] transition-colors"
                  >
                    <Camera size={13} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Name + badges */}
          <div className="flex-1 min-w-0 text-white">
            <h1 className="text-2xl font-black tracking-tight truncate">{user?.name}</h1>
            <p className="text-[13px] text-[#D8E6F8]/80 font-medium mt-0.5">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {/* Role badge */}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-white/15 text-white border border-white/10 ">
                {cfg.icon}
                {role}
              </span>
              {/* Status badge */}
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold border  ${isActive
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                : "bg-red-500/10 text-red-300 border-red-500/20"
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
                {user?.status === "Deactivated" || user?.status === "Inactive" ? "Unavailable" : (user?.status || "Active")}
              </span>
            </div>
          </div>

          {/* Right: Staff ID + Joined */}
          <div className="flex gap-4 text-center flex-shrink-0 sm:ml-auto">
            <div className="px-5 py-3 rounded-2xl bg-white/10 border border-white/10  text-white min-w-[95px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#D8E6F8]/70">Staff ID</p>
              <p className="text-[16px] font-black mt-1 font-mono">{staffId ? staffId : "—"}</p>
            </div>
            <div className="px-5 py-3 rounded-2xl bg-white/10 border border-white/10  text-white min-w-[95px]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#D8E6F8]/70">Joined</p>
              <p className="text-[16px] font-black mt-1">{user?.createdAt ? formatDate(user.createdAt) : "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="flex flex-col xl:flex-row gap-6">

        {/* Left: Tabs + detail */}
        <div className="flex-1 min-w-0">
          {/* Tab bar */}
          <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 mb-5 w-fit border border-slate-200/50">
            <Tab id="personal" label="Personal Info" icon={<User size={13} />} active={activeTab === "personal"} onClick={setActiveTab} />
            <Tab id="professional" label="Professional" icon={<BadgeCheck size={13} />} active={activeTab === "professional"} onClick={setActiveTab} />
            <Tab id="account" label="Account" icon={<Shield size={13} />} active={activeTab === "account"} onClick={setActiveTab} />
          </div>

          {/* Tab Content Area */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Header bar */}
            <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200/60 flex items-center justify-between select-none">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#0A1B44]" />
                <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-wider">
                  {activeTab === "personal" && "Personal Information"}
                  {activeTab === "professional" && "Professional Details"}
                  {activeTab === "account" && "Account Security"}
                </h3>
              </div>
              <span className="text-[10px] font-black text-[#0A1B44] bg-[#D8E6F8] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {role} Directory
              </span>
            </div>

            <div className="p-6">
              {/* Personal Info */}
              {activeTab === "personal" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <InfoCard icon={<Mail size={14} />} label="Email Address" value={user?.email} editableKey="email" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} />
                    <InfoCard icon={<Phone size={14} />} label="Phone Number" value={user?.phoneCode ? `${user.phoneCode} ${user.phone}` : user?.phone} editableKey="phone" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} maxLength={10} />
                    <InfoCard icon={<Calendar size={14} />} label="Date of Birth" value={user?.dob ? formatDate(user.dob) : "—"} editableKey="dob" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                    <InfoCard icon={<CreditCard size={14} />} label="NIC Number" value={user?.nic} mono editableKey="nic" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                    <div className="sm:col-span-2">
                      <InfoCard icon={<Activity size={14} />} label="Account Status" value={
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-250"
                          : "bg-rose-50 text-rose-700 border-rose-250"
                          }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                          {user?.status === "Deactivated" || user?.status === "Inactive" ? "Unavailable" : (user?.status || "Active")}
                        </span>
                      } />
                    </div>
                  </div>
                </div>
              )}

              {/* Professional */}
              {activeTab === "professional" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <InfoCard icon={cfg.icon} label={cfg.idLabel} value={staffId} mono />
                    {role === "Doctor" && (
                      <>
                        <InfoCard icon={<Stethoscope size={14} />} label="Specialization" value={user?.specialization} editableKey="specialization" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                        <InfoCard icon={<BadgeCheck size={14} />} label="License Number" value={user?.licenseNumber} mono editableKey="licenseNumber" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                      </>
                    )}
                    {role === "Pharmacist" && (
                      <InfoCard icon={<BadgeCheck size={14} />} label="Pharmacy License" value={user?.licenseNumber} mono editableKey="licenseNumber" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                    )}
                    {role === "Lab Technician" && (
                      <InfoCard icon={<Building2 size={14} />} label="Assigned Lab" value={user?.assignedLab || user?.lab} editableKey="assignedLab" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                    )}
                    {role === "Receptionist" && (
                      <InfoCard icon={<Building2 size={14} />} label="Department" value={user?.department || "General"} editableKey="department" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                    )}
                    {role === "Nurse" && (
                      <>
                        <InfoCard icon={<Building2 size={14} />} label="Assigned Ward" value={user?.wardNumber || "General Ward"} editableKey="wardNumber" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                        <InfoCard icon={<User size={14} />} label="Nurse Type" value={user?.nurseType || "Normal Nurse"} editableKey="nurseType" isEditing={isEditing} editForm={editForm} setEditForm={setEditForm} readOnly={true} />
                      </>
                    )}

                    {/* Document/License Display */}
                    <div className="sm:col-span-2 mt-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                        <BadgeCheck size={13} className="text-[#0A1B44]" />
                        Uploaded Verification Documents
                      </p>
                      {user?.nicImage ? (
                        <div
                          className="w-full h-40 rounded-xl bg-slate-50 border border-dashed border-slate-350 overflow-hidden flex items-center justify-center relative group cursor-pointer shadow-sm hover:border-[#0A1B44]/30 transition-colors"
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
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300 ">
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center  border border-white/30">
                                <Maximize2 size={20} className="text-white" />
                              </div>
                              <span className="text-white text-[12px] font-bold tracking-wide uppercase">Click to View</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-36 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-2 p-4">
                          <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center border border-slate-100 shadow-sm text-slate-400">
                            <XCircle size={18} />
                          </div>
                          <p className="text-[12px] font-bold text-slate-500">No verification documents uploaded</p>
                          <p className="text-[10px] uppercase tracking-wider text-slate-405 text-center leading-normal">Register with a license/NIC image to see them here</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-slate-100">
                    <InfoCard icon={<Hash size={14} />} label="Role in System" value={role} />
                    <InfoCard icon={<Clock size={14} />} label="Date Registered" value={user?.createdAt ? formatDate(user.createdAt) : "—"} />
                  </div>
                </div>
              )}

              {/* Account */}
              {activeTab === "account" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <InfoCard icon={<Clock size={14} />} label="Last Login" value={user?.lastLogin ? formatDateTime(user.lastLogin) : "N/A"} />
                    <InfoCard icon={<Mail size={14} />} label="Email Verified" value={
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${user?.emailVerified
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-amber-50 text-amber-700 border-amber-250"
                        }`}>
                        {user?.emailVerified ? "Verified ✓" : "Pending Verification"}
                      </span>
                    } />
                    <div className="sm:col-span-2">
                      <InfoCard icon={<Shield size={14} />} label="MFA Status" value={
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${mfaEnabled
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-50 text-slate-500 border-slate-200"
                          }`}>
                          {mfaEnabled ? "Enabled" : "Disabled"}
                        </span>
                      } />
                    </div>
                  </div>

                  {/* MFA toggle */}
                  <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4 flex items-center justify-between gap-4 mt-2 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#D8E6F8] border border-[#D8E6F8] flex items-center justify-center text-[#0A1B44] shadow-sm">
                        <ShieldCheck size={16} />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-slate-800">Multi-Factor Authentication</p>
                        <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          {mfaEnabled ? "MFA is active — extra security layer enabled" : "Enable MFA for additional account security"}
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={handleToggleMfa} 
                      disabled={togglingMfa} 
                      className="relative inline-flex items-center cursor-pointer flex-shrink-0"
                    >
                      <div className={`w-11 h-6 rounded-full transition-colors duration-300 ease-in-out ${mfaEnabled ? 'bg-[#0A1B44]' : 'bg-slate-300'} relative`}>
                        <div className={`absolute top-1/2 -translate-y-1/2 left-[2px] w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform duration-300 ease-in-out flex items-center justify-center ${mfaEnabled ? 'translate-x-[20px]' : 'translate-x-0'}`}>
                          {togglingMfa && <Loader2 size={12} className="animate-spin text-[#0A1B44]" />}
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Password Reset Trigger */}
                  <div id="password-reset-section" className="bg-slate-50 border border-slate-200/70 rounded-xl p-4 flex items-center justify-between gap-4 mt-2 shadow-sm transition-all duration-500">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
                        <KeyRound size={16} />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-slate-800">Password Reset Link</p>
                        <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                          Send a secure email to allow the user to reset their password
                        </p>
                      </div>
                    </div>
                    <button 
                      onClick={handlePasswordReset} 
                      disabled={isResettingPassword} 
                      className="flex-shrink-0 px-4 py-2 bg-white border border-slate-250 text-slate-700 text-[12.5px] font-bold rounded-lg hover:bg-slate-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed shadow-sm flex items-center gap-2"
                    >
                      {isResettingPassword ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                      {isResettingPassword ? "Sending..." : "Send Link"}
                    </button>
                  </div>

                  {/* Remembered / Trusted Devices List */}
                  <div className="flex flex-col gap-4 border border-slate-200/70 rounded-xl p-4 bg-white text-left mt-2 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
                        <Smartphone size={16} />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-slate-800">Remembered / Trusted Devices</p>
                        <p className="text-[11.5px] text-slate-505 mt-0.5 leading-snug">
                          Devices registered by this user that bypass the MFA challenge
                        </p>
                      </div>
                    </div>

                    {loadingDevices ? (
                      <p className="text-sm text-gray-500 animate-pulse">Loading trusted devices...</p>
                    ) : trustedDevices.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No trusted devices registered.</p>
                    ) : (
                      <div className="flex flex-col gap-3 mt-2">
                        {trustedDevices.map((device) => (
                          <div key={device.id} className="flex justify-between items-center p-3 bg-[#F8FAFC] rounded-xl border border-slate-200/60">
                            <div className="flex flex-col gap-0.5">
                              <p className="text-[13.5px] font-bold text-slate-800">{device.deviceLabel || 'Unknown Device'}</p>
                              <p className="text-[11px] text-slate-500">
                                IP: {device.lastUsedIp || 'N/A'} • Expires: {device.expiresAt ? formatDateTime(device.expiresAt) : 'N/A'}
                              </p>
                            </div>
                            <button
                              onClick={() => handleRevokeDevice(device.id)}
                              className="bg-red-50 hover:bg-red-100 text-red-600 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors border border-red-205 cursor-pointer"
                            >
                              Revoke
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions sidebar */}
        <div className="xl:w-64 flex-shrink-0 space-y-4">
          {/* Quick actions sidebar panel */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm border-t-4 border-t-[#0A1B44]">
            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <UserCog size={13} className="text-[#0A1B44]" />
              Quick Actions
            </h3>

            {isEditing ? (
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleSaveEdit}
                  disabled={savingEdit}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0A1B44] hover:bg-[#152a5a] text-white rounded-xl text-[13px] font-bold transition-all shadow-md shadow-[#0A1B44]/15 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Save Changes
                </button>
                <button
                  onClick={handleCancelEdit}
                  disabled={savingEdit}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-[13px] font-semibold transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <ActionBtn
                  icon={<Edit size={14} className="text-[#0A1B44]" />}
                  label="Edit Profile"
                  onClick={startEditing}
                />
                <ActionBtn
                  icon={<KeyRound size={14} className="text-amber-500" />}
                  label="Reset Password"
                  variant="warning"
                  onClick={handleQuickResetPassword}
                />
                <ActionBtn
                  icon={isActive ? <ShieldOff size={14} className="text-red-500" /> : <ShieldCheck size={14} className="text-emerald-500" />}
                  label={isActive ? "Deactivate Account" : "Activate Account"}
                  variant={isActive ? "danger" : "success"}
                  loading={statusLoading}
                  onClick={handleToggleStatus}
                />
              </div>
            )}
          </div>

          {/* Profile summary card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 border-t-4 border-t-slate-350">
            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-3">Summary</h3>
            <div className="space-y-1">
              <SummaryRow label="Status" value={user?.status || "Active"} type="bool" isActive={isActive} />
              <SummaryRow label="Email Verified" value={user?.emailVerified ? "Yes" : "No"} type="bool" isActive={user?.emailVerified} />
              <SummaryRow label="MFA Enabled" value={mfaEnabled ? "Yes" : "No"} type="bool" isActive={mfaEnabled} />
              <SummaryRow label="Role" value={role} type="text" />
            </div>
          </div>
        </div>
      </div>

      {/* Document Viewer Modal */}
      {docModal.isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60  p-4 animate-in fade-in duration-300"
          onClick={() => setDocModal({ ...docModal, isOpen: false })}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white/50  sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#0A1B44]/10 flex items-center justify-center text-[#0A1B44]">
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

      <AdminConfirmModal
        open={emailOtpModal.open}
        title="Verify New Email"
        message={
          <div className="space-y-3 text-left">
            <p className="text-xs text-slate-600">
              We sent a 6-digit verification code to <strong>{emailOtpModal.email}</strong>. Please enter it below to authorize this change:
            </p>
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">6-Digit Verification Code</label>
              <input
                type="text"
                maxLength={6}
                value={emailOtpModal.otp}
                onChange={(e) => setEmailOtpModal(prev => ({ ...prev, otp: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-lg font-bold tracking-widest outline-none focus:border-[#061E8A] focus:bg-white"
                placeholder="123456"
                autoFocus
              />
            </div>
          </div>
        }
        confirmText="Verify & Save"
        cancelText="Cancel"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f]"
        iconType="info"
        onConfirm={handleVerifyOtpAndSave}
        onCancel={() => setEmailOtpModal({ open: false, email: "", otp: "", profilePicUrl: "" })}
      />
    </div>
  );
};

export default UserProfile;
