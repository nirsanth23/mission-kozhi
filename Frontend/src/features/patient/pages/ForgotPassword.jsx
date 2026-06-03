import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import logoImage from "../../../assets/healing_nest_logo.png";
import bgImage from "../../../assets/login-bg.png";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/patient-portal/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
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
      <div className="absolute inset-0 bg-[#06153c]/90 backdrop-blur-sm" />
      
      <div className="w-full max-w-md bg-white rounded-3xl p-8 md:p-10 shadow-2xl relative z-10 border border-white/20">
        
        <div className="text-center mb-8">
          <img 
            src={logoImage} 
            alt="HealingNestCare Logo" 
            className="h-12 mx-auto mb-6"
          />
          <h2 className="text-[#0a1e56] font-extrabold text-2xl tracking-tight mb-2">
            Forgot Password?
          </h2>
          <p className="text-slate-500 text-sm font-medium">
            Enter your email and we'll send you a link to reset your password.
          </p>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700 font-semibold leading-relaxed">{error}</p>
          </div>
        )}

        {success ? (
          <div className="text-center animate-in fade-in zoom-in duration-300">
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Check your email</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-8">
              If an account exists for <span className="font-semibold text-slate-800">{email}</span>, we have sent a password reset link.
            </p>
            <Link 
              to="/patient/login"
              className="inline-flex items-center justify-center w-full py-3.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-2 block">
                Email Address
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 focus-within:border-sky-500 focus-within:ring-4 focus-within:ring-sky-500/10 px-4 py-3.5 bg-slate-50 transition-all">
                <Mail className="h-5 w-5 text-slate-400" />
                <input
                  type="email"
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0a1e56] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-lg transition-all disabled:opacity-60 disabled:pointer-events-none"
            >
              {loading ? "Sending link..." : "Send Reset Link"}
            </button>

            <div className="text-center mt-6">
              <Link 
                to="/patient/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#0a1e56] transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
