import React, { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Calendar,
  Bed,
  FileText,
  Stethoscope,
  Package,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown
} from "lucide-react";
import { useNurseProfile } from "../context/NurseProfileContext";
import { logout } from "../../auth/services/authService";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, loading } = useNurseProfile();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const menuItems = [
    { icon: LayoutGrid, label: "DASHBOARD", path: "/nurse" },
    { icon: Calendar, label: "OPERATION THETER SCHEDULE", path: "/nurse/ot-schedule" },
    { icon: Bed, label: "PATIENTS ADMISSION", path: "/nurse/admissions" },
    { icon: FileText, label: "PATIENTS DISCHARGE", path: "/nurse/beds", extraPaths: ["/nurse/discharge-management"] },
    { icon: Stethoscope, label: "PHYSICIANS", path: "/nurse/physicians" },
    { icon: Package, label: "INVENTORY", path: "/nurse/inventory" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="h-full w-64 bg-[#061E8A] flex flex-col pt-8 pb-6 no-print overflow-hidden shadow-2xl font-['Poppins',sans-serif]">
      {/* Menu Section */}
      <nav className="flex-1 overflow-y-auto">
        <div className="px-6 mb-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/40">MAIN OPERATIONS</span>
        </div>
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isPathActive = location.pathname === item.path || 
              (item.extraPaths && item.extraPaths.some(p => location.pathname.startsWith(p)));
            
            return (
              <li key={item.label} className="pl-4">
                <NavLink
                  to={item.path}
                  onClick={(e) => {
                    // Prevent default NavLink behavior for active styling since we compute it manually
                    e.preventDefault();
                    navigate(item.path);
                  }}
                  className={`flex items-center gap-4 py-3.5 px-6 transition-all duration-300 rounded-l-[12px]
                    ${isPathActive 
                      ? "bg-white text-[#061E8A] font-bold shadow-lg" 
                      : "text-white/80 hover:text-white hover:bg-white/10"}`}
                >
                  <Icon size={18} />
                  <span className="text-[11px] font-bold tracking-wider">{item.label}</span>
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
