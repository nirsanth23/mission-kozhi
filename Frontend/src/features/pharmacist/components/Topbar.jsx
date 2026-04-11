import React from "react";
import { Bell, LogOut } from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";
import {useNavigate} from "react-router-dom";
import { logout } from "../../auth/services/authService"; 

export default function Topbar() {
  const navigate = useNavigate();
const handleLogout = () => {
  logout(); // This clears the localStorage/sessionStorage
  navigate("/login"); // This redirects the browser
};

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <div className="flex h-16 items-center justify-between px-10">
        {/* Left: dots + title */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#53B4E4]" />
            <span className="h-3 w-3 rounded-full bg-[#BFE9FB]" />
            <span className="h-3 w-3 rounded-full bg-[#E5E7EB]" />
          </div>

          <p className="text-lg font-semibold text-slate-900">
            Pharmacist <span className="font-bold">Portal</span>
          </p>
        </div>

        {/* Right: bell + logout */}
        <div className="flex items-center gap-8">
          <PharmacistButton variant="subtle" size="iconMd" className="relative">
            <Bell size={20} />
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#53B4E4]" />
          </PharmacistButton>

          <PharmacistButton variant="subtle" size="sm" className="px-0 py-0"
            onClick={handleLogout}>
            <LogOut size={18} />


            <span className="text-sm font-semibold">Logout</span>
          </PharmacistButton>
        </div>
      </div>

      {/* bottom divider like figma */}
      <div className="h-px bg-slate-200" />
    </header>
  );
}
