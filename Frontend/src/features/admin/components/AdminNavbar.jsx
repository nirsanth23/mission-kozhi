import React, { useState, useEffect, useRef } from "react";
import { Bell, LogOut, CheckCircle, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { logout } from "../../auth/services/authService";
import * as notificationService from "../services/adminNotificationService";

const AdminNavbar = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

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
    const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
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
    <nav className="bg-white border-b border-gray-200 px-6 py-3 sticky top-0 z-50">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
          </div>
          <span className="text-[16px] font-semibold text-gray-900">
            Admin Portal
          </span>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4 relative" ref={dropdownRef}>
          {/* Notification Bell */}
          <div className="relative">
            <button 
              onClick={() => setShowDropdown(!showDropdown)}
              className={`p-2 rounded-[10px] transition-colors relative ${showDropdown ? "bg-gray-100" : "hover:bg-gray-100"}`}
            >
              <Bell className="w-5 h-5 text-gray-700" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown */}
            {showDropdown && (
              <div className="absolute right-0 mt-3 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                  <h3 className="font-bold text-[14px]">Notifications</h3>
                  {unreadCount > 0 && <span className="text-[10px] bg-[#4FC3F7] text-white px-2 py-0.5 rounded-full">{unreadCount} New</span>}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-gray-400 text-[13px]">No notifications yet</div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        className={`p-4 border-b border-gray-50 transition-colors flex gap-3 ${!n.read ? "bg-blue-50/50" : "hover:bg-gray-50"}`}
                        onClick={() => !n.read && handleMarkRead(n.id)}
                      >
                        <div className="mt-1">
                          {n.type === "FIRST_LOGIN" ? <CheckCircle className="text-green-500" size={16} /> : <Info className="text-blue-500" size={16} />}
                        </div>
                        <div className="flex-1">
                          <p className={`text-[13px] leading-tight ${!n.read ? "font-bold text-gray-900" : "text-gray-600"}`}>{n.title}</p>
                          <p className="text-[11px] text-gray-500 mt-1">{n.message}</p>
                          <p className="text-[10px] text-gray-400 mt-2">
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

          <div className="w-px h-6 bg-gray-200 mx-1"></div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-[10px] text-[14px] font-medium transition-colors text-gray-700 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;
