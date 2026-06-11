import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Calendar, 
  PlusCircle, 
  FolderOpen, 
  CreditCard, 
  Dumbbell, 
  Truck, 
  Video, 
  AlertCircle, 
  UserCheck, 
  Bell, 
  MessageSquare, 
  FlaskConical,
  ChevronDown,
  Settings,
  HelpCircle,
  LogOut,
  User
} from "lucide-react";
import { logout } from "../../auth/services/authService";

export default function PatientSidebar({ activeItem = "Dashboard", onItemSelect, patientName = "Dinira Perera", profilePic }) {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleLogout = async () => {
    try {
      const sessionRaw = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        await fetch("/api/patient-portal/logout", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${session.token}`
          }
        });
      }
    } catch (e) {
      console.error("Logout API failed", e);
    }
    
    // Fallback to the existing local logout to clear storage and navigate
    logout();
    navigate("/patient/login", { replace: true });
  };

  const menuSections = [
    {
      title: "Main Menu",
      items: [
        { name: "Dashboard", icon: LayoutDashboard },
        { name: "My Appointments", icon: Calendar },
        { name: "Book Appointment", icon: PlusCircle },
        { name: "Medical Records", icon: FolderOpen },
        { name: "Billing", icon: CreditCard }
      ]
    },
    {
      title: "Services",
      items: [
        { name: "Physiotherapy", icon: Dumbbell },
        { name: "Ambulance", icon: Truck },
        { name: "Telemedicine", icon: Video },
        { name: "Emergency", icon: AlertCircle },
        { name: "Self-Service", icon: UserCheck },
        { name: "Notifications", icon: Bell },
        { name: "Messages", icon: MessageSquare },
        { name: "Lab Results", icon: FlaskConical }
      ]
    }
  ];

  return (
    <aside className="h-[calc(100vh-64px)] w-64 bg-[#061E8A] flex flex-col pt-8 pb-6 no-print overflow-y-auto sticky top-16 left-0 z-20 shadow-2xl font-['Poppins',sans-serif]">
      {/* Menu Sections */}
      <nav className="flex-1 space-y-6">
        {menuSections.map((section, sectionIdx) => (
          <div key={sectionIdx}>
            <div className="px-10 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-white/40">
                {section.title}
              </span>
            </div>
            
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeItem.toLowerCase() === item.name.toLowerCase();
                return (
                  <li key={item.name} className="pl-4">
                    <button
                      onClick={() => onItemSelect && onItemSelect(item.name)}
                      className={`flex items-center gap-4 py-2.5 px-6 transition-all duration-300 w-full cursor-pointer text-left
                        ${isActive 
                          ? "bg-white text-[#061E8A] rounded-l-[12px] font-bold shadow-lg" 
                          : "text-white/80 hover:text-white hover:bg-white/10 rounded-l-[12px]"}`}
                    >
                      <Icon size={20} className={isActive ? "text-[#061E8A]" : "text-white/80"} />
                      <span className="text-[14px]">{item.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Profile Section */}
      <div className="mt-auto px-4 relative pt-4 border-t border-white/5">
        {/* Dropdown Menu */}
        {isDropdownOpen && (
          <div className="absolute bottom-16 left-4 right-4 bg-[#04135e] border border-white/10 rounded-2xl p-2 shadow-2xl z-50 mb-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                alert("Settings panel is coming soon!");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all text-left cursor-pointer"
            >
              <Settings size={18} />
              <span>Settings</span>
            </button>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                alert("Help and support is coming soon!");
              }}
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/80 hover:text-white hover:bg-white/5 rounded-xl transition-all text-left cursor-pointer"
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
              className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all text-left cursor-pointer"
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
              <div className="h-full w-full rounded-full overflow-hidden bg-slate-100 flex items-center justify-center text-slate-400">
                {(!profilePic || profilePic === "DEFAULT") ? (
                  <User className="w-5 h-5 text-slate-400" />
                ) : (
                  <img
                    src={profilePic}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>
            {/* Text details */}
            <div className="flex flex-col min-w-0 leading-tight text-left">
              <span className="text-sm font-bold text-white tracking-tight truncate">
                {patientName}
              </span>
              <span className="text-[10px] font-semibold text-white/50 uppercase tracking-widest mt-0.5 truncate">
                Patient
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
}
