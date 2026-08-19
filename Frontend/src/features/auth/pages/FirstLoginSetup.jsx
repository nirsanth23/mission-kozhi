import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import bgImage from "../../../assets/login-bg.png";
import { firstLoginChangePassword, ROLE_HOME } from "../services/authService";

export default function FirstLoginSetup() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();

  // Get state from navigation
  const tempToken = location.state?.tempToken;
  const username = location.state?.username;
  const rememberDevice = location.state?.rememberDevice || false;
  const deviceLabel = location.state?.deviceLabel || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [destination, setDestination] = useState("/login");

  // Guard: no token in state
  if (!tempToken) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Invalid Session</h2>
          <p className="text-slate-600 mb-6">
            No active first-login session found. Please try logging in again.
          </p>
          <Link
            to="/login"
            className="text-[#0a1e56] font-bold hover:underline transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Please enter a new password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const result = await firstLoginChangePassword(tempToken, password, rememberDevice, deviceLabel);

      if (result.ok) {
        setSuccess(true);
        const roleKey = result.session.role ? result.session.role.trim().toUpperCase() : "";
        setDestination(ROLE_HOME[roleKey] || "/login");
      } else {
        setError(result.message || "Failed to set password. Please log in again.");
      }
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6 bg-cover bg-center relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-[#06153c]/90 backdrop-blur-sm" />

      <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-2xl relative z-10 border border-white/20">

        {/* Logo */}
        <div className="text-center mb-8">
          <img
            src={hospitalLogo}
            alt={`${hospitalName} Logo`}
            className="h-12 mx-auto mb-6 object-contain"
          />
          <h2 className="text-[#0a1e56] font-extrabold text-2xl tracking-tight mb-2">
            Secure Your Account
          </h2>
          <p className="text-slate-500 text-sm font-medium">
            Welcome, {username}! Since this is your first time logging in, you must set a new password.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl animate-in fade-in zoom-in duration-300">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700 font-semibold leading-relaxed">{error}</p>
          </div>
        )}

        {/* Success */}
        {success ? (
          <div className="text-center animate-in fade-in zoom-in duration-300">
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Password Set Successfully!</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-8">
              Your account is now secure. Taking you to your dashboard...
            </p>
            <button
              onClick={() => navigate(destination, { replace: true })}
              className="w-full py-3.5 bg-[#0a1e56] text-white rounded-xl font-bold hover:bg-[#06153c] transition-colors cursor-pointer"
            >
              Continue to Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 animate-in fade-in zoom-in duration-300">
            {/* New Password */}
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-2 block">
                New Password
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 focus-within:border-sky-500 focus-within:ring-4 focus-within:ring-sky-500/10 px-4 py-3.5 bg-slate-50 transition-all cursor-text">
                <Lock className="h-5 w-5 text-slate-400" />
                <input
                  type={showPw ? "text" : "password"}
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-1"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-2 block">
                Confirm New Password
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 focus-within:border-sky-500 focus-within:ring-4 focus-within:ring-sky-500/10 px-4 py-3.5 bg-slate-50 transition-all cursor-text">
                <Lock className="h-5 w-5 text-slate-400" />
                <input
                  type={showPw ? "text" : "password"}
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer mt-2"
            >
              {loading ? "Saving Password..." : "Set Password & Continue"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
