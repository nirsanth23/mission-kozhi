import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { 
  Home, 
  ClipboardList, 
  Beaker, 
  Cpu, 
  FileText, 
  FileStack, 
  Microscope, 
  Package, 
  Settings, 
  HelpCircle,
  LogOut,
  ChevronDown,
  ShieldCheck,
  MessageSquare
} from "lucide-react";
import { getLabProfile, getPendingValidation, getUnreadMessageCount } from "../services/labService";

const Sidebar = () => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null
  });

  const fetchProfile = async () => {
    try {
      const data = await getLabProfile();
      setProfile(data);
    } catch (error) {
      console.error("Error fetching profile for sidebar:", error);
    }
  };

  const fetchPendingCount = async () => {
    try {
      const data = await getPendingValidation();
      setPendingCount(data.length);
    } catch (error) {
      console.error("Error fetching pending validations for sidebar:", error);
    }
  };

  const fetchUnreadMessages = async () => {
    try {
      const data = await getUnreadMessageCount();
      setUnreadMessages(data.count || 0);
    } catch (error) {
      console.error("Error fetching unread messages for sidebar:", error);
      setUnreadMessages(0);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchPendingCount();
    fetchUnreadMessages();
    window.addEventListener('labProfileUpdated', fetchProfile);
    window.addEventListener('labPendingValidationUpdated', fetchPendingCount);
    window.addEventListener('labUnreadMessageCountUpdated', fetchUnreadMessages);

    const interval = setInterval(() => {
      fetchUnreadMessages();
    }, 15000);

    return () => {
      window.removeEventListener('labProfileUpdated', fetchProfile);
      window.removeEventListener('labPendingValidationUpdated', fetchPendingCount);
      window.removeEventListener('labUnreadMessageCountUpdated', fetchUnreadMessages);
      clearInterval(interval);
    };
  }, []);

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/lab/dashboard" },
    { icon: ClipboardList, label: "Test Orders", path: "/lab/tests" },
    { icon: Beaker, label: "Sample Collection", path: "/lab/sample-collection" },
    { icon: Cpu, label: "Test Processing", path: "/lab/test-processing" },
    { icon: FileText, label: "Report Entry", path: "/lab/upload" },
    { icon: ShieldCheck, label: "Validate & Release", path: "/lab/validate-release", badge: true },
    { icon: MessageSquare, label: "Messages", path: "/lab/messages", messageBadge: true },
    { icon: FileStack, label: "Reports Archive", path: "/lab/reports-archive" },
    { icon: Microscope, label: "Lab Services", path: "/lab/availability" },
    { icon: Package, label: "Inventory", path: "/lab/inventory" },
  ];

  const handleLogout = () => {
    localStorage.removeItem("hms_session");
    sessionStorage.removeItem("hms_session");
    navigate("/login");
  };

  return (
    <aside className="h-full w-64 bg-[#061E8A] flex flex-col pt-8 pb-6 no-print overflow-hidden shadow-2xl font-['Poppins',sans-serif]">
      {/* Menu Section */}
      <nav className="flex-1">
        <div className="px-10 mb-4">
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/40">Main Menu</span>
        </div>
        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label} className="pl-4">
                <NavLink
                  to={item.path}
                  className={({ isActive }) => {
                    const isRequestDetail = item.path === "/lab/tests" && window.location.pathname.startsWith("/lab/requests/");
                    const active = isActive || isRequestDetail;
                    return `flex items-center justify-between py-2.5 px-6 transition-all duration-300 rounded-l-[12px]
                    ${active 
                      ? "bg-white text-[#061E8A] font-bold shadow-lg" 
                      : "text-white/80 hover:text-white hover:bg-white/10"}`;
                  }}
                >
                  <div className="flex items-center gap-4">
                    <Icon size={20} />
                    <span className="text-[14px] whitespace-nowrap">{item.label}</span>
                  </div>
                  {item.badge && pendingCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 mr-0 animate-pulse">
                      {pendingCount}
                    </span>
                  )}
                  {item.messageBadge && unreadMessages > 0 && (
                    <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 mr-0">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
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
                navigate("/lab/settings");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all"
            >
              <Settings size={18} />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                navigate("/lab/support");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all"
            >
              <HelpCircle size={18} />
              <span>Support</span>
            </button>
            <div className="h-[1px] bg-white/10 my-1.5 mx-2" />
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                handleLogout();
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all"
            >
              <LogOut size={18} />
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
            <div className="h-10 w-10 rounded-full p-[2px] bg-emerald-400 flex-shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                alt="Profile"
                className="h-full w-full object-cover rounded-full"
              />
            </div>
            {/* Text details */}
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="text-sm font-bold text-white tracking-tight truncate">
                {profile.name}
              </span>
              <span className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">
                Lab Tech
              </span>
            </div>
          </div>
          {/* Chevron */}
          <ChevronDown 
            size={18} 
            className={`text-white/60 group-hover:text-white transition-transform duration-300 flex-shrink-0 ml-2
              ${isDropdownOpen ? "rotate-180" : ""}`}
          />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
