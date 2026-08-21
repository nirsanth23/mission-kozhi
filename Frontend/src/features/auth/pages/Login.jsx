// src/pages/Login.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  Users, 
  BarChart3, 
  Sparkles,
  Pill,
  FlaskConical,
  Calendar,
  LockKeyhole,
  AlertCircle,
  AlertTriangle
} from "lucide-react";
import bgImage from "../../../assets/login-bg.png";
import docImage from "../../../assets/doc.jpg";
import logoImage from "../../../assets/healing_nest_logo.png";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import { login, verifyMfa, ROLE_HOME } from "../services/authService";


export default function Login() {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const MAX_ATTEMPTS = 5;
  const WARN_AFTER = 3; // show warning when 2 attempts remain

  // MFA state
  const [showMfa, setShowMfa] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [rememberDevice, setRememberDevice] = useState(false);
  const [mfaError, setMfaError] = useState("");
  const [mfaLoading, setMfaLoading] = useState(false);
  const [timer, setTimer] = useState(600);
  const mfaInputRef = useRef(null);

  // Caps Lock state
  const [capsLockOn, setCapsLockOn] = useState(false);

  // Slideshow State
  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-scroll slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Auto-focus MFA input when it appears
  useEffect(() => {
    if (showMfa && mfaInputRef.current) {
      mfaInputRef.current.focus();
    }
  }, [showMfa]);

  // MFA Countdown Timer
  useEffect(() => {
    let interval = null;
    if (showMfa && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setMfaError("Verification code expired. Please request a new one.");
    }
    return () => clearInterval(interval);
  }, [showMfa, timer]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleMfaSubmit = async (e) => {
    e.preventDefault();
    setMfaError("");
    
    if (mfaCode.length !== 6) {
      setMfaError("Please enter a 6-digit code");
      return;
    }

    setMfaLoading(true);
    // Auto-detect a nice device label from UserAgent
    const browser = navigator.userAgent.includes("Chrome") ? "Chrome" : navigator.userAgent.includes("Safari") ? "Safari" : navigator.userAgent.includes("Firefox") ? "Firefox" : "Browser";
    const os = navigator.userAgent.includes("Mac") ? "macOS" : navigator.userAgent.includes("Win") ? "Windows" : navigator.userAgent.includes("Linux") ? "Linux" : "OS";
    const deviceLabel = `${browser} on ${os}`;

    const result = await verifyMfa(username, mfaCode, rememberDevice, deviceLabel);
    setMfaLoading(false);

    if (!result.ok) {
      setMfaError(result.message || "Invalid verification code");
      return;
    }

    if (result.requiresPasswordChange) {
      navigate('/first-login-setup', {
        state: {
          tempToken: result.tempToken,
          username: result.username,
          rememberDevice: rememberDevice,
          deviceLabel: deviceLabel
        },
        replace: true
      });
      return;
    }

    const roleKey = result.session.role ? result.session.role.trim().toUpperCase() : "";
    const destination = ROLE_HOME[roleKey];
    if (!destination) {
      setMfaError(`Unknown role: ${result.session.role}. Contact administrator.`);
      return;
    }

    navigate(destination, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUsernameError("");
    setPasswordError("");
    setGeneralError("");
    setWarningMessage("");

    let hasError = false;

    if (!username.trim()) {
      setUsernameError("Username is required");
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
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);

      // Show lock message if backend says account is locked
      if (result.message && result.message.toLowerCase().includes("temporarily locked")) {
        setGeneralError("🔒 Your account is temporarily locked due to too many failed attempts. Please try again in 15 minutes.");
        setWarningMessage("");
      } else {
        setGeneralError(result.message);
        // Show warning banner when 2 attempts remain
        if (newAttempts >= WARN_AFTER && newAttempts < MAX_ATTEMPTS) {
          const remaining = MAX_ATTEMPTS - newAttempts;
          setWarningMessage(`⚠️ Warning: ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before your account is locked for 15 minutes.`);
        }
      }
      return;
    }

    if (result.requiresPasswordChange) {
      navigate('/first-login-setup', {
        state: {
          tempToken: result.tempToken,
          username: result.username,
          rememberDevice: remember
        },
        replace: true
      });
      return;
    }

    if (result.mfaRequired) {
      setShowMfa(true);
      const expirySeconds = result.codeExpiryMinutes ? result.codeExpiryMinutes * 60 : 600;
      setTimer(expirySeconds);
      return;
    }

    // Successful login — reset counter
    setFailedAttempts(0);
    setWarningMessage("");

    const roleKey = result.session.role ? result.session.role.trim().toUpperCase() : "";
    const destination = ROLE_HOME[roleKey];
    if (!destination) {
      setGeneralError(`Unknown role: ${result.session.role}. Contact administrator.`);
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
            src={hospitalLogo} 
            alt={`${hospitalName} Logo`} 
            className="h-10 object-contain transition-transform duration-300 hover:scale-105"
            style={typeof hospitalLogo === 'string' && hospitalLogo.includes('healing_nest_logo') ? { filter: "brightness(0) invert(1)" } : {}} 
          />
          <span className="text-xl font-bold tracking-tight text-white border-l border-white/20 pl-3 hidden sm:inline-block">
            {hospitalName}
          </span>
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
            &copy; 2026 Healing Nest Care. All rights reserved.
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
          
          {!showMfa ? (
            <>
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
                {/* Username field */}
                <div>
                  <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                    Username
                  </label>
                  <div className={`flex items-center gap-3 rounded-xl border ${usernameError ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10'} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
                    <User className="h-5 w-5 text-slate-400 flex-shrink-0" />
                    <input
                      className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                      placeholder="Enter your username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value.toUpperCase());
                        setUsernameError("");
                        setGeneralError("");
                        setWarningMessage("");
                      }}
                      onFocus={() => {
                        if (!username) {
                          setUsername("HMS-");
                        }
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
                      onClick={() => navigate("/forgot-password")}
                      className="text-xs font-semibold text-[#0a1e56] hover:text-sky-600 transition-colors cursor-pointer"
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
                        setWarningMessage("");
                      }}
                      onKeyUp={(e) => setCapsLockOn(e.getModifierState('CapsLock'))}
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
                  {capsLockOn && !passwordError && (
                    <div className="flex items-center gap-1.5 mt-1.5 text-amber-600">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <p className="text-xs font-semibold">Caps Lock is on</p>
                    </div>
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
                  className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex flex-col items-center justify-center gap-1 hover:bg-[#06153c] hover:shadow-xl hover:shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                >
                  {loading ? (
                    <span>Signing in...</span>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <span>Login</span>
                      <ArrowRight className="h-5 w-5" />
                    </div>
                  )}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="text-center mb-8">
                <h2 className="text-[#0a1e56] font-extrabold text-3xl tracking-tight leading-normal">
                  MFA Verification
                </h2>
                <p className="text-slate-500 text-sm mt-1.5 font-medium">
                  Enter the 6-digit verification code sent to your email
                </p>
                <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-[#f0f3ff] text-[11px] font-semibold text-[#0a1e56] border border-[#dce3fa]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0a1e56]" />
                  Two-step authentication required
                </div>
              </div>

              {mfaError && (
                <div className="mb-6 flex items-center gap-2 rounded-xl bg-red-50/50 border border-red-200 px-4 py-3 text-sm text-red-600 font-semibold animate-fade-in-up">
                  <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
                  <span>{mfaError}</span>
                </div>
              )}

              <form onSubmit={handleMfaSubmit} className="space-y-5">
                <div>
                  <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                    Verification Code
                  </label>
                  <div className={`flex items-center gap-3 rounded-xl border ${mfaError ? 'border-red-400 focus-within:border-red-500' : 'border-slate-200 hover:border-slate-300 focus-within:border-sky-500'} px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
                    <Lock className="h-5 w-5 text-slate-400 flex-shrink-0" />
                    <input
                      className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400 font-bold text-center text-lg tracking-[0.25em]"
                      placeholder="000000"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => {
                        setMfaCode(e.target.value.replace(/\D/g, ''));
                        setMfaError("");
                      }}
                      autoComplete="one-time-code"
                      required
                      ref={mfaInputRef}
                    />
                  </div>
                  {mfaError && (
                    <p className="sr-only">{mfaError}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2.5 text-slate-600 font-medium cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={rememberDevice}
                      onChange={(e) => setRememberDevice(e.target.checked)}
                      className="h-4.5 w-4.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500/20 focus:ring-4 transition-all cursor-pointer"
                    />
                    <span className="group-hover:text-slate-800 transition-colors">Remember this device</span>
                  </label>

                  <div className="text-slate-500 font-semibold">
                    Expires in: <span className="text-sky-600">{formatTime(timer)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={mfaLoading || timer === 0}
                  className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl hover:shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                >
                  {mfaLoading ? <span>Verifying...</span> : <span>Verify Code</span>}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowMfa(false);
                    setMfaCode("");
                    setMfaError("");
                    setGeneralError("");
                  }}
                  className="w-full py-3 border border-slate-200 text-slate-600 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  Back to Login
                </button>
              </form>
            </>
          )}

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
