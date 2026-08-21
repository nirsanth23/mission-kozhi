import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Phone, Mail, ShieldCheck, CheckCircle, ArrowLeft, Link2 } from "lucide-react";
import logoImage from "../../../assets/healing_nest_logo.png";

// Method 3 — patient who was registered by receptionist WITHOUT an email links their account later
export default function LinkAccount() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: "", phone: "", email: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => { const copy = { ...prev }; delete copy[name]; return copy; });
    setApiError("");
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = "Full name is required";
    if (!form.phone.trim()) next.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(form.phone.trim())) next.phone = "Phone number must be 10 digits";
    if (!form.email.trim()) next.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email address";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/patient-portal/link-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: form.fullName.trim(), phone: form.phone.trim(), email: form.email.trim() }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(true);
      } else if (res.status === 404) {
        setApiError("No matching patient record found. Please double-check your name and phone number, or contact the hospital reception.");
      } else if (res.status === 409) {
        setApiError(data.message || "A portal account already exists for this patient record. Please log in directly.");
      } else {
        setApiError(data.message || "Something went wrong. Please try again.");
      }
    } catch {
      setApiError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <PageShell>
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="h-20 w-20 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-emerald-500" />
            </div>
          </div>
          <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-3">Account Found!</h2>
          <p className="text-slate-500 text-sm leading-relaxed mb-6">
            We matched your details with your hospital record. A verification email has been sent to{" "}
            <span className="font-bold text-[#0a1e56]">{form.email}</span>.
            <br /><br />
            Click the link in the email to verify your identity and set your password.
          </p>
          <div className="bg-sky-50 border border-sky-100 rounded-2xl p-4 text-left">
            <p className="text-xs font-semibold text-sky-700">📧 Didn't receive the email?</p>
            <p className="text-xs text-sky-600 mt-1">Check your spam folder. The link is valid for 24 hours.</p>
          </div>
          <button
            onClick={() => navigate("/patient/login")}
            className="w-full mt-6 py-3.5 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all cursor-pointer text-sm"
          >
            Back to Login
          </button>
        </div>
      </PageShell>
    );
  }

  const inputClass = (key) =>
    `flex items-center gap-3 rounded-xl border ${
      errors[key]
        ? "border-red-400 focus-within:ring-red-500/10"
        : "border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10"
    } focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`;

  return (
    <PageShell>
      {/* Header */}
      <div className="mb-7">
        <button
          onClick={() => navigate("/patient/login")}
          className="flex items-center gap-1.5 text-slate-400 hover:text-slate-700 text-xs font-semibold mb-5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
        </button>

        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-[#0a1e56]/5 flex items-center justify-center">
            <Link2 className="h-4 w-4 text-[#0a1e56]" />
          </div>
          <h2 className="text-[#0a1e56] font-extrabold text-2xl tracking-tight">Link Your Account</h2>
        </div>
        <p className="text-slate-500 text-sm leading-relaxed">
          Already registered at the hospital? Enter your details below and we'll match you with your existing record to set up portal access.
        </p>
      </div>

      {/* Info banner */}
      <div className="mb-5 bg-sky-50 border border-sky-100 rounded-2xl p-4">
        <p className="text-xs font-semibold text-sky-700 mb-1">🏥 How this works</p>
        <p className="text-xs text-sky-600 leading-relaxed">
          We match your <strong>full name</strong> and <strong>phone number</strong> with the hospital's records. Make sure they match exactly as registered.
        </p>
      </div>

      {apiError && (
        <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600 font-semibold">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Full Name */}
        <div>
          <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
            Full Name <span className="text-red-500">*</span>
          </label>
          <div className={inputClass("fullName")}>
            <User className="h-5 w-5 text-slate-400 flex-shrink-0" />
            <input
              name="fullName"
              type="text"
              placeholder="As registered at the hospital"
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
              value={form.fullName}
              onChange={handleChange}
            />
          </div>
          {errors.fullName && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.fullName}</p>}
        </div>

        {/* Phone */}
        <div>
          <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
            Phone Number <span className="text-red-500">*</span>
          </label>
          <div className={inputClass("phone")}>
            <Phone className="h-5 w-5 text-slate-400 flex-shrink-0" />
            <input
              name="phone"
              type="tel"
              placeholder="10-digit phone number"
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
              value={form.phone}
              onChange={handleChange}
            />
          </div>
          {errors.phone && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.phone}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
            Your Email Address <span className="text-red-500">*</span>
          </label>
          <div className={inputClass("email")}>
            <Mail className="h-5 w-5 text-slate-400 flex-shrink-0" />
            <input
              name="email"
              type="email"
              placeholder="We'll send a verification link here"
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
              value={form.email}
              onChange={handleChange}
            />
          </div>
          {errors.email && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.email}</p>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-2 py-4 bg-[#0a1e56] text-white rounded-2xl font-bold hover:bg-[#06153c] hover:shadow-xl active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer text-sm"
        >
          {loading ? "Searching Records..." : "Find My Hospital Record"}
        </button>

        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Your information is encrypted and secure</span>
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
      <div className="w-full max-w-[480px] bg-white rounded-[32px] p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 relative z-10 fade-in-up">
        <div className="flex justify-center mb-8">
          <img src={logoImage} alt="Healing Nest Care" className="h-10 object-contain opacity-80" />
        </div>
        {children}
      </div>
    </div>
  );
}
