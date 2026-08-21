import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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
  UserPlus,
  Quote,
  Star,
  AlertCircle,
  AlertTriangle,
  Link2
} from "lucide-react";
import bgImage from "../../../assets/login-bg.png";
import docImage from "../../../assets/doc.jpg";
import logoImage from "../../../assets/healing_nest_logo.png";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";


export default function PatientLogin() {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const location = useLocation();

  const [emailOrId, setEmailOrId] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Check for timeout messages from useInactivityTimer
  useEffect(() => {
    if (location.state?.message) {
      setGeneralError(location.state.message);
      // Clean up state so it doesn't show on reload
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);


  // Slideshow State
  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-scroll slideshow
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailError("");
    setPasswordError("");
    setGeneralError("");
    setWarningMessage("");

    let hasError = false;
    if (!emailOrId.trim()) { setEmailError("Email is required"); hasError = true; }
    if (!password) { setPasswordError("Password is required"); hasError = true; }
    if (hasError) return;

    setLoading(true);
    try {
      const res = await fetch("/api/patient-portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailOrId.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        // Store session in hms_session format (same as rest of app)
        const session = {
          token: data.token,
          role: data.role,           // "PATIENT"
          fullName: data.fullName,
          username: data.email,
          email: data.email,
          patientId: data.patientId,
          profilePic: data.profilePic,
        };
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem("hms_session", JSON.stringify(session));
        navigate("/patient/dashboard", { replace: true });
      } else if (res.status === 401) {
        setGeneralError(data.message || "Invalid email or password");
        if (data.message && data.message.toLowerCase().includes("verify")) {
          setWarningMessage("Please check your inbox and verify your email before logging in.");
        }
      } else {
        setGeneralError("Login failed. Please try again.");
      }
    } catch {
      setGeneralError("A network error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 3 Custom Screen Slides matching the user's screenshots exactly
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
      ],
      trustedText: "Trusted by hospitals and healthcare professionals across the country.",
      trustedLabel: "ACTIVE USERS",
      avatars: [
        "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=100",
        "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=100",
        "https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&q=80&w=100"
      ]
    },
    {
      id: 1,
      image: docImage, // Tinted overlay makes this patient care background look gorgeous
      title: (
        <>
          Smarter <span className="text-sky-400 font-bold">Tech</span>,
          <br />
          Better <span className="text-white font-bold">Experience.</span>
        </>
      ),
      layout: "testimonial",
      testimonial: {
        text: "Healing Nest Care makes managing health simple and seamless. Everything I need is right at my fingertips.",
        author: "Sarah Jenkins",
        role: "Registered Member",
        badge: "Member since 2022",
        rating: "5.0",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=120"
      },
      trustedText: "Trusted by 10K+ active patients and families",
      trustedLabel: "PATIENTS",
      avatars: [
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100",
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100",
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100"
      ]
    },
    {
      id: 2,
      image: bgImage,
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
              opacity: activeSlide === index ? (slide.layout === "testimonial" ? 0.22 : 0.32) : 0,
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
        <div key={activeSlide} className="relative z-10 my-auto max-w-xl animate-fade-in-up w-full">
          {slides[activeSlide].badge && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-xs font-semibold text-sky-400 tracking-wide uppercase mb-5">
              <Sparkles className="h-3 w-3" />
              {slides[activeSlide].badge}
            </div>
          )}

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.2] text-glow">
            {slides[activeSlide].title}
          </h1>

          {/* Accent Line (Only on slide 1 & 3) */}
          {slides[activeSlide].layout !== "testimonial" && (
            <div className="w-12 h-1 bg-sky-400 rounded-full mt-5 mb-6 shadow-[0_0_10px_rgba(56,189,248,0.5)]" />
          )}

          {slides[activeSlide].description && (
            <p className="text-slate-300 text-base md:text-lg leading-relaxed mb-8 font-normal">
              {slides[activeSlide].description}
            </p>
          )}

          {/* Testimonial speech bubble for Slide 2 */}
          {slides[activeSlide].layout === "testimonial" && (
            <div className="mt-8 mb-8 relative">
              <div className="bg-white rounded-[32px] p-8 text-slate-800 shadow-2xl relative border border-white/95">
                {/* Speech Bubble Arrow */}
                <div className="absolute left-10 -bottom-3 w-6 h-6 bg-white rotate-45 border-r border-b border-white/95" />
                
                {/* Blue Quote Icon */}
                <div className="text-blue-600 mb-4">
                  <Quote className="h-10 w-10 fill-blue-600/10" />
                </div>
                
                <p className="text-[#0a1e56] text-lg md:text-xl font-bold leading-relaxed mb-6">
                  {slides[activeSlide].testimonial.text}
                </p>

                <div className="border-t border-slate-100 my-4" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img 
                      src={slides[activeSlide].testimonial.avatar} 
                      alt="Sarah Jenkins" 
                      className="w-12 h-12 rounded-full object-cover border-2 border-blue-500/20"
                    />
                    <div>
                      <h4 className="font-extrabold text-[#0a1e56] text-base">
                        {slides[activeSlide].testimonial.author}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-semibold text-slate-400">
                          {slides[activeSlide].testimonial.role}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-bold text-blue-600 bg-blue-50 rounded-full">
                          {slides[activeSlide].testimonial.badge}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-black text-[#0a1e56]">
                        {slides[activeSlide].testimonial.rating}
                      </span>
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 tracking-wider">
                      Verified Review
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Cards for Slide 1 */}
          {slides[activeSlide].layout === "cards" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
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
          )}

          {/* Grid layout for Slide 3 */}
          {slides[activeSlide].layout === "grid" && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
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
          
          {/* Active Users Group (Slides 1 and 2 show custom trusted badges) */}
          {slides[activeSlide].trustedText ? (
            <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 hover:bg-white/10 transition-colors">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-medium text-slate-300">
                {slides[activeSlide].trustedText}
              </span>
              <div className="flex -space-x-2">
                {slides[activeSlide].avatars.map((url, i) => (
                  <img key={i} className="inline-block h-6 w-6 rounded-full ring-2 ring-slate-900 object-cover" src={url} alt="avatar" />
                ))}
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 text-[9px] font-bold text-white ring-2 ring-slate-900">+10K</div>
              </div>
              <span className="text-[10px] font-bold text-slate-400 tracking-wider">
                {slides[activeSlide].trustedLabel}
              </span>
            </div>
          ) : (
            <div className="h-10" /> /* Spacer if slide doesn't have it */
          )}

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

      {/* Right Column: Premium Patient Login Form Container */}
      <div className="w-full lg:w-1/2 min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] relative">
        
        {/* Soft Background Blurs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Card Component */}
        <div className="w-full max-w-[500px] bg-white rounded-[32px] p-8 md:p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 backdrop-blur-sm relative z-10 animate-fade-in-up">
          
          <div className="text-center mb-8">
            <h2 className="text-[#0a1e56] font-extrabold text-3xl tracking-tight leading-normal">
              Patient Login
            </h2>
            <p className="text-slate-500 text-sm mt-1.5 font-medium">
              Welcome back! Please login to access your secure portal.
            </p>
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
            {/* Email/Patient ID field */}
            <div>
              <label className="text-slate-600 font-semibold text-xs tracking-wider uppercase mb-1.5 block">
                Email or Patient ID
              </label>
              <div className={`flex items-center gap-3 rounded-xl border ${emailError ? 'border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus-within:border-sky-500 focus-within:ring-sky-500/10'} focus-within:ring-4 px-4 py-3.5 bg-slate-50/50 focus-within:bg-white transition-all duration-200`}>
                <User className="h-5 w-5 text-slate-400 flex-shrink-0" />
                <input
                  className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 font-medium"
                  placeholder="e.g. Johnathan Doe or JOH12345"
                  value={emailOrId}
                  onChange={(e) => {
                    setEmailOrId(e.target.value);
                    setEmailError("");
                    setGeneralError("");
                    setWarningMessage("");
                  }}
                  autoComplete="username"
                />
              </div>
              {emailError && (
                <p className="text-red-500 text-sm font-semibold mt-1.5">{emailError}</p>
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
                  onClick={() => navigate("/patient/forgot-password")}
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
                    setWarningMessage("");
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

            {/* Remember me & Staff login link */}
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
                onClick={() => navigate("/login")}
                className="text-xs font-semibold text-slate-400 hover:text-sky-600 hover:underline transition-colors"
              >
                Staff Portal Login
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0a1e56] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#06153c] hover:shadow-xl hover:shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:pointer-events-none cursor-pointer text-base"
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

          {/* OR Divider */}
          <div className="relative my-8 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <span className="relative px-4 text-xs font-bold text-slate-400 bg-white">OR</span>
          </div>

          <div className="text-center space-y-3">
            <p className="text-xs font-semibold text-slate-400">
              New to Clinical Curator Health Systems?
            </p>
            <button
              type="button"
              onClick={() => navigate("/patient/register")}
              className="w-full py-3.5 border-2 border-[#0a1e56] text-[#0a1e56] bg-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all duration-200 cursor-pointer"
            >
              <UserPlus className="h-5 w-5" />
              <span>Register as a New Patient</span>
            </button>

            {/* Method 3 path — for patients already in the hospital system without a portal account */}
            <button
              type="button"
              onClick={() => navigate("/patient/link-account")}
              className="w-full py-3 border border-slate-200 text-slate-500 bg-white rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 hover:text-slate-700 hover:border-slate-300 transition-all duration-200 cursor-pointer"
            >
              <Link2 className="h-4 w-4" />
              <span>Already a hospital patient? Link your account</span>
            </button>
          </div>

          {/* Footer Security Badging */}
          <div className="mt-8 flex justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-[11px] font-semibold text-slate-400 border border-slate-100">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Your information is encrypted and secure</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
