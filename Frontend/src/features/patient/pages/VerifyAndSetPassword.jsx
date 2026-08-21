import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff, CheckCircle, ShieldCheck } from "lucide-react";
import logoImage from "../../../assets/healing_nest_logo.png";

// Method 3 completion — patient verifies email AND sets password from the email link
export default function VerifyAndSetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const validate = () => {
    const next = {};
    if (!password) next.password = "Password is required";
    else if (password.length < 8) next.password = "Password must be at least 8 characters";
    if (!confirmPassword) next.confirmPassword = "Please confirm your password";
    else if (password !== confirmPassword) next.confirmPassword = "Passwords do not match";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;
    if (!token) { setApiError("No token found. Please use the link from your email."); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/patient-portal/verify-and-set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => navigate("/patient/login", { replace: true }), 2500);
      } else {
        setApiError(data.message || "This link is invalid or has expired. Please try linking your account again.");
      }
    } catch {
      setApiError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const strengthLevel = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };
  const strengthColor = ["bg-slate-200", "bg-red-400", "bg-orange-400", "bg-yellow-400", "bg-emerald-400"];
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"];
  const strength = strengthLevel();

  if (success) {
    return (
      <PageShell>
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="h-20 w-20 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-emerald-500" />
            </div>
          </div>
          <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-2">Account Activated!</h2>
          <p className="text-slate-500 text-sm mb-4">Your patient portal is now ready. Redirecting to login...</p>
          <div className="flex justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-2 w-2 rounded-full bg-sky-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-xs font-bold text-sky-600 mb-3">
          <CheckCircle className="h-3 w-3" /> Identity Verified
        </div>
        <h2 className="text-[#0a1e56] font-extrabold text-2xl tracking-tight">Set Your Password</h2>
        <p className="text-slate-500 text-sm mt-1.5">
          Your hospital record has been verified. Create a secure password to activate your portal account.
        </p>
      </div>

      {apiError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 font-semibold">
          <span>{apiError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Password */}
        <div>
          <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
            New Password
          </label>
          <div className={`flex items-center gap-3 rounded-xl border ${errors.password ? "border-red-400" : "border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10"} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
            <Lock className="h-5 w-5 text-slate-400 flex-shrink-0" />
            <input
              type={showPw ? "text" : "password"}
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: "" })); }}
              autoComplete="new-password"
            />
            <button type="button" onClick={() => setShowPw((p) => !p)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {password && (
            <div className="mt-2">
              <div className="flex gap-1 mb-1">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength ? strengthColor[strength] : "bg-slate-100"}`} />
                ))}
              </div>
              <p className={`text-xs font-semibold ${strength <= 1 ? "text-red-500" : strength === 2 ? "text-orange-500" : strength === 3 ? "text-yellow-600" : "text-emerald-600"}`}>
                {strengthLabel[strength]}
              </p>
            </div>
          )}
          {errors.password && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.password}</p>}
        </div>

        {/* Confirm */}
        <div>
          <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
            Confirm Password
          </label>
          <div className={`flex items-center gap-3 rounded-xl border ${errors.confirmPassword ? "border-red-400" : "border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10"} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
            <Lock className="h-5 w-5 text-slate-400 flex-shrink-0" />
            <input
              type={showConfirmPw ? "text" : "password"}
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setErrors((p) => ({ ...p, confirmPassword: "" })); }}
              autoComplete="new-password"
            />
            <button type="button" onClick={() => setShowConfirmPw((p) => !p)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.confirmPassword}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-4 bg-[#0a1e56] text-white rounded-2xl font-bold hover:bg-[#06153c] hover:shadow-xl active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer text-sm"
        >
          {loading ? "Activating Account..." : "Verify & Activate Account"}
        </button>

        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Your password is encrypted and secure</span>
          </div>
        </div>
      </form>
    </PageShell>
  );
}

function PageShell({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] flex items-center justify-center p-6 font-['Poppins',sans-serif]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        @keyframes fadeInUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="w-full max-w-[460px] bg-white rounded-[32px] p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 relative z-10 fade-in-up">
        <div className="flex justify-center mb-8">
          <img src={logoImage} alt="Healing Nest Care" className="h-10 object-contain opacity-80" />
        </div>
        {children}
      </div>
    </div>
  );
}
