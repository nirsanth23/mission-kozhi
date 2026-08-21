import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

export default function SplashScreen() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState(0); // 0: enter, 1: visible, 2: exit
  const { logo, name } = useHospitalLogo();

  // Animate progress bar from 0 to 100 over ~3.8s
  useEffect(() => {
    const duration = 3800;
    const startTime = performance.now();
    let animationFrameId;

    const animateProgress = (currentTime) => {
      const elapsed = currentTime - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      setProgress(newProgress);

      if (newProgress < 100) {
        animationFrameId = requestAnimationFrame(animateProgress);
      }
    };

    animationFrameId = requestAnimationFrame(animateProgress);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Stagger animation phases
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 200);  // logo enters
    return () => clearTimeout(t1);
  }, []);

  // Navigate after progress completes
  useEffect(() => {
    if (progress >= 100) {
      const exitTimer = setTimeout(() => {
        setPhase(2); // trigger exit animation
        setTimeout(() => navigate("/login", { replace: true }), 700);
      }, 400);
      return () => clearTimeout(exitTimer);
    }
  }, [progress, navigate]);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden transition-opacity duration-700 ${
        phase === 2 ? "opacity-0" : "opacity-100"
      }`}
      style={{ background: "linear-gradient(145deg, #020817 0%, #0a1628 35%, #0c2461 70%, #1a3a8a 100%)" }}
    >
      {/* Inline keyframes for splash-specific animations */}
      <style>{`
        @keyframes splashPulseRing {
          0% { transform: scale(0.85); opacity: 0.6; }
          50% { transform: scale(1.15); opacity: 0; }
          100% { transform: scale(0.85); opacity: 0; }
        }
        @keyframes splashFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes splashShimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes splashDotPulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
        @keyframes splashParticleFloat {
          0% { transform: translateY(0) translateX(0) scale(1); opacity: 0.4; }
          50% { opacity: 0.8; }
          100% { transform: translateY(-100vh) translateX(30px) scale(0); opacity: 0; }
        }
        @keyframes splashGlowPulse {
          0%, 100% { opacity: 0.15; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.1); }
        }
      `}</style>

      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${Math.random() * 4 + 2}px`,
              height: `${Math.random() * 4 + 2}px`,
              left: `${Math.random() * 100}%`,
              bottom: `-${Math.random() * 20}%`,
              background: `rgba(56, 189, 248, ${Math.random() * 0.4 + 0.1})`,
              animation: `splashParticleFloat ${Math.random() * 8 + 6}s linear infinite`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          />
        ))}
      </div>

      {/* Large ambient glow behind logo */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: "500px",
          height: "500px",
          background: "radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)",
          animation: "splashGlowPulse 3s ease-in-out infinite",
        }}
      />

      {/* Main content container */}
      <div className="relative z-10 flex flex-col items-center gap-8">

        {/* Pulse rings behind logo */}
        <div className="relative">
          <div
            className="absolute inset-0 rounded-full border-2 border-sky-400/20"
            style={{
              width: "180px", height: "180px",
              top: "50%", left: "50%",
              marginTop: "-90px", marginLeft: "-90px",
              animation: "splashPulseRing 2.5s ease-out infinite",
            }}
          />
          <div
            className="absolute inset-0 rounded-full border border-sky-400/10"
            style={{
              width: "240px", height: "240px",
              top: "50%", left: "50%",
              marginTop: "-120px", marginLeft: "-120px",
              animation: "splashPulseRing 2.5s ease-out infinite 0.5s",
            }}
          />

          {/* Logo container with solid white background */}
          <div
            className={`relative w-36 h-36 flex items-center justify-center rounded-3xl 
              bg-white border-4 border-white/30 
              shadow-[0_8px_32px_rgba(56,189,248,0.25),0_0_60px_rgba(56,189,248,0.1)]
              transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]
              ${phase >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-75"}`}
            style={{
              animation: phase >= 1 && phase < 2 ? "splashFloat 4s ease-in-out infinite" : "none",
            }}
          >
            <img
              src={logo}
              alt={`${name} Logo`}
              className="w-24 h-24 object-contain drop-shadow-[0_4px_12px_rgba(56,189,248,0.3)]"
            />
          </div>
        </div>

        {/* Brand Name */}
        <div
          className={`flex flex-col items-center gap-2 transition-all duration-1000 delay-300 ease-[cubic-bezier(0.16,1,0.3,1)]
            ${phase >= 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          <h1
            className="text-3xl md:text-4xl font-extrabold tracking-tight text-center"
            style={{
              background: "linear-gradient(135deg, #ffffff 0%, #38bdf8 50%, #818cf8 100%)",
              backgroundSize: "200% auto",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              animation: "splashShimmer 3s linear infinite",
            }}
          >
            {name}
          </h1>
          <p className="text-sm md:text-base text-slate-400 font-medium tracking-widest uppercase">
            Hospital Management Software
          </p>
        </div>

        {/* Progress bar section */}
        <div
          className={`w-72 md:w-80 flex flex-col items-center gap-4 transition-all duration-1000 delay-500 ease-[cubic-bezier(0.16,1,0.3,1)]
            ${phase >= 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          {/* Progress track */}
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
            <div
              className="h-full rounded-full relative"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, #0ea5e9, #38bdf8, #818cf8)",
                boxShadow: "0 0 16px rgba(56,189,248,0.5), 0 0 4px rgba(56,189,248,0.8)",
              }}
            >
              {/* Shimmer overlay on progress bar */}
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.3) 50%, transparent 100%)",
                  backgroundSize: "200% 100%",
                  animation: "splashShimmer 1.5s linear infinite",
                }}
              />
            </div>
          </div>

          {/* Loading text with animated dots */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">
              {progress < 30
                ? "Initializing"
                : progress < 60
                ? "Loading modules"
                : progress < 90
                ? "Preparing dashboard"
                : "Almost ready"}
            </span>
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-1 h-1 rounded-full bg-sky-400"
                  style={{
                    animation: "splashDotPulse 1.4s infinite ease-in-out",
                    animationDelay: `${i * 0.2}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer tagline */}
        <div
          className={`flex flex-col items-center gap-2 transition-all duration-1000 delay-700 ease-[cubic-bezier(0.16,1,0.3,1)]
            ${phase >= 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
        >
          <div className="flex items-center gap-2 mt-4">
            <div className="w-1 h-1 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
            <span className="text-[11px] font-semibold text-slate-500 tracking-wide">
              Secure • Reliable • Efficient
            </span>
            <div className="w-1 h-1 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
          </div>
          <p className="text-[10px] text-slate-600 font-medium tracking-wider">
            © 2026 Healing Nest Care. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
