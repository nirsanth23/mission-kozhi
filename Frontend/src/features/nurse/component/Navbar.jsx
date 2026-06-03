import React, { useState, useEffect } from "react";
import { Bell, Search, MessageSquare, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";
import { logout } from "../../auth/services/authService";
import logo from "../../../assets/healing_nest_logo.png";
import axios from "axios";

const Navbar = () => {
  const navigate = useNavigate();
  const { profile, loading } = useNurseProfile();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    const nurseId = session?.username || '';
    return { API_BASE_URL, headers, nurseId };
  };

  const fetchNotifications = async () => {
    try {
      const { API_BASE_URL, headers, nurseId } = getApiConfig();
      if (!nurseId) return;
      const response = await axios.get(`${API_BASE_URL}/api/nurse/notifications/${nurseId}`, { headers });
      setNotifications(response.data || []);
    } catch (e) {
      console.error("Error fetching notifications in navbar:", e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [profile.nurseId]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50 font-['Poppins',sans-serif]">
      <div className="flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/nurse')}>
          <img 
            src={logo} 
            alt="HealingNestCare Logo" 
            className="object-contain" 
            style={{ width: "110px", height: "62px" }} 
          />
          <span className="hidden md:inline-block text-xs font-black uppercase tracking-widest text-blue-900 bg-blue-50 px-2.5 py-1 rounded-md">
            Nurse Portal
          </span>
        </div>

        {/* Center Search Bar */}
        <div className="flex-1 max-w-xl mx-12">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-900 transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Search patients, ward status, prescriptions..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-blue-900/10 transition-all outline-none text-gray-700 font-semibold"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group"
              >
                <Bell size={20} className={showNotifications ? "text-blue-900" : "text-gray-600 group-hover:text-blue-900"} />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                      <span className="text-xs font-black text-blue-950 uppercase tracking-wider">Alerts & Messages</span>
                      {notifications.length > 0 && (
                        <span className="text-[9px] font-black text-red-500 bg-red-50 px-2 py-0.5 rounded uppercase">
                          {notifications.length} Unread
                        </span>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id}
                            className="p-4 hover:bg-blue-50/20 transition-colors flex gap-3 items-start"
                          >
                            <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-800 leading-snug">{notif.message}</p>
                              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest mt-1 block">
                                {new Date(notif.createdAt).toLocaleTimeString()}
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

            {/* Message Square (Dummy Counter) */}
            <button className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group">
              <MessageSquare size={20} className="text-gray-600 group-hover:text-blue-900" />
              <span className="absolute top-1.5 right-1.5 bg-blue-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                2
              </span>
            </button>
          </div>

          <div className="h-[24px] w-[1px] bg-gray-200"></div>

          {/* Profile Quick Details */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col text-right leading-none">
              <span className="text-xs font-bold text-gray-900">{loading ? "Loading..." : profile.name}</span>
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mt-1">Ward {profile.wardNumber}</span>
            </div>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-blue-900/10 shadow-sm bg-gray-50 flex items-center justify-center">
              {profile.imageUrl ? (
                <img
                  src={profile.imageUrl}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-blue-900 font-black text-sm uppercase">
                  {profile.name?.charAt(0) || "N"}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;