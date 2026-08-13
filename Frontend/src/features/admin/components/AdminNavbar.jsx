import React, { useState, useEffect, useRef } from "react";
import { Bell, LogOut, CheckCircle, Info, Search, ChevronDown, User, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../auth/services/authService";
import * as notificationService from "../services/adminNotificationService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

const AdminNavbar = () => {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  
  const notifDropdownRef = useRef(null);
  const userDropdownRef = useRef(null);

  // Fetch session user details
  const sessionString = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
  let userFullName = "System Administrator";
  let userRole = "Administrator";
  if (sessionString) {
    try {
      const session = JSON.parse(sessionString);
      if (session?.fullName) userFullName = session.fullName;
      if (session?.role) {
        userRole = session.role.charAt(0).toUpperCase() + session.role.slice(1).toLowerCase();
      }
    } catch (e) {
      console.error(e);
    }
  }

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error("Failed to fetch admin notifications", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s

    window.addEventListener("storage", fetchNotifications);
    window.addEventListener("admin_notifications_updated", fetchNotifications);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", fetchNotifications);
      window.removeEventListener("admin_notifications_updated", fetchNotifications);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setShowNotifDropdown(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleMarkRead = async (id) => {
    await notificationService.markAsRead(id);
    fetchNotifications();
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="bg-white border-b border-gray-100 px-6 h-[75px] sticky top-0 z-50 flex items-center justify-between">
      
      {/* Left: Brand Logo */}
      <div className="flex items-center pl-1 gap-3 cursor-pointer" onClick={() => navigate("/admin")}>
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

      {/* Middle: Search Records Bar (Figma replica) */}
      <div className="flex-1 max-w-md mx-0 relative hidden md:block">
        <div className="relative group">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#061E8A] transition-colors"
            size={16}
          />
          <input
            type="text"
            placeholder="Search records..."
            className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-2 pl-10 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#061E8A]/5 transition-all outline-none text-gray-700"
          />
        </div>
      </div>

      {/* Right: Actions (Notification & User Profile Dropdown) */}
      <div className="flex items-center gap-4 pr-[30px]">
        
        {/* Notification Bell */}
        <div className="relative" ref={notifDropdownRef}>
          <button 
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className={`p-2.5 rounded-xl transition-all relative cursor-pointer ${
              showNotifDropdown ? "bg-slate-50 text-[#061E8A]" : "hover:bg-slate-50 text-gray-500 hover:text-gray-800"
            }`}
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-black flex items-center justify-center rounded-full border-2 border-white animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifDropdown && (
            <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center text-left">
                <h3 className="font-bold text-xs text-[#061E8A] uppercase tracking-wider">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="text-[9px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">
                    {unreadCount} New
                  </span>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 text-left">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 text-xs font-semibold">No notifications yet</div>
                ) : (
                  notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-4 transition-colors flex gap-3 cursor-pointer ${!n.read ? "bg-[#061E8A]/5 hover:bg-[#061E8A]/10" : "hover:bg-slate-50"}`}
                      onClick={async () => {
                        if (!n.read) await handleMarkRead(n.id);
                        setShowNotifDropdown(false);
                        const titleLower = (n.title || "").toLowerCase();
                        const msgLower = (n.message || "").toLowerCase();
                        const isStockRequest = n.type === "STOCK_REQUEST" || titleLower.includes("request") || msgLower.includes("request");
                        if (isStockRequest) {
                          navigate("/admin/inventory-control/pending-requests");
                        } else if (titleLower.includes("medicine") || msgLower.includes("medicine")) {
                          navigate("/admin/inventory-control/reports-analytics");
                        }
                      }}
                    >
                      <div className="mt-1">
                        {n.type === "FIRST_LOGIN" ? <CheckCircle className="text-green-500" size={15} /> : <Info className="text-[#061E8A]" size={15} />}
                      </div>
                      <div className="flex-1">
                        <p className={`text-xs leading-tight ${!n.read ? "font-bold text-gray-900" : "text-gray-600"}`}>{n.title}</p>
                        <p className="text-[10px] text-gray-500 mt-1 leading-snug">{n.message}</p>
                        <p className="text-[9px] text-gray-400 mt-2 font-medium">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Vertical Separator */}
        <div className="w-px h-6 bg-gray-150"></div>

        {/* User Profile Widget (Figma Style) */}
        <div className="relative" ref={userDropdownRef}>
          <button 
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-3 p-1.5 hover:bg-slate-50 rounded-xl transition-all cursor-pointer text-left"
          >
            {/* Avatar image/initials */}
            <div className="w-9 h-9 rounded-full bg-[#061E8A] text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-[#061E8A]/10">
              {userFullName.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
            </div>
            
            {/* Name and Role */}
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-bold text-gray-800 leading-tight">{userFullName}</span>
              <span className="text-[9px] font-semibold text-gray-400 mt-0.5">{userRole}</span>
            </div>
            <ChevronDown size={14} className="text-gray-400 hidden sm:block" />
          </button>

          {/* User Profile Dropdown Menu */}
          {showUserDropdown && (
            <div className="absolute right-0 mt-2.5 w-48 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-200 text-left">
              <div className="px-3 py-2 border-b border-gray-50 mb-1">
                <p className="text-xs font-bold text-gray-800">{userFullName}</p>
                <p className="text-[9px] text-gray-400">{userRole}</p>
              </div>
              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  navigate("/admin/settings");
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-gray-700 hover:bg-slate-50 rounded-lg transition-all font-semibold cursor-pointer"
              >
                <Settings size={14} className="text-gray-400" />
                <span>Settings</span>
              </button>
              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  navigate("/admin/settings/security");
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-gray-700 hover:bg-slate-50 rounded-lg transition-all font-semibold cursor-pointer"
              >
                <User size={14} className="text-gray-400" />
                <span>Security Settings</span>
              </button>
              <div className="h-px bg-gray-50 my-1"></div>
              <button
                onClick={() => {
                  setShowUserDropdown(false);
                  handleLogout();
                }}
                className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-red-500 hover:bg-red-50 rounded-lg transition-all font-bold cursor-pointer"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

      </div>

    </nav>
  );
};

export default AdminNavbar;
