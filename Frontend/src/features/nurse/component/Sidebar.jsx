import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  UserPlus,
  Bed,
  Stethoscope,
  Calendar,
  Package,
  FileText,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown
} from "lucide-react";
import { useNurseProfile } from "../context/NurseProfileContext";
import { logout } from "../../auth/services/authService";

const Sidebar = () => {
  const navigate = useNavigate();
  const { profile, loading } = useNurseProfile();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const currentDate = new Date();
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  const dayName = dayNames[currentDate.getDay()];
  const day = currentDate.getDate().toString().padStart(2, "0");
  const month = monthNames[currentDate.getMonth()];
  const year = currentDate.getFullYear();

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/nurse" },
    { icon: Calendar, label: "OT Schedule", path: "/nurse/ot-schedule" },
    { icon: UserPlus, label: "Patients Admission", path: "/nurse/admissions" },
    { icon: FileText, label: "Discharge Checklist", path: "/nurse/discharge-management" },
    { icon: Bed, label: "Ward & Bed Layout", path: "/nurse/beds" },
    { icon: Stethoscope, label: "Physicians", path: "/nurse/physicians" },
    { icon: Package, label: "Inventory Status", path: "/nurse/inventory" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="h-full w-64 bg-[#061E8A] flex flex-col pt-8 pb-6 no-print overflow-hidden shadow-2xl font-['Poppins',sans-serif]">
      {/* Date / Shift Banner */}
      <div className="px-6 mb-8 text-white/80 border-b border-white/10 pb-6">
        <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Today's Duty</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{day}</span>
          <span className="text-sm font-bold">{month} {year}</span>
        </div>
        <p className="text-xs text-white/60 font-semibold mt-1">{dayName} — Day Shift</p>
      </div>

      {/* Menu Section */}
      <nav className="flex-1 overflow-y-auto">
        <div className="px-6 mb-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Clinical Menu</span>
        </div>
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label} className="pl-4">
                <NavLink
                  to={item.path}
                  end={item.path === "/nurse"}
                  className={({ isActive }) =>
                    `flex items-center gap-4 py-3 px-6 transition-all duration-300
                    ${isActive 
                      ? "bg-white text-[#061E8A] rounded-l-[12px] font-bold shadow-lg" 
                      : "text-white/80 hover:text-white hover:bg-white/10 rounded-l-[12px]"}`
                  }
                >
                  <Icon size={18} />
                  <span className="text-xs font-semibold">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Profile Section */}
      <div className="mt-auto px-4 relative">
        {/* Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute bottom-16 left-4 right-4 bg-[#04135e] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                navigate("/nurse/settings");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all font-semibold"
            >
              <Settings size={16} />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                navigate("/nurse/support");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all font-semibold"
            >
              <HelpCircle size={16} />
              <span>Support</span>
            </button>
            <div className="h-[1px] bg-white/10 my-1.5 mx-2" />
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                handleLogout();
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all font-bold"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        )}

        {/* Profile Card */}
        <div 
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-300 select-none group border
            ${isDropdownOpen 
              ? "bg-black/35 border-white/10 shadow-inner" 
              : "bg-black/20 hover:bg-black/30 border-white/5 shadow-md"
            }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {/* Avatar with emerald ring */}
            <div className="h-9 w-9 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
              {profile.imageUrl ? (
                <img
                  src={profile.imageUrl}
                  alt="Profile"
                  className="h-full w-full object-cover rounded-full"
                />
              ) : (
                <div className="text-white font-black text-sm uppercase rounded-full bg-blue-900 w-full h-full flex items-center justify-center">
                  {profile.name?.charAt(0) || "N"}
                </div>
              )}
            </div>
            {/* Text details */}
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="text-xs font-bold text-white tracking-tight truncate">
                {loading ? "Loading..." : profile.name}
              </span>
              <span className="text-[9px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">
                Nurse (Ward {profile.wardNumber})
              </span>
            </div>
          </div>
          {/* Chevron */}
          <ChevronDown 
            size={16} 
            className={`text-white/60 group-hover:text-white transition-transform duration-300 flex-shrink-0 ml-2
              ${isDropdownOpen ? "rotate-180" : ""}`}
          />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
