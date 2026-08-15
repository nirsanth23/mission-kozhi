import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, ArrowLeft, LockKeyhole, AlertCircle, CheckCircle2 } from "lucide-react";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import bgImage from "../../../assets/login-bg.png";

/**
 * StaffForgotPassword
 *
 * Allows doctors, nurses, pharmacists, receptionists, and lab technicians to
 * request a password-reset link via their username (staff ID).
 *
 * Flow:
 *  1. Staff enters their username (e.g. HMS-DOC-001).
 *  2. Backend looks up their email from the role table and emails a reset link.
 *  3. Staff clicks the link → StaffResetPassword page.
 */
export default function StaffForgotPassword() {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();

  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim()) {
      setError("Please enter your username (Staff ID).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim() }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(true);
      } else {
        setError(data.message || "Something went wrong. Please try again.");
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
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-[#06153c]/90 backdrop-blur-sm" />

      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-2xl relative z-10 border border-white/20">

        {/* Logo */}
        <div className="text-center mb-8">
          <img
            src={hospitalLogo}
            alt={`${hospitalName} Logo`}
            className="h-12 mx-auto mb-6 object-contain"
          />
          <h2 className="text-[#0a1e56] font-extrabold text-2xl tracking-tight mb-2">
            Forgot Password?
          </h2>
          <p className="text-slate-500 text-sm font-medium leading-relaxed">
            Enter your Staff ID (username) and we'll send a reset link to your registered email.
          </p>
          <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
            <LockKeyhole className="h-3 w-3" />
            Staff Portal
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700 font-semibold leading-relaxed">{error}</p>
          </div>
        )}

        {/* Success State */}
        {success ? (
          <div className="text-center animate-in fade-in zoom-in duration-300">
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Check your email</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-8">
              If an account exists for <strong>{username}</strong>, a password reset link has been
              sent to the registered email address. The link expires in 1 hour.
            </p>
            <button
              onClick={() => navigate("/login")}
              className="w-full py-3.5 bg-[#0a1e56] text-white rounded-xl font-bold hover:bg-[#06153c] transition-colors"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username field */}
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                Username / Staff ID
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-4 focus-within:ring-sky-500/10 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200">
                <User className="h-5 w-5 text-slate-400 flex-shrink-0" />
                <input
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="e.g. HMS-DOC-001 or HMS-LAB-001"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                  autoFocus
                  autoComplete="username"
                />
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-1.5 pl-1">
                Enter the same username you use to log in.
              </p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl hover:shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? "Sending Reset Link..." : "Send Reset Link"}
            </button>

            {/* Back to Login */}
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-[#0a1e56] font-semibold transition-colors mt-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
