import React, { useState, useEffect } from "react";
import { Bell, Search, MessageSquare, LogOut, ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";
import { logout } from "../../auth/services/authService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import nurseService, { getNurseNotifications } from "../../../services/nurseService";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const { profile, loading } = useNurseProfile();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const getSession = () => {
    return JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  };

  const fetchNotifications = async () => {
    try {
      const session = getSession();
      const nurseId = session?.username || '';
      if (!nurseId) return;
      const response = await getNurseNotifications(nurseId);
      setNotifications(response.data || []);
    } catch (e) {
      console.error("Error fetching notifications in navbar:", e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    
    // Listen for custom event to trigger immediate refresh
    const handleSync = () => fetchNotifications();
    window.addEventListener("nurse_notifications_updated", handleSync);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("nurse_notifications_updated", handleSync);
    };
  }, [profile.nurseId]);

  const unreadNotifications = notifications.filter(n => !n.isRead);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50 font-['Poppins',sans-serif]">
      <div className="flex items-center justify-between w-full">
        {/* Brand Logo and Back Button */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/nurse')}>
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
          
          {/* Global Navigation Buttons */}
          {location.pathname !== '/nurse' && (
            <div className="hidden sm:flex items-center gap-2 ml-4">
              <button 
                onClick={() => navigate(-1)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                title="Go Back"
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button 
                onClick={() => navigate(1)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                title="Go Forward"
              >
                Forward <ArrowRight size={16} />
              </button>
            </div>
          )}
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
              placeholder="Search records..."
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
                {unreadNotifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40 dropdown-overlay" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                      <span className="text-xs font-black text-blue-950 uppercase tracking-wider">Alerts & Messages</span>
                      {unreadNotifications.length > 0 && (
                        <span className="text-[9px] font-black text-red-500 bg-red-50 px-2 py-0.5 rounded uppercase">
                          {unreadNotifications.length} Unread
                        </span>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                      {unreadNotifications.length > 0 ? (
                        unreadNotifications.map((notif) => (
                          <div 
                            key={notif.id}
                            className="p-4 hover:bg-blue-50/20 transition-colors flex gap-3 items-start"
                          >
                            <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-900 leading-snug mb-1">{notif.title || "System Alert"}</p>
                              <p className="text-[11px] font-medium text-gray-600 whitespace-pre-line leading-relaxed">{notif.detail || notif.message}</p>
                              <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest mt-1.5 block">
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
                    <div className="p-3 border-t border-gray-50 bg-[#F8FAFC] flex justify-center">
                      <button
                        onClick={() => {
                          setShowNotifications(false);
                          navigate("/nurse/notifications");
                        }}
                        className="text-[10px] font-bold text-[#061E8A] hover:underline uppercase tracking-wider"
                      >
                        View All Notifications
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Profile Quick Details - Avatar Only */}
          <div className="flex items-center gap-3">
            <div 
              onClick={() => navigate('/nurse/settings')}
              className="h-10 w-10 rounded-full overflow-hidden border-2 border-blue-900/10 shadow-sm bg-gray-50 flex items-center justify-center cursor-pointer hover:border-blue-950/30 transition-colors"
            >
              <img
                src={profile.imageUrl || "https://images.unsplash.com/photo-1594824813573-246434e33963?w=200&h=200&fit=crop"}
                alt="Profile"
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