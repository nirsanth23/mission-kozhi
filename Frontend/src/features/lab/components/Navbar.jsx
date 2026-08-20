import React, { useState, useEffect, useRef } from "react";
import customSwal from "../../../utils/customSwal";
import { Bell, Search, MessageSquare, X, Package, Activity, Compass } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getLabProfile, getLabRequests, getInventoryAlerts, getMyNotifications, markNotificationRead, getUnreadMessageCount, getInventoryItems } from "../services/labService";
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

  // Search suggestions states
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [allRequests, setAllRequests] = useState([]);
  const [allInventory, setAllInventory] = useState([]);
  const [filteredSuggestions, setFilteredSuggestions] = useState({ requests: [], inventory: [], routes: [] });
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const searchRef = useRef(null);
  const alertedRequestsRef = useRef(new Set());
  const dismissedNotifsRef = useRef(new Set(JSON.parse(localStorage.getItem('lab_dismissed_notifs') || '[]')));

  const staticRoutes = [
    { label: "Dashboard", path: "/lab/dashboard", description: "View key statistics and activity log" },
    { label: "Test Orders Queue", path: "/lab/tests", description: "Manage pending, processing, and completed tests" },
    { label: "Sample Collection Queue", path: "/lab/sample-collection", description: "Record barcode label and collect specimens" },
    { label: "Test Processing Queue", path: "/lab/test-processing", description: "Send sample to machine and track status" },
    { label: "Report Entry (Upload)", path: "/lab/upload", description: "Enter numerical results or upload documentation" },
    { label: "Reports Archive", path: "/lab/reports-archive", description: "Search released historical lab reports" },
    { label: "Lab Services / Availability", path: "/lab/availability", description: "Toggle test active status" },
    { label: "Inventory Management", path: "/lab/inventory", description: "Manage reagents, log wastage, check low stock alerts" },
    { label: "Messages / Inbox", path: "/lab/messages", description: "Communicate with doctors and colleagues" },
    { label: "Account Settings", path: "/lab/settings", description: "Manage profile, passwords, signature" }
  ];

  const prefetchSearchData = async () => {
    try {
      const [requestsData, inventoryRes] = await Promise.all([
        getLabRequests().catch(() => []),
        getInventoryItems().catch(() => ({ data: [] }))
      ]);
      setAllRequests(Array.isArray(requestsData) ? requestsData : []);
      setAllInventory(Array.isArray(inventoryRes.data) ? inventoryRes.data : []);
    } catch (e) {
      console.error("Error prefetching search data:", e);
    }
  };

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

      const newHighPriority = newRequests.filter(req => req.priority === 'high' && !alertedRequestsRef.current.has(req.itemId));
      if (newHighPriority.length > 0) {
        newHighPriority.forEach(req => {
          alertedRequestsRef.current.add(req.itemId);
          customSwal.fire({
            icon: 'warning',
            title: 'EMERGENCY LAB REQUEST',
            html: `A new emergency test (<b>${req.testName}</b>) has been ordered for patient <b>${req.patientName || req.patientId}</b>.<br><br>Please process immediately.`,
            confirmButtonText: 'Acknowledge',
            confirmButtonColor: '#dc2626',
            allowOutsideClick: false,
          });
        });
      }

      newRequests.forEach(req => {
        list.push({
          id: `req-${req.itemId}`,
          type: 'new_request',
          title: req.priority === 'high' ? 'Emergency Lab Request' : 'New Lab Request',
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

      setNotifications(list.filter(n => !dismissedNotifsRef.current.has(n.id)));
    } catch (e) {
      console.error("Error fetching notifications for navbar:", e);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchNotifications();
    fetchUnreadMessages();
    prefetchSearchData();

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

  // Update suggestions on search input change
  useEffect(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) {
      setFilteredSuggestions({ requests: [], inventory: [], routes: [] });
      setActiveSuggestionIndex(-1);
      return;
    }

    const reqMatches = allRequests.filter(req =>
      (req.patientName && req.patientName.toLowerCase().includes(q)) ||
      (req.patientId && req.patientId.toLowerCase().includes(q)) ||
      (req.testName && req.testName.toLowerCase().includes(q)) ||
      (req.testCode && req.testCode.toLowerCase().includes(q)) ||
      (req.barcode && req.barcode.toLowerCase().includes(q))
    ).slice(0, 4);

    const invMatches = allInventory.filter(item =>
      (item.itemName && item.itemName.toLowerCase().includes(q)) ||
      (item.itemCode && item.itemCode.toLowerCase().includes(q)) ||
      (item.barcode && item.barcode.toLowerCase().includes(q))
    ).slice(0, 4);

    const routeMatches = staticRoutes.filter(route =>
      route.label.toLowerCase().includes(q) ||
      route.description.toLowerCase().includes(q)
    ).slice(0, 4);

    setFilteredSuggestions({
      requests: reqMatches,
      inventory: invMatches,
      routes: routeMatches
    });
    setActiveSuggestionIndex(-1);
  }, [searchQuery, allRequests, allInventory]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Flattened structure for linear keyboard navigation
  const getFlatSuggestions = () => {
    const flat = [];
    filteredSuggestions.routes.forEach(item => {
      flat.push({ type: 'route', ...item });
    });
    filteredSuggestions.requests.forEach(item => {
      flat.push({ type: 'request', ...item });
    });
    filteredSuggestions.inventory.forEach(item => {
      flat.push({ type: 'inventory', ...item });
    });
    return flat;
  };

  const getAbsoluteIndex = (type, itemIndex) => {
    if (type === 'route') return itemIndex;
    if (type === 'request') return filteredSuggestions.routes.length + itemIndex;
    if (type === 'inventory') return filteredSuggestions.routes.length + filteredSuggestions.requests.length + itemIndex;
    return -1;
  };

  const handleSelectSuggestion = (item) => {
    setShowDropdown(false);
    setSearchQuery("");
    setActiveSuggestionIndex(-1);

    if (item.type === 'route') {
      navigate(item.path);
    } else if (item.type === 'request') {
      if (item.status === 'SENT_TO_LAB') {
        navigate(`/lab/sample-collection/${item.itemId}`);
      } else if (item.status === 'PROCESSING') {
        navigate(`/lab/upload/${item.itemId}`);
      } else {
        navigate(`/lab/requests/${item.itemId}`);
      }
    } else if (item.type === 'inventory') {
      navigate('/lab/inventory');
    }
  };

  const handleKeyDown = (e) => {
    const flat = getFlatSuggestions();
    if (!flat.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setShowDropdown(true);
      setActiveSuggestionIndex(prev => (prev + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setShowDropdown(true);
      setActiveSuggestionIndex(prev => (prev - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      if (activeSuggestionIndex >= 0 && activeSuggestionIndex < flat.length) {
        e.preventDefault();
        handleSelectSuggestion(flat[activeSuggestionIndex]);
      }
    } else if (e.key === "Escape") {
      setShowDropdown(false);
      setActiveSuggestionIndex(-1);
    }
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
        <div className="flex-1 max-w-xl mx-12 relative" ref={searchRef}>
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#061E8A] transition-colors"
              size={18}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => {
                prefetchSearchData();
                setShowDropdown(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search patients, tests, inventory, barcode..."
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-10 text-sm focus:ring-2 focus:ring-[#061E8A]/10 transition-all outline-none text-gray-700 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setShowDropdown(false);
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Search Suggestions Dropdown */}
          {showDropdown && (searchQuery.trim().length > 0 || staticRoutes.length > 0) && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[100] max-h-[480px] overflow-y-auto divide-y divide-gray-100 animate-in fade-in slide-in-from-top-2 duration-200">

              {/* Shortcuts (Shown initially or matching search) */}
              {((searchQuery.trim() === "" ? staticRoutes : filteredSuggestions.routes).length > 0) && (
                <div className="p-3">
                  <div className="px-3 py-1.5 text-[10px] font-black text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                    <Compass size={12} />
                    <span>Quick Shortcuts</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {(searchQuery.trim() === "" ? staticRoutes : filteredSuggestions.routes).map((route, i) => {
                      const isSelected = searchQuery.trim() !== "" && activeSuggestionIndex === getAbsoluteIndex('route', i);
                      return (
                        <button
                          key={route.path}
                          onClick={() => handleSelectSuggestion({ type: 'route', ...route })}
                          className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between group ${isSelected ? "bg-blue-50/80 text-[#061E8A]" : "hover:bg-gray-50 text-gray-700"
                            }`}
                        >
                          <div>
                            <p className="text-xs font-bold leading-snug">{route.label}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{route.description}</p>
                          </div>
                          <span className="text-[10px] font-medium text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">Jump ↵</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Requests (Only if searching) */}
              {searchQuery.trim() !== "" && filteredSuggestions.requests.length > 0 && (
                <div className="p-3">
                  <div className="px-3 py-1.5 text-[10px] font-black text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                    <Activity size={12} />
                    <span>Matching Test Requests</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {filteredSuggestions.requests.map((req, i) => {
                      const isSelected = activeSuggestionIndex === getAbsoluteIndex('request', i);
                      return (
                        <button
                          key={req.itemId}
                          onClick={() => handleSelectSuggestion({ type: 'request', ...req })}
                          className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between group ${isSelected ? "bg-blue-50/80 text-[#061E8A]" : "hover:bg-gray-50 text-gray-700"
                            }`}
                        >
                          <div>
                            <p className="text-xs font-bold leading-snug">
                              {req.patientName} <span className="text-gray-400 font-normal">({req.testName})</span>
                            </p>
                            <p className="text-[10px] text-gray-400 mt-0.5 flex gap-2 items-center">
                              <span>ID: {req.patientId}</span>
                              <span>•</span>
                              <span>Barcode: {req.barcode || "N/A"}</span>
                            </p>
                          </div>
                          <span className="text-[9px] font-black px-2 py-0.5 rounded bg-blue-50 text-[#061E8A] uppercase tracking-wider">
                            {req.status.replace(/_/g, " ")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Inventory (Only if searching) */}
              {searchQuery.trim() !== "" && filteredSuggestions.inventory.length > 0 && (
                <div className="p-3">
                  <div className="px-3 py-1.5 text-[10px] font-black text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                    <Package size={12} />
                    <span>Matching Inventory</span>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {filteredSuggestions.inventory.map((item, i) => {
                      const isSelected = activeSuggestionIndex === getAbsoluteIndex('inventory', i);
                      const isLowStock = item.quantity <= (item.minStockLevel || 10);
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelectSuggestion({ type: 'inventory', ...item })}
                          className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between group ${isSelected ? "bg-blue-50/80 text-[#061E8A]" : "hover:bg-gray-50 text-gray-700"
                            }`}
                        >
                          <div>
                            <p className="text-xs font-bold leading-snug">{item.itemName}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              Catalog No: {item.catalogNumber || "N/A"}
                            </p>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isLowStock ? "bg-red-50 text-red-600 border border-red-100" : "bg-gray-50 text-gray-500"
                            }`}>
                            {item.quantity} {item.unit || "units"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {searchQuery.trim() !== "" &&
                filteredSuggestions.routes.length === 0 &&
                filteredSuggestions.requests.length === 0 &&
                filteredSuggestions.inventory.length === 0 && (
                  <div className="py-8 text-center text-gray-400 text-xs font-medium">
                    No matching patients, requests, or items found
                  </div>
                )}
            </div>
          )}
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
                  <div className="fixed inset-0 z-40 dropdown-overlay" onClick={() => setShowNotifications(false)}></div>

                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-white">
                      <span className="text-xs font-black text-[#061E8A] uppercase tracking-wider">Notifications</span>
                      <div className="flex items-center gap-2">
                        {notifications.length > 0 && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                if (notifications.some(n => n.dbId)) {
                                  await markAllNotificationsRead();
                                }
                                notifications.forEach(n => dismissedNotifsRef.current.add(n.id));
                                
                                // Clean up and save only the latest 100 to prevent localstorage bloat
                                const dismissedArr = Array.from(dismissedNotifsRef.current);
                                const trimmedArr = dismissedArr.slice(Math.max(dismissedArr.length - 100, 0));
                                localStorage.setItem('lab_dismissed_notifs', JSON.stringify(trimmedArr));
                                
                                fetchNotifications();
                              } catch (err) {
                                console.error("Failed to mark all as read", err);
                              }
                            }}
                            className="text-[9px] font-bold text-gray-500 hover:text-[#061E8A] uppercase"
                          >
                            Mark All Read
                          </button>
                        )}
                        {notifications.length > 0 && (
                          <span className="text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase">
                            {notifications.length} Active
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className="p-4 hover:bg-blue-50/30 transition-colors cursor-pointer flex gap-3 items-start"
                          >
                            <div className={`w-1 h-8 rounded-full flex-shrink-0 mt-0.5 ${notif.priority === 'critical'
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

          {/* Live Lab Badge */}
          {profile?.assignedLab && (
            <div className="hidden lg:flex items-center gap-2 bg-gradient-to-r from-[#061E8A] to-[#0a2fa8] rounded-xl px-3.5 py-2 shadow-lg shadow-blue-900/20 border border-[#0a2fa8]/80">
              {/* Animated live dot */}
              <span className="relative flex h-2 w-2 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              {/* Beaker icon */}
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 2v17.5c0 1.4-1.1 2.5-2.5 2.5h0c-1.4 0-2.5-1.1-2.5-2.5V2"/>
                <path d="M8.5 2h7"/>
                <path d="M14.5 16h-5a2 2 0 0 0 0 4h5"/>
              </svg>
              <div className="flex flex-col leading-none">
                <span className="text-[8px] font-bold text-white/50 uppercase tracking-widest">Active Lab</span>
                <span className="text-[11px] font-black text-white uppercase tracking-wide whitespace-nowrap">{profile.assignedLab}</span>
              </div>
            </div>
          )}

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

