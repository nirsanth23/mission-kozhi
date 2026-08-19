import React, { useEffect, useState, useRef } from 'react';
import { Bell, CheckCheck, Info } from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { getReceptionistProfile } from "../services/receptionistService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import {
  getReceptionistNotifications,
  markReceptionistNotificationRead,
  markAllReceptionistNotificationsRead
} from "../services/receptionistNotificationService";

const Navbar = () => {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null,
  });

  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const notifDropdownRef = useRef(null);

  const fetchProfile = async () => {
    try {
      const data = await getReceptionistProfile();
      setProfile({
        name: data.name || "Receptionist",
        profilePic: data.profilePic || null,
      });
    } catch (error) {
      console.error("Error fetching profile for receptionist navbar:", error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const list = await getReceptionistNotifications();
      setNotifications(Array.isArray(list) ? list : []);
    } catch (error) {
      // silently fail if network glitch
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchNotifications();

    const notifInterval = setInterval(fetchNotifications, 5000);

    const handleProfileUpdate = () => fetchProfile();
    const handleNotifUpdate = () => fetchNotifications();

    window.addEventListener("receptionistProfileUpdated", handleProfileUpdate);
    window.addEventListener("receptionist_notifications_updated", handleNotifUpdate);

    return () => {
      clearInterval(notifInterval);
      window.removeEventListener("receptionistProfileUpdated", handleProfileUpdate);
      window.removeEventListener("receptionist_notifications_updated", handleNotifUpdate);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setShowNotifDropdown(false);
      }
    };
    if (showNotifDropdown) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showNotifDropdown]);

  const isLabEnabled = localStorage.getItem('recep_notif_lab') !== 'false';
  const isScheduleEnabled = localStorage.getItem('recep_notif_schedule') !== 'false';

  const activeNotifications = notifications.filter(n => {
    if (n.type === "LAB_REQUEST" && !isLabEnabled) return false;
    if (n.type === "DOCTOR_SCHEDULE" && !isScheduleEnabled) return false;
    if (n.type === "AMBULANCE_VEHICLE" || n.type === "AMBULANCE_DRIVER") return false;
    return true;
  });

  const unreadCount = activeNotifications.filter(n => !n.read && !n.isRead).length;

  const handleNotificationClick = async (n) => {
    const isUnread = !n.read && !n.isRead;
    if (isUnread) {
      try {
        await markReceptionistNotificationRead(n.id);
        fetchNotifications();
      } catch (e) {}
    }
    setShowNotifDropdown(false);

    // Only Lab Test Request notifications navigate to Lab billing tab:
    const isLabRequest = n.type === "LAB_REQUEST" || (n.title && n.title.toLowerCase().includes("lab"));
    if (isLabRequest) {
      navigate("/receptionist/payments/general-fee?tab=lab");
    }
    // Other notifications stay on current page and simply become read
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllReceptionistNotificationsRead();
      fetchNotifications();
    } catch (e) {}
  };

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/receptionist')}>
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

        <div className="flex items-center gap-6">
          {/* Notification Bell with Dropdown */}
          <div className="relative" ref={notifDropdownRef}>
            <button 
              onClick={() => setShowNotifDropdown(prev => !prev)}
              className={`relative p-2.5 rounded-full transition-all cursor-pointer ${
                showNotifDropdown ? "bg-[#061E8A]/10 text-[#061E8A]" : "hover:bg-gray-100 text-gray-500 hover:text-[#061E8A]"
              }`}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center border-2 border-white shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown (Exact Admin Portal Style) */}
            {showNotifDropdown && (
              <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-4 bg-slate-50 border-b border-gray-100 flex justify-between items-center text-left">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-xs text-[#061E8A] uppercase tracking-wider">NOTIFICATIONS</h3>
                    {unreadCount > 0 && (
                      <span className="text-[9px] font-black bg-red-500 text-white px-2 py-0.5 rounded-full">
                        {unreadCount} New
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[10px] font-bold text-[#061E8A] hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <CheckCheck size={13} />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 text-left">
                  {activeNotifications.filter(n => !n.read && !n.isRead).length === 0 ? (
                    <div className="p-8 text-center text-gray-400 text-xs font-semibold">No notifications yet</div>
                  ) : (
                    activeNotifications.filter(n => !n.read && !n.isRead).map((n) => (
                      <div 
                        key={n.id} 
                        className="p-4 transition-colors flex gap-3 cursor-pointer bg-[#061E8A]/5 hover:bg-[#061E8A]/10"
                        onClick={() => handleNotificationClick(n)}
                      >
                        <div className="mt-1">
                          <Info className="text-[#061E8A]" size={15} />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs leading-tight font-bold text-gray-900">{n.title}</p>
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

          {/* Profile Widget */}
          <div className="flex items-center cursor-pointer group" onClick={() => navigate('/receptionist/settings')}>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#061E8A]/10 group-hover:border-[#061E8A]/30 transition-all shadow-sm">
              <img
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                alt={profile.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

