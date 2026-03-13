import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Bell, CheckCircle2, Clock, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

const AdminNavbar = () => {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef(null);

  const mockNotifications = [
    { id: 1, title: "New Role Created", message: "A new admin role was added successfully.", time: "5m ago", type: "success" },
    { id: 2, title: "Security Alert", message: "Multiple failed login attempts were detected.", time: "12m ago", type: "alert" },
    { id: 3, title: "Profile Update", message: "Hospital profile details were updated.", time: "1h ago", type: "info" },
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3">
      <div className="flex items-center justify-between">
        {/* Logo Section */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
            <div className="w-3 h-3 bg-[#4FC3F7] rounded-full"></div>
          </div>
          <span className="text-[16px] font-semibold text-gray-900">
            Admin Logo
          </span>
        </div>

        {/* Right Section */}
        <div className="relative flex items-center gap-4" ref={notificationRef}>
          {/* Notification Bell */}
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={`transition-colors outline-none relative p-2 rounded-full ${showNotifications ? 'bg-gray-100 text-[#4DA3D4]' : 'text-gray-600 hover:text-[#4DA3D4]'}`}
          >
            <Bell size={22} strokeWidth={2} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-24 top-[55px] z-50 w-[320px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between border-b border-gray-50 bg-gray-50/50 p-4">
                <span className="text-[14px] font-bold text-gray-900">Notifications</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {mockNotifications.map((notif) => (
                  <div key={notif.id} className="flex gap-3 border-b border-gray-50 p-4 transition-colors hover:bg-gray-50">
                    <div className="mt-1">
                      {notif.type === 'success' ? <CheckCircle2 size={16} className="text-green-500" /> :
                       notif.type === 'alert' ? <AlertCircle size={16} className="text-red-500" /> :
                       <Clock size={16} className="text-blue-500" />}
                    </div>
                    <div>
                      <p className="leading-tight text-[13px] font-bold text-gray-800">{notif.title}</p>
                      <p className="mt-0.5 text-[11px] text-gray-500">{notif.message}</p>
                      <p className="mt-1 text-[10px] text-gray-400">{notif.time}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-50 p-3 text-center">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    navigate('/admin/notifications');
                  }}
                  className="text-[12px] font-bold text-[#4DA3D4] transition-colors hover:text-[#3b8bb8]"
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}

          {/* Logout Button */}
          <button onClick={handleLogout} className="flex items-center gap-2 text-gray-900 hover:text-red-600 transition-colors font-bold text-[15px] outline-none">
            <LogOut size={22} strokeWidth={2.5} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;
