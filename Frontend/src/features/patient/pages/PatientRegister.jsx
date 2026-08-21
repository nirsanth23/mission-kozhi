import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  ArrowRight,
  ShieldCheck,
  Users,
  BarChart3,
  Sparkles,
  Quote,
  Star,
  CheckCircle,
  Mail,
  Camera,
  Eye,
  EyeOff,
} from "lucide-react";
import bgImage from "../../../assets/login-bg.png";
import docImage from "../../../assets/doc.jpg";
import logoImage from "../../../assets/healing_nest_logo.png";
import Swal from 'sweetalert2';

export default function PatientRegister() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    nic: "",
    email: "",
    countryCode: "+94",
    phone: "",
    dob: "",
    gender: "",
    address: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);   // "check your email" state
  const [apiError, setApiError] = useState("");
  const [isConflictError, setIsConflictError] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const getPasswordStrength = (pass) => {
    let score = 0;
    if (!pass) return { score: 0, label: "", color: "bg-slate-200" };
    if (pass.length >= 8) score += 1;
    if (/(?=.*[A-Z])/.test(pass)) score += 1;
    if (/(?=.*\d)/.test(pass)) score += 1;
    if (/(?=.*[!@#$%^&*])/.test(pass)) score += 1;
    
    if (score === 0) return { score: 1, label: "Very Weak", color: "bg-red-500" };
    if (score === 1) return { score: 1, label: "Weak", color: "bg-red-400" };
    if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-400" };
    if (score === 3) return { score: 3, label: "Good", color: "bg-blue-400" };
    return { score: 4, label: "Strong", color: "bg-emerald-500" };
  };
  const strength = getPasswordStrength(formData.password);

  // Slideshow State
  const [activeSlide, setActiveSlide] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setActiveSlide((prev) => (prev + 1) % 3), 6000);
    return () => clearInterval(timer);
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    setApiError("");
    setIsConflictError(false);
  };

  const validate = () => {
    const next = {};
    if (!formData.fullName.trim()) next.fullName = "Full name is required";
    if (!formData.nic.trim()) next.nic = "NIC is required";
    else if (!/^(\d{12}|\d{9}[Vv])$/.test(formData.nic.trim())) next.nic = "NIC must be 12 digits or 9 digits ending in 'V'";
    if (!formData.email.trim()) next.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) next.email = "Enter a valid email address";
    if (!formData.phone.trim()) next.phone = "Phone number is required";
    else if (!/^\d{9,10}$/.test(formData.phone.trim())) next.phone = "Must be 9 or 10 digits";
    if (!formData.dob.trim()) {
      next.dob = "Date of birth is required";
    } else {
      const selectedDate = new Date(formData.dob);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate > today) {
        next.dob = "Date of birth cannot be a future date";
      }
    }
    if (!formData.gender) next.gender = "Gender is required";
    if (!formData.address.trim()) next.address = "Address is required";
    if (!formData.password) next.password = "Password is required";
    else if (formData.password.length < 8) next.password = "Password must be at least 8 characters";
    else if (!/(?=.*[A-Z])(?=.*\d)/.test(formData.password)) next.password = "Password must contain at least 1 uppercase letter and 1 number";
    if (!formData.confirmPassword) next.confirmPassword = "Confirm password is required";
    else if (formData.password !== formData.confirmPassword) next.confirmPassword = "Passwords do not match";
    if (!formData.agreeToTerms) next.agreeToTerms = "You must agree to the terms";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setIsConflictError(false);
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/patient-portal/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          nic: formData.nic.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim().length === 9 ? "0" + formData.phone.trim() : formData.phone.trim(),
          dob: formData.dob,
          gender: formData.gender,
          address: formData.address.trim(),
          password: formData.password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 201) {
        setSubmitted(true);
      } else if (res.status === 409) {
        setApiError("A patient record with this NIC or email already exists in our system.");
        setIsConflictError(true);
      } else {
        setApiError(data.message || "Registration failed. Please check your details and try again.");
      }
    } catch {
      setApiError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputClasses = (error) =>
    `w-full rounded-xl border ${
      error
        ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
        : "border-slate-200 hover:border-slate-300 focus:border-sky-500 focus:ring-sky-500/10"
    } focus:ring-4 px-4 h-11 bg-white text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium transition-all duration-200`;

  // ── Slideshow data ──────────────────────────────────────────────────────────
  const slides = [
    {
      id: 0, image: bgImage, badge: "Smarter Software",
      title: (<>Smarter <span className="text-sky-400 font-bold">Care</span>,<br />Stronger <span className="text-white font-bold">Tomorrow</span></>),
      description: "A secure and intelligent hospital management system to simplify operations and improve patient care.",
      layout: "cards",
      cards: [
        { icon: ShieldCheck, title: "Secure", desc: "Your data is safe and protected", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
        { icon: Users, title: "Reliable", desc: "Built for hospitals, trusted by experts", color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" },
        { icon: BarChart3, title: "Efficient", desc: "Streamline workflows and save time", color: "text-sky-400 bg-sky-500/10 border-sky-500/20" },
      ],
      trustedText: "Trusted by hospitals and healthcare professionals across the country.",
      trustedLabel: "ACTIVE USERS",
      avatars: ["https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=100","https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=100","https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=100"],
    },
    {
      id: 1, image: docImage,
      title: (<>Smarter <span className="text-sky-400 font-bold">Tech</span>,<br />Better <span className="text-white font-bold">Experience.</span></>),
      layout: "testimonial",
      testimonial: { text: "Healing Nest Care makes managing health simple and seamless. Everything I need is right at my fingertips.", author: "Sarah Jenkins", role: "Registered Member", badge: "Member since 2022", rating: "5.0", avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120" },
      trustedText: "Trusted by 10K+ active patients and families", trustedLabel: "PATIENTS",
      avatars: ["https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100","https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100","https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100"],
    },
    {
      id: 2, image: bgImage,
      title: (<>Smarter Hospital<br /><span className="text-white font-bold">Operations.</span><br />Better <span className="text-sky-400 font-bold">Efficiency</span></>),
      description: "Streamline your daily tasks, manage with confidence, and focus on what matters most.",
      layout: "grid",
      items: [{ icon: ShieldCheck, label: "Patient Management" }, { icon: Users, label: "Appointment Scheduling" }, { icon: BarChart3, label: "Billing & Invoicing" }, { icon: Sparkles, label: "System Management" }],
    },
  ];

  // ── "Check your email" success screen ──────────────────────────────────────
  if (submitted) {
    return (
      <div className="flex min-h-screen w-full font-sans bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] items-center justify-center p-6">
        <style>{`
          @keyframes fadeInUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
          .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        `}</style>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="w-full max-w-[500px] bg-white rounded-[32px] p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 relative z-10 animate-fade-in-up text-center">
          <div className="flex justify-center mb-6">
            <div className="h-20 w-20 rounded-full bg-sky-50 flex items-center justify-center">
              <Mail className="h-10 w-10 text-sky-500" />
            </div>
          </div>
          <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-2">Check Your Email!</h2>
          <p className="text-slate-500 text-sm leading-relaxed mb-2">
            We've sent a verification link to{" "}
            <span className="font-bold text-[#0a1e56]">{formData.email}</span>.
          </p>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Click the link in the email to verify your address and activate your patient portal account. The link is valid for <strong>24 hours</strong>.
          </p>
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-left mb-8">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-700">Registration Complete</p>
                <p className="text-xs text-emerald-600 mt-0.5">Your hospital record has been created. Please verify your email to gain full portal access.</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate("/patient/login")}
            className="w-full py-3.5 bg-[#0a1e56] text-white rounded-2xl font-bold hover:bg-[#06153c] transition-all cursor-pointer text-sm"
          >
            Go to Login
          </button>
          <p className="text-xs text-slate-400 mt-4">
            Didn't receive an email? Check your spam folder or{" "}
            <button onClick={() => setSubmitted(false)} className="text-[#0a1e56] font-bold hover:underline cursor-pointer">
              try again
            </button>.
          </p>
        </div>
      </div>
    );
  }

  // ── Main registration form ──────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen w-full font-sans bg-slate-900 overflow-x-hidden">
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in-up { animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .text-glow { text-shadow: 0 0 20px rgba(56, 189, 248, 0.2); }
      `}</style>

      {/* Left Column: Interactive Slideshow */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 text-white overflow-hidden bg-slate-950">
        {slides.map((slide, index) => (
          <div key={slide.id} className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${slide.image})`, opacity: activeSlide === index ? (slide.layout === "testimonial" ? 0.22 : 0.32) : 0, transition: "opacity 1000ms ease-in-out, transform 8000ms linear" }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0c2461]/85 via-[#06153c]/92 to-[#02071a]/98 z-[1]" />
        <div className="absolute top-10 right-10 opacity-10 z-[2] select-none pointer-events-none">
          <div className="grid grid-cols-6 gap-2">
            {[...Array(36)].map((_, i) => <div key={i} className="w-1.5 h-1.5 bg-white rounded-full" />)}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <img src={logoImage} alt="HealingNestCare Logo" className="h-10 object-contain" style={{ filter: "brightness(0) invert(1)" }} />
        </div>

        <div key={activeSlide} className="relative z-10 my-auto max-w-xl animate-fade-in-up w-full">
          {slides[activeSlide].badge && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-xs font-semibold text-sky-400 tracking-wide uppercase mb-5">
              <Sparkles className="h-3 w-3" />{slides[activeSlide].badge}
            </div>
          )}
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.2] text-glow">{slides[activeSlide].title}</h1>
          {slides[activeSlide].layout !== "testimonial" && <div className="w-12 h-1 bg-sky-400 rounded-full mt-5 mb-6 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />}
          {slides[activeSlide].description && <p className="text-slate-300 text-base md:text-lg leading-relaxed mb-8 font-normal">{slides[activeSlide].description}</p>}

          {slides[activeSlide].layout === "testimonial" && (
            <div className="mt-8 mb-8 relative">
              <div className="bg-white rounded-[32px] p-8 text-slate-800 shadow-2xl relative border border-white/95">
                <div className="absolute left-10 -bottom-3 w-6 h-6 bg-white rotate-45 border-r border-b border-white/95" />
                <div className="text-blue-600 mb-4"><Quote className="h-10 w-10 fill-blue-600/10" /></div>
                <p className="text-[#0a1e56] text-lg md:text-xl font-bold leading-relaxed mb-6">{slides[activeSlide].testimonial.text}</p>
                <div className="border-t border-slate-100 my-4" />
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img src={slides[activeSlide].testimonial.avatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-blue-500/20" />
                    <div>
                      <h4 className="font-extrabold text-[#0a1e56] text-base">{slides[activeSlide].testimonial.author}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-semibold text-slate-400">{slides[activeSlide].testimonial.role}</span>
                        <span className="px-2 py-0.5 text-[10px] font-bold text-blue-600 bg-blue-50 rounded-full">{slides[activeSlide].testimonial.badge}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-black text-[#0a1e56]">{slides[activeSlide].testimonial.rating}</span>
                      <div className="flex text-amber-400">{[...Array(5)].map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />)}</div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 tracking-wider">Verified Review</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {slides[activeSlide].layout === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {slides[activeSlide].cards.map((card, idx) => {
                const CardIcon = card.icon;
                return (
                  <div key={idx} className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:-translate-y-1 shadow-lg">
                    <div className={`p-2.5 rounded-xl border w-fit mb-4 ${card.color}`}><CardIcon className="h-5 w-5" /></div>
                    <h3 className="font-semibold text-white text-base mb-1">{card.title}</h3>
                    <p className="text-xs text-slate-400 leading-normal">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          )}

          {slides[activeSlide].layout === "grid" && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              {slides[activeSlide].items.map((item, idx) => {
                const ItemIcon = item.icon;
                return (
                  <div key={idx} className="flex flex-col items-center text-center p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer">
                    <div className="p-3 rounded-full bg-[#0a1e56]/40 border border-white/10 text-sky-400 mb-3 shadow-inner"><ItemIcon className="h-5 w-5" /></div>
                    <span className="text-xs font-semibold text-slate-200 leading-snug">{item.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 mt-6">
          {slides[activeSlide].trustedText ? (
            <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-medium text-slate-300">{slides[activeSlide].trustedText}</span>
              <div className="flex -space-x-2">
                {slides[activeSlide].avatars.map((url, i) => <img key={i} className="inline-block h-6 w-6 rounded-full ring-2 ring-slate-900 object-cover" src={url} alt="" />)}
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-[9px] font-bold text-white ring-2 ring-slate-900">+10K</div>
              </div>
              <span className="text-[10px] font-bold text-slate-400 tracking-wider">{slides[activeSlide].trustedLabel}</span>
            </div>
          ) : <div className="h-10" />}
          <div className="flex items-center gap-2">
            {slides.map((slide, index) => (
              <button key={slide.id} onClick={() => setActiveSlide(index)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${activeSlide === index ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/60"}`}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-400/80 font-medium tracking-wide">&copy; 2026 Healing Nest Care. All rights reserved.</p>
        </div>
      </div>

      {/* Right Column: Registration Form */}
      <div className="w-full lg:w-1/2 min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] relative">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="w-full max-w-[620px] bg-white rounded-[32px] p-8 md:p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 backdrop-blur-sm relative z-10 animate-fade-in-up">
          <div className="mb-7">
            <h2 className="text-[#0a1e56] font-extrabold text-3xl tracking-tight leading-normal">Create Account</h2>
            <p className="text-slate-500 text-sm mt-1.5 font-medium">Please provide your details to begin your clinical journey.</p>
          </div>

          {apiError && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm">
              <div className="font-semibold text-red-600">{apiError}</div>
              {isConflictError && (
                <div className="mt-3 bg-white/60 p-3.5 rounded-xl border border-red-100 flex flex-col gap-2">
                  <span className="text-red-700 font-medium text-xs uppercase tracking-wider">Already registered at the hospital?</span>
                  <Link 
                    to="/patient/link-account" 
                    className="inline-flex items-center justify-center py-2.5 px-4 bg-white text-[#0a1e56] border-2 border-[#0a1e56] rounded-lg font-bold hover:bg-slate-50 transition-all shadow-sm active:scale-[0.98]"
                  >
                    Link Your Existing Record →
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Full Name <span className="text-red-500">*</span></label>
              <input type="text" name="fullName" placeholder="Enter your full name" className={inputClasses(errors.fullName)} value={formData.fullName} onChange={handleInputChange} />
              {errors.fullName && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.fullName}</p>}
            </div>

            {/* NIC */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase block">NIC Number <span className="text-red-500">*</span></label>
                <label className="text-[#0a1e56] font-bold text-xs cursor-pointer hover:underline flex items-center gap-1 transition-all">
                  <Camera className="w-3.5 h-3.5" /> Scan ID
                  <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      Swal.fire(`Document "${e.target.files[0].name}" uploaded for ID scanning.`);
                    }
                  }} />
                </label>
              </div>
              <input type="text" name="nic" placeholder="e.g. 199012345678 or 901234567V" className={inputClasses(errors.nic)} value={formData.nic} onChange={handleInputChange} />
              {errors.nic && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.nic}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Email Address <span className="text-red-500">*</span></label>
              <input type="email" name="email" placeholder="example@healingnest.com" className={inputClasses(errors.email)} value={formData.email} onChange={handleInputChange} />
              {errors.email && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.email}</p>}
            </div>

            {/* Gender & DOB */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Gender <span className="text-red-500">*</span></label>
                <select name="gender" className={inputClasses(errors.gender)} value={formData.gender} onChange={handleInputChange}>
                  <option value="" disabled>Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
                {errors.gender && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.gender}</p>}
              </div>
              <div>
                <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Date of Birth <span className="text-red-500">*</span></label>
                <DatePicker
                  selected={formData.dob ? new Date(formData.dob) : null}
                  onChange={(date) => {
                    if (date) {
                      const yyyy = date.getFullYear();
                      const mm = String(date.getMonth() + 1).padStart(2, '0');
                      const dd = String(date.getDate()).padStart(2, '0');
                      setFormData((prev) => ({ ...prev, dob: `${yyyy}-${mm}-${dd}` }));
                      if (errors.dob) setErrors((prev) => ({ ...prev, dob: "" }));
                    } else {
                      setFormData((prev) => ({ ...prev, dob: "" }));
                    }
                  }}
                  dateFormat="yyyy-MM-dd"
                  showYearDropdown
                  showMonthDropdown
                  dropdownMode="select"
                  maxDate={new Date()}
                  className={inputClasses(errors.dob)}
                  placeholderText="YYYY-MM-DD"
                  wrapperClassName="w-full"
                />
                {errors.dob && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.dob}</p>}
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Phone Number <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <select name="countryCode" value={formData.countryCode} onChange={handleInputChange} className="rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-sky-500/10 focus:ring-4 px-3 h-11 bg-white text-sm text-slate-800 outline-none font-medium transition-all duration-200 w-24 flex-shrink-0">
                  <option value="+94">+94 (LK)</option>
                  <option value="+1">+1 (US)</option>
                  <option value="+44">+44 (UK)</option>
                  <option value="+91">+91 (IN)</option>
                  <option value="+61">+61 (AU)</option>
                </select>
                <input type="tel" name="phone" placeholder="(77) 000-0000" maxLength="10" className={inputClasses(errors.phone)} value={formData.phone} onChange={handleInputChange} />
              </div>
              {errors.phone && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.phone}</p>}
            </div>

            {/* Address */}
            <div>
              <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Address <span className="text-red-500">*</span></label>
              <input type="text" name="address" placeholder="Your home address" className={inputClasses(errors.address)} value={formData.address} onChange={handleInputChange} />
              {errors.address && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.address}</p>}
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Password <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} name="password" placeholder="Min. 8 characters" className={inputClasses(errors.password) + " pr-10"} value={formData.password} onChange={handleInputChange} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      {[1, 2, 3, 4].map((level) => (
                        <div key={level} className={`h-full flex-1 rounded-full ${strength.score >= level ? strength.color : "bg-transparent"}`} />
                      ))}
                    </div>
                    <p className={`text-[10px] font-bold mt-1 text-right ${strength.score <= 1 ? "text-red-500" : strength.score === 2 ? "text-amber-500" : strength.score === 3 ? "text-blue-500" : "text-emerald-500"}`}>
                      {strength.label}
                    </p>
                  </div>
                )}
                {errors.password && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.password}</p>}
              </div>
              <div>
                <label className="text-slate-500 font-semibold text-[11px] tracking-wider uppercase mb-1.5 block">Confirm Password <span className="text-red-500">*</span></label>
                <div className="relative">
                  <input type={showConfirmPassword ? "text" : "password"} name="confirmPassword" placeholder="Repeat password" className={inputClasses(errors.confirmPassword) + " pr-10"} value={formData.confirmPassword} onChange={handleInputChange} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none">
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-red-500 text-sm font-semibold mt-1.5">{errors.confirmPassword}</p>}
              </div>
            </div>

            {/* Terms */}
            <div>
              <label className="flex items-start gap-3 mt-2">
                <input type="checkbox" name="agreeToTerms" checked={formData.agreeToTerms} onChange={handleInputChange} className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0a1e56] focus:ring-[#0a1e56] cursor-pointer flex-shrink-0" />
                <span className="text-xs text-slate-500 font-medium leading-relaxed">
                  I agree to the <Link to="/patient/terms" target="_blank" className="text-[#0a1e56] font-bold hover:underline">Terms of Service</Link> and <Link to="/patient/privacy" target="_blank" className="text-[#0a1e56] font-bold hover:underline">Patient Privacy Policy</Link>. I understand how my medical data will be managed.
                </span>
              </label>
              {errors.agreeToTerms && <p className="text-red-500 text-sm font-semibold mt-1.5 ml-7">{errors.agreeToTerms}</p>}
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading || !formData.agreeToTerms} className="w-full mt-2 py-4 bg-[#0a1e56] text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer text-sm">
              {loading ? <span>Processing...</span> : <><span>Create Account</span><ArrowRight className="h-4 w-4" /></>}
            </button>

            <div className="text-center mt-4 space-y-2">
              <span className="text-xs text-slate-500 font-semibold">
                Already have an account? <Link to="/patient/login" className="text-[#0a1e56] font-bold hover:underline">Login</Link>
              </span>
              <div className="block text-xs text-slate-400 font-medium">
                Already a hospital patient?{" "}
                <Link to="/patient/link-account" className="text-[#0a1e56] font-bold hover:underline">
                  Link your existing record →
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
