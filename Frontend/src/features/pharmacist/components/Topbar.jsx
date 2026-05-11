import React, { useState, useRef, useEffect } from "react";
import { Bell, LogOut, Search, Settings, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../auth/services/authService";

export default function Topbar() {
  const navigate = useNavigate();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="fixed top-0 right-0 left-0 h-20 bg-[#FFFFFF] shadow-sm z-30 flex items-center justify-between px-8">
      
      {/* LEFT: Logo/Text Branding */}
      <div className="flex items-center gap-2">
        <div className="bg-[#0F2E6B] p-1.5 rounded-lg">
          <span className="text-white font-bold text-xl">+</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight uppercase">
          <span className="mr-[2px] text-[#D3730D]">MEDI</span>
          <span className="text-[#0F2E6B]">HELP</span>
        </h1>
      </div>

      {/* MIDDLE: Search Field */}
      <div className="flex-1 max-w-md mx-12">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F2E6B] transition-colors" size={18} />
          <input 
            type="text" 
            placeholder="Search anything here..."
            className="w-full bg-slate-50 border border-slate-100 rounded-full py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/10 focus:border-[#0F2E6B] transition-all"
          />
        </div>
      </div>

      {/* RIGHT: Action Icons & Profile */}
      <div className="flex items-center gap-2">
        {/* Notification Bell */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors relative"
          >
            <Bell size={20} />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 border-2 border-white" />
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-3 w-80 rounded-2xl bg-white shadow-2xl border border-slate-100 py-2">
               <p className="px-4 py-2 text-xs font-bold text-slate-400 uppercase">Notifications</p>
               <div className="px-4 py-4 text-sm text-slate-500 text-center">No new alerts</div>
            </div>
          )}
        </div>

        {/* Settings Icon */}
        <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
          <Settings size={20} />
        </button>

        {/* Profile Icon */}
        <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-full transition-colors">
          <User size={20} />
        </button>

        {/* Vertical Divider */}
        <div className="h-6 w-px bg-slate-200 mx-2" />

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 text-slate-600 hover:text-red-600 font-semibold transition-all group"
        >
          <LogOut size={18} className="group-hover:translate-x-0.5 transition-transform" />
          <span className="text-[14px]">Logout</span>
        </button>
      </div>
    </header>
  );
}