import React, { useState, useEffect } from "react";
import { Bell, Search, MessageSquare, LogOut, Settings, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import logo from "../../../assets/healing_nest_logo.png";
import usePharmacistProfile from "../hooks/usePharmacistProfile";
import { logout } from "../../auth/services/authService";

export default function Topbar() {
  const navigate = useNavigate();
  const { profile } = usePharmacistProfile();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  // Mock relevant pharmacist notifications
  const [notifications, setNotifications] = useState([
    { 
      id: "alert-1", 
      title: "Low Stock Alert", 
      message: "Amoxicillin 500mg is below safety margin (5 items remaining).", 
      priority: "critical", 
      time: new Date() 
    },
    { 
      id: "alert-2", 
      title: "New Prescription", 
      message: "Prescription RX-8824 submitted for Patient Dinira Perera.", 
      priority: "normal", 
      time: new Date(Date.now() - 15 * 60000) 
    },
    { 
      id: "alert-3", 
      title: "Stock Expiry Warning", 
      message: "Lisinopril 10mg (Batch L-99) expires in 15 days.", 
      priority: "warning", 
      time: new Date(Date.now() - 120 * 60000) 
    }
  ]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const formatTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <nav className="bg-white border-b border-gray-100 px-8 h-20 shadow-sm sticky top-0 z-50 no-print">
      <div className="flex items-center justify-between h-full">
        
        {/* Brand Logo left */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/pharmacist')}>
          <img 
            src={logo} 
            alt="HealingNestCare Logo" 
            className="object-contain" 
            style={{ width: "110px", height: "62px" }} 
          />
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
              placeholder="Search prescriptions, medicines, suppliers..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#0F2E6B]/10 transition-all outline-none text-gray-700"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 text-gray-500">
            
            {/* Notifications Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group cursor-pointer"
              >
                <Bell size={20} className={showNotifications ? "text-[#0F2E6B]" : "group-hover:text-[#0F2E6B]"} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown Popover */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                  
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-white text-left">
                      <span className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider">Notifications</span>
                      {notifications.length > 0 && (
                        <span className="text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase">
                          {notifications.length} Active
                        </span>
                      )}
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50 text-left">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            onClick={() => setShowNotifications(false)}
                            className="p-4 hover:bg-blue-50/30 transition-colors cursor-pointer flex gap-3 items-start"
                          >
                            <div className={`w-1 h-8 rounded-full flex-shrink-0 mt-0.5 ${
                              notif.priority === 'critical' 
                                ? 'bg-red-500' 
                                : notif.priority === 'warning' 
                                  ? 'bg-orange-400' 
                                  : 'bg-blue-500'
                            }`}></div>
                            
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-gray-700 leading-tight truncate">{notif.title}</p>
                              <p className="text-[10px] text-gray-400 font-medium mt-0.5 leading-snug">{notif.message}</p>
                              <span className="text-[8px] font-bold text-gray-300 uppercase tracking-widest mt-1 block">
                                {formatTimeAgo(notif.time)}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 text-center text-gray-400 text-xs font-medium">
                          No new notifications
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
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
          <div className="relative">
            <div 
              className="flex items-center cursor-pointer group" 
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
            >
              <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#0F2E6B]/10 group-hover:border-[#0F2E6B]/30 transition-all shadow-sm">
                <img
                  src={profile.profilePicture || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            
            {showProfileDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowProfileDropdown(false)}></div>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-200 text-left">
                  <button
                    onClick={() => {
                      setShowProfileDropdown(false);
                      navigate("/settings");
                    }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-all font-semibold cursor-pointer"
                  >
                    <Settings size={16} className="text-slate-500" />
                    <span>Settings</span>
                  </button>
                  <div className="h-[1px] bg-slate-100 my-1 mx-2"></div>
                  <button
                    onClick={() => {
                      setShowProfileDropdown(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-xl transition-all font-bold cursor-pointer"
                  >
                    <LogOut size={16} />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>

        </div>
      </div>
    </nav>
  );
}