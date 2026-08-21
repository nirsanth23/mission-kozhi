import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import logoImage from "../../../assets/healing_nest_logo.png";

// Method 1 completion — patient clicks verification link from their email
export default function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("loading"); // "loading" | "success" | "error"
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found. Please use the link from your email.");
      return;
    }
    verifyToken();
  }, [token]);

  const verifyToken = async () => {
    try {
      const res = await fetch(`/api/patient-portal/verify-email?token=${encodeURIComponent(token)}`);
      if (res.ok) {
        setStatus("success");
        setMessage("Your email has been verified! Redirecting to login...");
        setTimeout(() => navigate("/patient/login", { replace: true }), 2500);
      } else {
        const data = await res.json().catch(() => ({}));
        setStatus("error");
        setMessage(data.message || "This verification link is invalid or has expired. Please register again.");
      }
    } catch {
      setStatus("error");
      setMessage("A network error occurred. Please check your connection and try again.");
    }
  };

  return (
    <PageShell>
      <div className="text-center">
        {status === "loading" && (
          <>
            <div className="flex justify-center mb-6">
              <Loader2 className="h-16 w-16 text-sky-500 animate-spin" />
            </div>
            <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-2">Verifying your email...</h2>
            <p className="text-slate-500 text-sm">Please wait a moment.</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="flex justify-center mb-6">
              <div className="h-20 w-20 rounded-full bg-emerald-50 flex items-center justify-center">
                <CheckCircle className="h-12 w-12 text-emerald-500" />
              </div>
            </div>
            <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-2">Email Verified!</h2>
            <p className="text-slate-500 text-sm mb-6">{message}</p>
            <div className="flex justify-center">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-2 w-2 rounded-full bg-sky-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="flex justify-center mb-6">
              <div className="h-20 w-20 rounded-full bg-red-50 flex items-center justify-center">
                <XCircle className="h-12 w-12 text-red-400" />
              </div>
            </div>
            <h2 className="text-[#0a1e56] font-extrabold text-2xl mb-2">Verification Failed</h2>
            <p className="text-slate-500 text-sm mb-8">{message}</p>
            <div className="space-y-3">
              <button
                onClick={() => navigate("/patient/register")}
                className="w-full py-3.5 bg-[#0a1e56] text-white rounded-2xl font-bold hover:bg-[#06153c] transition-all cursor-pointer"
              >
                Register Again
              </button>
              <button
                onClick={() => navigate("/patient/login")}
                className="w-full py-3.5 border-2 border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-50 transition-all cursor-pointer"
              >
                Back to Login
              </button>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}

// Shared minimal page wrapper for all token-flow pages (VerifyEmail, SetPassword, etc.)
function PageShell({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf1f9] via-[#f3f7fb] to-[#e4edf8] flex items-center justify-center p-6 font-['Poppins',sans-serif]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
        @keyframes fadeInUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* Background blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-400/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-[460px] bg-white rounded-[32px] p-10 shadow-[0_25px_60px_-15px_rgba(10,30,86,0.12)] border border-white/80 relative z-10 fade-in-up">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <img src={logoImage} alt="Healing Nest Care" className="h-10 object-contain opacity-80" />
        </div>

        {children}
      </div>
    </div>
  );
}
