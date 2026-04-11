// src/pages/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Eye, EyeOff, Activity } from "lucide-react";
// Use an existing asset to avoid missing-file runtime errors
import bgImage from "../../../assets/login-bg.png";
import { login, ROLE_HOME } from "../services/authService";

export default function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter username and password.");
      return;
    }

    setLoading(true);
    const result = await login(username, password, remember);
    setLoading(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    const destination = ROLE_HOME[result.session.role];
    if (!destination) {
      setError("Unknown role. Contact administrator.");
      return;
    }

    navigate(destination, { replace: true });
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-[2px] scale-[1.03]"
        style={{ backgroundImage: `url(${bgImage})` }}
      />

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/30" />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4">
        {/* Header */}
        <div className="mb-5 text-center text-white">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-sky-500/100 shadow-xl">
            <Activity className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-semibold md:text-3xl">
            Hospital Management System
          </h1>
          <p className="mt-1 text-sm text-white/80">
            Secure portal access for authorized personnel
          </p>
        </div>

        {/* Card */}
        <div className="w-full max-w-xl rounded-2xl bg-slate-100/90 p-6 shadow-2xl backdrop-blur md:p-8">
          <h2 className="text-xl font-semibold text-slate-900">Sign In</h2>
          <p className="mt-1 text-sm text-slate-600">
            Enter your credentials to access your portal
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Username */}
            <div>
              <label className="text-xs font-semibold tracking-widest text-slate-600">
                USERNAME
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-black/5 bg-white/60 px-4 py-3">
                <User className="h-5 w-5 text-slate-500" />
                <input
                  className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-xs font-semibold tracking-widest text-slate-600">
                PASSWORD
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-black/5 bg-white/60 px-4 py-3">
                <Lock className="h-5 w-5 text-slate-500" />
                <input
                  className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  placeholder="Enter your password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/60"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Remember + forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-400 text-sky-600 focus:ring-sky-500"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => alert("Contact your administrator to reset your password.")}
                className="text-sm font-medium text-sky-600 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-sky-500 to-cyan-600 py-3 text-base font-semibold text-white shadow-lg shadow-sky-500/20 hover:brightness-105 active:brightness-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-5 text-center text-xs text-white/70">
          © 2026 HMS — Hospital Management System. All rights reserved.
        </p>
      </div>
    </div>
  );
}