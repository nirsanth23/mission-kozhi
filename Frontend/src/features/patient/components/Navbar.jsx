import React from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, MessageSquare, User } from "lucide-react";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

export default function PatientNavbar({ patientName = "Anjali Perera", profilePic, searchQuery = "", onSearch }) {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50 font-['Poppins',sans-serif]">
      <div className="flex items-center justify-between">
        {/* Brand logo left */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/patient/dashboard')}>
          <img 
            src={hospitalLogo} 
            alt={`${hospitalName} Logo`} 
            className="object-contain" 
            style={{ width: "110px", height: "62px" }} 
          />
          <div className="hidden lg:flex items-center border-l border-gray-150 pl-3 h-8">
            <span className="text-[15px] font-bold text-[#0F2E6B] truncate max-w-[180px]" title={hospitalName}>{hospitalName}</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-xl mx-12">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#0F2E6B] transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Search records..."
              value={searchQuery}
              onChange={(e) => onSearch && onSearch(e.target.value)}
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#0F2E6B]/10 transition-all outline-none text-gray-700 font-medium"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 text-gray-500">
            {/* Notifications Bell */}
            <div className="relative">
              <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group cursor-pointer">
                <Bell size={20} className="group-hover:text-[#0F2E6B]" />
                <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                  1
                </span>
              </button>
            </div>

            {/* Message Square */}
            <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group cursor-pointer">
              <MessageSquare size={20} className="group-hover:text-[#0F2E6B]" />
              <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                3
              </span>
            </button>
          </div>

          {/* Profile Section */}
          <div className="flex items-center cursor-pointer group" onClick={() => navigate('/patient/dashboard')}>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#0F2E6B]/10 group-hover:border-[#0F2E6B]/30 transition-all shadow-sm flex items-center justify-center bg-slate-100 text-slate-400">
              {(!profilePic || profilePic === "DEFAULT") ? (
                <User className="w-5 h-5" />
              ) : (
                <img
                  src={profilePic}
                  alt={patientName}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
