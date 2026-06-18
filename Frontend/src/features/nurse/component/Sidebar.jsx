import React, { useState } from "react";
import { useNavigate, useLocation, NavLink } from "react-router-dom";
import {
  LayoutGrid,
  Calendar,
  UserPlus,
  ClipboardCheck,
  BedDouble,
  Clock,
  Layers,
  Settings,
  HelpCircle,
  LogOut,
  ChevronDown,
  Scissors,
  Users,
  Package,
  HeartPulse,
  Stethoscope,
  FileText,
  AlertTriangle,
  ArrowRightLeft,
  History,
  Bell
} from "lucide-react";
import { useNurseProfile } from "../context/NurseProfileContext";
import { logout } from "../../auth/services/authService";

/**
 * Sidebar with 3 variants:
 *   "full"      — Standard grouped 14-item navigation (default)
 *   "minimal"   — Only "MAIN OPERATIONS" header, no menu items
 *   "alternate" — Different sidebar labels for modal overlay pages
 */
const Sidebar = ({ variant = "full" }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, loading } = useNurseProfile();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Grouped sections for the full sidebar navigation
  const fullSections = [
    {
      title: "Main Operations",
      items: [
        { icon: LayoutGrid, label: "Dashboard", path: "/nurse" },
        { icon: UserPlus, label: "Patient Admissions", path: "/nurse/admissions" },
        { icon: ClipboardCheck, label: "Patient Discharge", path: "/nurse/discharge-management" },
      ]
    },
    {
      title: "Clinical Care",
      items: [
        { icon: HeartPulse, label: "Vitals & Monitoring", path: "/nurse/vitals" },
        { icon: Stethoscope, label: "Patient Services", path: "/nurse/inpatient-services" },
        { icon: FileText, label: "Daily Nursing Notes", path: "/nurse/daily-notes" },
      ]
    },
    {
      title: "Ward Operations",
      items: [
        { icon: BedDouble, label: "Bed Management", path: "/nurse/beds" },
        { icon: AlertTriangle, label: "Emergency Rooms", path: "/nurse/emergency-beds" },
        { icon: ArrowRightLeft, label: "Patient Transfer", path: "/nurse/patient-transfer" },
        { icon: Layers, label: "Ward Management", path: "/nurse/inventory" },
      ]
    },
    {
      title: "Duty & Alerts",
      items: [
        { icon: Calendar, label: "Ward Overview", path: "/nurse/ot-schedule" },
        { icon: Clock, label: "Shift Assignments", path: "/nurse/physicians" },
        { icon: History, label: "My Duty Schedule", path: "/nurse/schedule" },
        { icon: Bell, label: "Notifications", path: "/nurse/notifications" },
      ]
    }
  ];

  // Alternate sidebar menu items — for Bed Transfer modal background
  const alternateMenuItems = [
    { icon: Scissors, label: "OPERATION THEATER SCHEDULE", path: "/nurse/ot-schedule" },
    { icon: UserPlus, label: "PATIENTS ADMISSION", path: "/nurse/admissions" },
    { icon: ClipboardCheck, label: "PATIENTS DISCHARGE", path: "/nurse/discharge-management" },
    { icon: Users, label: "PHYSICIANS", path: "/nurse/physicians" },
    { icon: Package, label: "INVENTORY", path: "/nurse/inventory" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="h-full w-64 bg-gradient-to-b from-[#061E8A] to-[#041B83] flex flex-col pt-8 pb-6 no-print overflow-hidden shadow-2xl font-['Poppins',sans-serif]">
      {/* Menu Section */}
      <nav className="flex-1 overflow-y-auto pr-1">
        {/* Only render menu items for "full" and "alternate" variants */}
        {variant !== "minimal" && (
          variant === "full" ? (
            fullSections.map((section, idx) => (
              <div key={section.title} className={idx > 0 ? "mt-5" : ""}>
                <div className="px-6 mb-2 text-left">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40">{section.title}</span>
                </div>
                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    // Check if path is active: active if path matches exactly or if it is a subpath (e.g. /nurse/vitals/add/1 matches /nurse/vitals)
                    const isPathActive = location.pathname === item.path || (item.path !== "/nurse" && location.pathname.startsWith(item.path));
                    
                    return (
                      <li key={item.label} className="pl-4">
                        <NavLink
                          to={item.path}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(item.path);
                          }}
                          className={`flex items-center gap-4 py-2.5 px-6 transition-all duration-300 rounded-l-[12px]
                            ${isPathActive 
                              ? "bg-white text-[#061E8A] font-bold shadow-lg" 
                              : "text-white/80 hover:text-white hover:bg-white/10"}`}
                        >
                          <Icon size={16} className={isPathActive ? "text-[#061E8A]" : "text-white/80"} />
                          <span className="text-[11px] font-bold tracking-wider">{item.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          ) : (
            <>
              <div className="px-6 mb-4 text-left">
                <span className="text-[10px] font-black uppercase tracking-widest text-white/40">MAIN OPERATIONS</span>
              </div>
              <ul className="space-y-1">
                {alternateMenuItems.map((item) => {
                  const Icon = item.icon;
                  const isPathActive = location.pathname === item.path;
                  
                  return (
                    <li key={item.label} className="pl-4">
                      <NavLink
                        to={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.path);
                        }}
                        className={`flex items-center gap-4 py-3.5 px-6 transition-all duration-300 rounded-l-[12px]
                          ${isPathActive 
                            ? "bg-white text-[#061E8A] font-bold shadow-lg" 
                            : "text-white/80 hover:text-white hover:bg-white/10"}`}
                      >
                        <Icon size={18} className={isPathActive ? "text-[#061E8A]" : "text-white/80"} />
                        <span className="text-[11px] font-bold tracking-wider">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </>
          )
        )}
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
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all font-semibold text-left"
            >
              <Settings size={16} />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                navigate("/nurse/support");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all font-semibold text-left"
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
              className="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all font-bold text-left"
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
            {/* Avatar */}
            <div className="h-9 w-9 rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={profile.imageUrl || "https://images.unsplash.com/photo-1594824813573-246434e33963?w=200&h=200&fit=crop"}
                alt="Profile"
                className="h-full w-full object-cover rounded-full"
              />
            </div>
            {/* Text details */}
            <div className="flex flex-col min-w-0 leading-tight text-left">
              <span className="text-xs font-bold text-white tracking-tight truncate">
                {loading || !profile.name ? "Anjali Perera" : profile.name}
              </span>
              <span className="text-[9px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">
                Nurse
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
