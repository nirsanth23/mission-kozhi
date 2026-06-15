import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  CalendarDays,
  CirclePlus,
  User,
  CreditCard,
  MessageSquare,
  Search,
  Ambulance,
  Bell,
  ChevronDown,
  Settings,
  LogOut,
  Asterisk,
} from "lucide-react";
import { logout } from "../../auth/services/authService";
import { useRef } from "react";
import { getReceptionistProfile } from "../services/receptionistService";
import Swal from "sweetalert2";

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Paths that should keep Dashboard highlighted in the sidebar
  const dashboardSubPaths = ["/receptionist/visitor-inquiries", "/receptionist/patient-checkin"];
  const isDashboardActive = location.pathname === "/receptionist" || dashboardSubPaths.includes(location.pathname);
  const isEmergencyActive = location.pathname === "/receptionist/emergency";

  const [profile, setProfile] = useState({ name: "Loading...", profilePic: null });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchProfile = async () => {
    try {
      const data = await getReceptionistProfile();
      setProfile({ name: data.name || "Receptionist", profilePic: data.profilePic });
    } catch (error) {
      console.error("Error fetching receptionist profile in sidebar:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
    window.addEventListener("receptionistProfileUpdated", fetchProfile);
    return () => window.removeEventListener("receptionistProfileUpdated", fetchProfile);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (isDropdownOpen && dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isDropdownOpen]);

  const handleEmergencyAlert = () => {
    navigate("/receptionist/emergency");
  };

  const menuItems = [
    { icon: LayoutGrid, label: "Dashboard", path: "/receptionist" },
    { icon: CalendarDays, label: "Appointments", path: "/receptionist/appointments", indent: true },
    { icon: CirclePlus, label: "Patient Registration", path: "/receptionist/registration", indent: true },
    { icon: User, label: "Doctor availability", path: "/receptionist/doctors-schedule", indent: true },
    { icon: CreditCard, label: "Billing", path: "/receptionist/payments/general-fee", indent: true },
    { icon: MessageSquare, label: "Messages", path: "/receptionist/messages" },
    { icon: Search, label: "Self-Service", path: "/receptionist/self-service" },
    { icon: Ambulance, label: "Ambulance", path: "/receptionist/ambulance" },
    { icon: Bell, label: "Notifications", path: "/receptionist/notifications" },
  ];

  return (
    <aside className="h-full w-64 bg-[#061E8A] flex flex-col pt-8 pb-6 no-print overflow-hidden shadow-2xl font-['Inter',sans-serif]">
      <nav className="flex-1">
        <div className="px-[26px] mb-4">
          <span className="text-[12px] font-bold uppercase tracking-[1.2px] text-white/60">MAIN MENU</span>
        </div>

        <ul className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            // Special case: Dashboard should also be active on visitor-inquiries page
            const forceDashboardActive = item.path === "/receptionist" && isDashboardActive;
            return (
              <li key={`${item.label}-${item.path}`} className="w-full pl-4">
                <NavLink
                  to={item.path}
                  end={item.path === "/receptionist"}
                    className={({ isActive }) => {
                      const active = forceDashboardActive || isActive;
                      return active
                        ? `flex items-center gap-3.5 px-4 h-[44px] w-full bg-white text-[#061E8A] rounded-l-[8px] cursor-pointer font-semibold`
                        : `flex items-center gap-3.5 px-4 h-[44px] w-[224px] text-white hover:bg-white/10 rounded-[8px] cursor-pointer font-semibold`;
                    }}
                >
                  {({ isActive }) => {
                    const active = forceDashboardActive || isActive;
                    return (
                      <>
                        <Icon className={active ? "text-[#061E8A]" : "text-white"} size={18} strokeWidth={2.2} />
                        <span className="text-[14px] font-semibold leading-[20px] tracking-normal">
                          {item.label}
                        </span>
                      </>
                    );
                  }}
                </NavLink>
              </li>
            );
          })}
        </ul>

        <div className="w-full pl-4 my-5">
          <div className="border-t border-white/10" />
        </div>

        <div className="w-full pl-4">
          <button
            onClick={handleEmergencyAlert}
            className="w-full h-[44px] flex items-center justify-center gap-2 rounded-l-[8px] bg-[#BA1A1A] hover:bg-[#991B1B] text-white transition-all shadow-lg font-semibold text-[15px]"
          >
            <Asterisk size={24} strokeWidth={3} className={isEmergencyActive ? "animate-pulse" : ""} />
            <span>Emergency Alert</span>
          </button>
        </div>
      </nav>

      <div className="mt-auto px-4 relative" ref={dropdownRef}>
        {/* Dropdown Menu (toggle with chevron) */}
        {isDropdownOpen && (
          <div className="absolute bottom-20 left-4 right-4 bg-[#04135e] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 mb-2">
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                navigate("/receptionist/settings");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all"
            >
              <Settings size={18} />
              <span>Settings</span>
            </button>
            <div className="h-[1px] bg-white/10 my-1.5 mx-2" />
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                logout();
                navigate("/login");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        )}

        <div
          onClick={() => setIsDropdownOpen((s) => !s)}
          className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-300 select-none group border bg-black/20 hover:bg-black/30 border-white/5 shadow-md`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                alt="Profile"
                className="h-full w-full object-cover rounded-full"
              />
            </div>
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="text-sm font-bold text-white tracking-tight truncate">{profile.name}</span>
              <span className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">Receptionist</span>
            </div>
          </div>
          <ChevronDown
            size={18}
            onClick={(e) => {
              e.stopPropagation();
              setIsDropdownOpen((s) => !s);
            }}
            className={`text-white/60 group-hover:text-white transition-transform duration-300 flex-shrink-0 ml-2 ${isDropdownOpen ? "rotate-180" : ""}`}
          />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
