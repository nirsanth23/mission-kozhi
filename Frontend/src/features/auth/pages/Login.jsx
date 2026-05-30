// src/pages/Login.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  ChevronUp, 
  ArrowRight, 
  ShieldCheck, 
  Users, 
  BarChart3, 
  Sparkles,
  HeartPulse,
  Pill,
  FlaskConical,
  Calendar,
  LockKeyhole,
  Clock,
  UserCheck,
  AlertCircle,
  AlertTriangle
} from "lucide-react";
import bgImage from "../../../assets/login-bg.png";
import docImage from "../../../assets/doc.jpg";
import logoImage from "../../../assets/healing_nest_logo.png";
import { login, ROLE_HOME } from "../services/authService";


export default function Login() {
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Custom Dropdown State
  const [selectedRole, setSelectedRole] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);



  // Slideshow State
  const [activeSlide, setActiveSlide] = useState(0);

  const roles = [
    { id: "DOCTOR", name: "Doctor", icon: UserCheck },
    { id: "NURSE", name: "Nurse", icon: HeartPulse },
    { id: "PHARMACIST", name: "Pharmacist", icon: Pill },
    { id: "LAB_TECHNICIAN", name: "Lab Technician", icon: FlaskConical },
    { id: "ADMIN", name: "Administrator", icon: ShieldCheck },
    { id: "RECEPTIONIST", name: "Receptionist", icon: Clock },
  ];

  // Auto-scroll slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setIsDropdownOpen(false);
    setGeneralError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUsernameError("");
    setPasswordError("");
    setGeneralError("");
    setWarningMessage("");

    let hasError = false;

    if (!username.trim()) {
      setUsernameError("Email or Username is required");
      hasError = true;
    }
    
    if (!password) {
      setPasswordError("Password is required");
      hasError = true;
    }

    if (hasError) {
      return;
    }

    setLoading(true);
    const result = await login(username, password, remember);
    setLoading(false);

    if (!result.ok) {
      setGeneralError(result.message);
      return;
    }

    const destination = ROLE_HOME[result.session.role];
    if (!destination) {
      setGeneralError("Unknown role. Contact administrator.");
      return;
    }

    navigate(destination, { replace: true });
  };

  // Slides configuration
  const slides = [
    {
      id: 0,
      image: bgImage,
      badge: "Smarter Software",
      title: (
        <>
          Smarter <span className="text-sky-400 font-bold">Care</span>,
          <br />
          Stronger <span className="text-white font-bold">Tomorrow</span>
        </>
      ),
      description: "A secure and intelligent hospital management system to simplify operations and improve patient care.",
      layout: "cards",
      cards: [
        { icon: ShieldCheck, title: "Secure", desc: "Your data is safe and protected", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
        { icon: Users, title: "Reliable", desc: "Built for hospitals, trusted by experts", color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20" },
        { icon: BarChart3, title: "Efficient", desc: "Streamline workflows and save time", color: "text-sky-400 bg-sky-500/10 border-sky-500/20" }
      ]
    },
    {
      id: 1,
      image: docImage,
      badge: "Digital Healthcare",
      title: (
        <>
          Smarter Hospital
          <br />
          <span className="text-white font-bold">Operations.</span>
          <br />
          Better <span className="text-sky-400 font-bold">Efficiency</span>
        </>
      ),
      description: "Streamline your daily tasks, manage with confidence, and focus on what matters most.",
      layout: "grid",
      items: [
        { icon: ShieldCheck, label: "Patient Management" },
        { icon: Users, label: "Appointment Scheduling" },
        { icon: BarChart3, label: "Billing & Invoicing" },
        { icon: Sparkles, label: "System Management" }
      ]
    },
    {
      id: 2,
      image: bgImage,
      badge: "High-End Technology",
      title: (
        <>
          Advanced <span className="text-sky-400 font-bold">Diagnostics</span>,
          <br />
          Accurate <span className="text-white font-bold">Results</span>
        </>
      ),
      description: "Integrate laboratory workflows, track inventory auto-deductions, and generate instant patient reports.",
      layout: "cards",
      cards: [
        { icon: FlaskConical, title: "Lab Tech", desc: "Seamless diagnostic management", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
        { icon: Pill, title: "Inventory", desc: "Automated stock tracking", color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
        { icon: Sparkles, title: "Reports", desc: "Instant PDF generation", color: "text-pink-400 bg-pink-500/10 border-pink-500/20" }
      ]
    }
  ];

  return (
    <div className="flex min-h-screen w-full font-sans bg-slate-900 overflow-x-hidden">
      {/* CSS custom animations */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(24px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .text-glow {
          text-shadow: 0 0 20px rgba(56, 189, 248, 0.2);
        }
      `}</style>

      {/* Left Column: Interactive Slideshow */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 text-white overflow-hidden bg-slate-950">
        
        {/* Background Images Crossfade */}
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out"
            style={{
              backgroundImage: `url(${slide.image})`,
              opacity: activeSlide === index ? 0.32 : 0,
              transform: activeSlide === index ? "scale(1)" : "scale(1.05)",
              transition: "opacity 1000ms ease-in-out, transform 8000ms linear"
            }}
          />
        ))}

        {/* Deep Overlay Gradients */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0c2461]/85 via-[#06153c]/92 to-[#02071a]/98 z-[1]" />
        
        {/* Subtle Decorative Pattern */}
        <div className="absolute top-10 right-10 opacity-10 z-[2] select-none pointer-events-none">
          <div className="grid grid-cols-6 gap-2">
            {[...Array(36)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 bg-white rounded-full" />
            ))}
          </div>
        </div>

        {/* Header - Brand Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <img 
            src={logoImage} 
            alt="HealingNestCare Logo" 
            className="h-10 object-contain transition-transform duration-300 hover:scale-105"
            style={{ filter: "brightness(0) invert(1)" }} 
          />
        </div>

        {/* Slide Content Area */}
        <div key={activeSlide} className="relative z-10 my-auto max-w-xl animate-fade-in-up">
          
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-xs font-semibold text-sky-400 tracking-wide uppercase mb-5">
            <Sparkles className="h-3 w-3" />
            {slides[activeSlide].badge}
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.15] text-glow">
            {slides[activeSlide].title}
          </h1>

          {/* Accent Line */}
          <div className="w-12 h-1 bg-sky-400 rounded-full mt-5 mb-6 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />

          <p className="text-slate-300 text-base md:text-lg leading-relaxed mb-10 font-normal">
            {slides[activeSlide].description}
          </p>

          {/* Dynamic Component layout based on slide */}
          {slides[activeSlide].layout === "cards" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {slides[activeSlide].cards.map((card, idx) => {
                const CardIcon = card.icon;
                return (
                  <div 
                    key={idx} 
                    className="p-5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-300 hover:-translate-y-1 shadow-lg"
                  >
                    <div className={`p-2.5 rounded-xl border w-fit mb-4 ${card.color}`}>
                      <CardIcon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-white text-base mb-1">{card.title}</h3>
                    <p className="text-xs text-slate-400 leading-normal">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {slides[activeSlide].items.map((item, idx) => {
                const ItemIcon = item.icon;
                return (
                  <div 
                    key={idx} 
                    className="flex flex-col items-center text-center p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md hover:bg-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer"
                  >
                    <div className="p-3 rounded-full bg-[#0a1e56]/40 border border-white/10 text-sky-400 mb-3 shadow-inner">
                      <ItemIcon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-200 leading-snug">{item.label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Area with Pagination & Copyright */}
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 mt-6">
          
          {/* Active Users Group (Slide 1 only, for exact layout match) */}
          <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 hover:bg-white/10 transition-colors">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-medium text-slate-300">Trusted Nationally</span>
            <div className="flex -space-x-2">
              <img className="inline-block h-6 w-6 rounded-full ring-2 ring-slate-900 object-cover" src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=100" alt="avatar" />
              <img className="inline-block h-6 w-6 rounded-full ring-2 ring-slate-900 object-cover" src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=100" alt="avatar" />
              <img className="inline-block h-6 w-6 rounded-full ring-2 ring-slate-900 object-cover" src="https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=100" alt="avatar" />
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-[9px] font-bold text-white ring-2 ring-slate-900">+10K</div>
            </div>
            <span className="text-[10px] font-bold text-slate-400 tracking-wider">ACTIVE</span>
          </div>

          {/* Slide Indicator Dots */}
          <div className="flex items-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                onClick={() => setActiveSlide(index)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  activeSlide === index ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/60"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <p className="text-[11px] text-slate-400/80 font-medium tracking-wide">
            &copy; 2026 Healing NestCare. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Column: Premium Glass-Card Form Container */}
      <div className="w-full lg:w-1/2 min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] relative">
        
        {/* Soft Background Blurs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Card Component */}
        <div className="w-full max-w-[540px] bg-white rounded-[32px] p-8 md:p-12 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 backdrop-blur-sm relative z-10 animate-fade-in-up">
          
          <div className="text-center mb-8">
            <h2 className="text-[#0a1e56] font-extrabold text-3xl tracking-tight leading-normal">
              Welcome Back!
            </h2>
            <p className="text-slate-500 text-sm mt-1.5 font-medium">
              Login to access your account
            </p>
            <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
              <LockKeyhole className="h-3 w-3 text-slate-400" />
              Your information is encrypted and secure
            </div>
          </div>

          {/* Banners */}
          {(generalError || warningMessage) && (
            <div className="space-y-3 mb-6">
              {generalError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50/50 border border-red-200 px-4 py-3 text-sm text-red-600 font-semibold animate-fade-in-up">
                  <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
                  <span>{generalError}</span>
                </div>
              )}
              {warningMessage && (
                <div className="flex items-center gap-2 rounded-xl bg-orange-50/50 border border-orange-200 px-4 py-3 text-sm text-orange-600 font-semibold animate-fade-in-up">
                  <AlertTriangle className="h-4.5 w-4.5 flex-shrink-0" />
                  <span>{warningMessage}</span>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Custom Dropdown Role Selector */}
            <div className="relative" ref={dropdownRef}>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                Select Role
              </label>
              
              {/* Trigger Button */}
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 bg-slate-50/50 hover:bg-slate-50 border rounded-xl cursor-pointer text-left transition-all duration-200 ${
                  isDropdownOpen 
                    ? "border-sky-500 ring-4 ring-sky-500/10 bg-white" 
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  {selectedRole ? (
                    <>
                      <div className="p-1 rounded-lg bg-sky-500/10 text-sky-600">
                        {React.createElement(selectedRole.icon, { className: "h-5 w-5" })}
                      </div>
                      <span className="font-semibold text-slate-800 text-sm">
                        {selectedRole.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400 text-sm font-medium">
                      Select your role
                    </span>
                  )}
                </div>
                {isDropdownOpen ? (
                  <ChevronUp className="h-5 w-5 text-[#0a1e56] transition-transform duration-200" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-[#0a1e56] transition-transform duration-200" />
                )}
              </button>

              {/* Options list */}
              {isDropdownOpen && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-[0_15px_40px_-10px_rgba(10,30,86,0.18)] z-30 py-2 max-h-60 overflow-y-auto animate-fade-in-up">
                  {roles.map((role) => {
                    const RoleIcon = role.icon;
                    const isSelected = selectedRole?.id === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleRoleSelect(role)}
                        className={`w-full flex items-center justify-between px-4 py-3.5 text-left text-sm font-semibold transition-all cursor-pointer ${
                          isSelected 
                            ? "bg-sky-50/70 text-sky-600" 
                            : "text-slate-700 hover:bg-slate-50 hover:text-sky-500"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-lg ${
                            isSelected ? "bg-sky-500/10 text-sky-600" : "bg-slate-100 text-slate-500"
                          }`}>
                            <RoleIcon className="h-4.5 w-4.5" />
                          </div>
                          <span>{role.name}</span>
                        </div>
                        {isSelected && (
                          <div className="w-1.5 h-1.5 bg-sky-500 rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Email/Username field */}
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                Email / Username
              </label>
              <div className={`flex items-center gap-3 rounded-xl border ${usernameError ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10'} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
                <User className="h-5 w-5 text-slate-400 flex-shrink-0" />
                <input
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="Enter your email or username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setUsernameError("");
                    setGeneralError("");
                  }}
                  autoComplete="username"
                />
              </div>
              {usernameError && (
                <p className="text-red-500 text-sm font-semibold mt-1.5">{usernameError}</p>
              )}
            </div>

            {/* Password field */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase block">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => alert("Please contact your IT administrator to reset your password.")}
                  className="text-xs font-semibold text-[#0a1e56] hover:text-sky-600 hover:underline transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className={`flex items-center gap-3 rounded-xl border ${passwordError ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10'} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
                <Lock className="h-5 w-5 text-slate-400 flex-shrink-0" />
                <input
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="Enter your password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError("");
                    setGeneralError("");
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
              {passwordError && (
                <p className="text-red-500 text-sm font-semibold mt-1.5">{passwordError}</p>
              )}
            </div>

            {/* Remember me */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2.5 text-sm text-slate-600 font-medium cursor-pointer group">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500/20 focus:ring-4 transition-all cursor-pointer"
                />
                <span className="group-hover:text-slate-800 transition-colors">Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => navigate("/patient/login")}
                className="text-xs font-semibold text-slate-400 hover:text-sky-600 hover:underline transition-colors cursor-pointer"
              >
                Patient Portal Login
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl hover:shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>

          {/* Footer Security Badging */}
          <div className="mt-8 flex justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
              <LockKeyhole className="h-3 w-3 text-slate-400" />
              Your information is encrypted and secure
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}