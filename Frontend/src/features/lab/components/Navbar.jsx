import React, { useState, useEffect } from "react";
import { Bell, Search, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getLabProfile, getLabRequests, getInventoryAlerts, getMyNotifications, markNotificationRead, getUnreadMessageCount } from "../services/labService";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";

const Navbar = () => {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const [profile, setProfile] = useState({
    name: "Loading...",
    profilePic: null
  });
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const fetchUnreadMessages = async () => {
    try {
      const data = await getUnreadMessageCount();
      setUnreadMessages(data.count || 0);
    } catch (e) {
      // Silently ignore — messaging may not be set up yet
      setUnreadMessages(0);
    }
  };

  const fetchProfile = async () => {
    try {
      const data = await getLabProfile();
      setProfile(data);
    } catch (error) {
      console.error("Error fetching profile for navbar:", error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const [requests, alertsRes, myNotifsRes] = await Promise.all([
        getLabRequests(),
        getInventoryAlerts(),
        getMyNotifications().catch(() => []) // Catch error if endpoint not ready
      ]);

      const list = [];

      // 0. Add duty schedule notifications
      const myNotifs = Array.isArray(myNotifsRes) ? myNotifsRes : [];
      myNotifs.forEach(notif => {
        if (!notif.isRead) {
          list.push({
            id: `duty-${notif.id}`,
            dbId: notif.id,
            type: notif.type || 'duty_schedule',
            title: notif.title,
            message: notif.message,
            time: new Date(notif.createdAt || Date.now()),
            priority: notif.isCritical ? 'critical' : 'normal',
            itemId: notif.scheduleHash
          });
        }
      });

      // 1. Add newly incoming lab requests (status = SENT_TO_LAB)
      const newRequests = requests.filter(req => req.status === 'SENT_TO_LAB' && !req.assignedTo);
      newRequests.forEach(req => {
        list.push({
          id: `req-${req.itemId}`,
          type: 'new_request',
          title: 'New Lab Request',
          message: `${req.testName} ordered for Patient ${req.patientId}`,
          time: new Date(req.orderedAt || Date.now()),
          priority: req.priority === 'high' ? 'critical' : 'normal',
          itemId: req.itemId
        });
      });

      // 2. Add inventory alerts
      const activeAlerts = alertsRes.data || [];
      activeAlerts.forEach(alert => {
        const isCritical = alert.alertType === 'CRITICAL' || (alert.alertMessage && alert.alertMessage.toUpperCase().includes('CRITICAL'));
        list.push({
          id: `alert-${alert.id}`,
          type: 'inventory_alert',
          title: 'Stock Alert',
          message: `${alert.itemName}: ${alert.alertMessage}`,
          time: new Date(alert.createdAt || Date.now()),
          priority: isCritical ? 'critical' : 'warning',
          alertId: alert.id
        });
      });

      // Sort by time (newest first)
      list.sort((a, b) => b.time - a.time);

      setNotifications(list);
    } catch (e) {
      console.error("Error fetching notifications for navbar:", e);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchNotifications();
    fetchUnreadMessages();

    const interval = setInterval(() => {
      fetchNotifications();
      fetchUnreadMessages();
    }, 15000);
    window.addEventListener('labProfileUpdated', fetchProfile);
    window.addEventListener('labDataUpdated', fetchNotifications);

    return () => {
      clearInterval(interval);
      window.removeEventListener('labProfileUpdated', fetchProfile);
      window.removeEventListener('labDataUpdated', fetchNotifications);
    };
  }, []);

  const formatTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  const handleNotificationClick = async (notif) => {
    setShowNotifications(false);
    if (notif.dbId) {
      try {
        await markNotificationRead(notif.dbId);
        fetchNotifications();
      } catch (err) {
        console.error("Failed to mark notification as read", err);
      }
    }
    
    if (notif.type === 'new_request') {
      navigate(`/lab/requests/${notif.itemId}`);
    } else if (notif.type === 'inventory_alert') {
      navigate('/lab/inventory');
    } else if (notif.type === 'correction' && notif.itemId) {
      navigate(`/lab/upload/${notif.itemId}`);
    }
  };

  return (
    <nav className="bg-white border-b border-gray-100 px-8 py-1 no-print shadow-sm sticky top-0 z-50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/lab/dashboard')}>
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

        {/* Search Bar */}
        <div className="flex-1 max-w-xl mx-12">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#061E8A] transition-colors"
              size={18}
            />
            <input
              type="text"
              placeholder="Search patients, appointments, doctors..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#061E8A]/10 transition-all outline-none text-gray-700"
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
                className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group"
              >
                <Bell size={20} className={showNotifications ? "text-[#061E8A]" : "group-hover:text-[#061E8A]"} />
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
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-white">
                      <span className="text-xs font-black text-[#061E8A] uppercase tracking-wider">Notifications</span>
                      {notifications.length > 0 && (
                        <span className="text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase">
                          {notifications.length} Active
                        </span>
                      )}
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            onClick={() => handleNotificationClick(notif)}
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
                              <p className="text-[10px] text-gray-400 font-medium mt-0.5 leading-snug whitespace-pre-wrap">{notif.message}</p>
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

            {/* Message Square (Placeholder for now) */}
            <button
              onClick={() => navigate('/lab/messages')}
              className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group"
            >
              <MessageSquare size={20} className="group-hover:text-[#061E8A]" />
              {unreadMessages > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </button>
          </div>

          {/* Profile Section */}
          <div className="flex items-center cursor-pointer group" onClick={() => navigate('/lab/settings')}>
            <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#061E8A]/10 group-hover:border-[#061E8A]/30 transition-all shadow-sm">
              <img
                src={profile.profilePic || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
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

