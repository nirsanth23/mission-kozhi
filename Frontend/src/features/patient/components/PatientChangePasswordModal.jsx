import React, { useState } from "react";
import { Lock, Eye, EyeOff, X, CheckCircle2, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getSession, logout } from "../../auth/services/authService";

// Lets an authenticated patient change their own portal password.
// The backend clears the active session on success (same as reset-password),
// so the patient is signed out and sent back to the login page afterwards.
export default function PatientChangePasswordModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPass, setShowPass] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setError("");
  };

  const toggleShow = (field) =>
    setShowPass((prev) => ({ ...prev, [field]: !prev[field] }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.currentPassword || !form.newPassword) {
      setError("Please fill in all fields.");
      return;
    }
    if (form.newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const session = getSession();
      const res = await fetch("/api/patient-portal/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.token}`,
        },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(true);
        // The old token is no longer accepted — clear local state and re-login.
        setTimeout(() => {
          logout();
          navigate("/patient/login", { replace: true });
        }, 2000);
      } else {
        setError(data.message || "Failed to change password. Please try again.");
      }
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: "currentPassword", label: "Current Password" },
    { key: "newPassword", label: "New Password" },
    { key: "confirmPassword", label: "Confirm New Password" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in-up">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative text-left font-['Poppins',sans-serif]">

        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 transition-colors disabled:opacity-40"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {success ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Password Changed</h3>
            <p className="text-sm text-slate-500 font-medium">
              For your security you have been signed out. Redirecting you to the login page…
            </p>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 bg-blue-50 text-[#002094] rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-black text-slate-800 mb-2 text-center">Change Password</h3>
            <p className="text-sm text-slate-500 font-medium mb-6 text-center">
              Choose a new password of at least 8 characters. You will be signed out on all devices.
            </p>

            {error && (
              <div className="mb-5 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2 text-red-600 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-[1px]" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {fields.map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    {label}
                  </label>
                  <div className="relative">
                    <input
                      type={showPass[key] ? "text" : "password"}
                      value={form[key]}
                      onChange={handleChange(key)}
                      disabled={loading}
                      autoComplete={key === "currentPassword" ? "current-password" : "new-password"}
                      className="w-full px-4 py-3 pr-11 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#002094]/20 focus:border-[#002094] transition-all disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShow(key)}
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      aria-label={showPass[key] ? "Hide password" : "Show password"}
                    >
                      {showPass[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-[#002094] hover:bg-[#001773] text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Updating…" : "Update Password"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="w-full py-4 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 rounded-xl text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
