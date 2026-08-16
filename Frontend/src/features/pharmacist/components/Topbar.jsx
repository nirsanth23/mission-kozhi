import React, { useState, useEffect, useMemo, useRef } from "react";
import { Bell, Search, MessageSquare, LogOut, Settings, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useHospitalLogo } from "../../../hooks/useHospitalLogo";
import usePharmacistProfile from "../hooks/usePharmacistProfile";
import { logout } from "../../auth/services/authService";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import usePharmacistPreferences from "../hooks/usePharmacistPreferences.js";
import useReadNotifications from "../hooks/useReadNotifications.js";
import {
  buildPharmacistNotifications,
  sortNotificationsByCriticalThenLatest,
} from "../utils/notificationUtils.js";

export default function Topbar() {
  const navigate = useNavigate();
  const { logo: hospitalLogo, name: hospitalName } = useHospitalLogo();
  const { profile } = usePharmacistProfile();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchContainerRef = useRef(null);
  const inputRef = useRef(null);

  const { medicines, suppliers } = useMedicines();
  const { pendingPrescriptions, patientHistory } = usePrescription();
  const { preferences } = usePharmacistPreferences();

  // Compute filtered search results
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length < 2) return { prescriptions: [], medicines: [], suppliers: [] };

    // Search pending prescriptions and patient history
    const matchingPending = (pendingPrescriptions || []).filter(p =>
      p.patientName?.toLowerCase().includes(query) ||
      p.pid?.toLowerCase().includes(query) ||
      p.doctorName?.toLowerCase().includes(query) ||
      p.transactionId?.toLowerCase().includes(query) ||
      String(p.dbId).includes(query)
    );

    const matchingHistory = (patientHistory || []).filter(p =>
      p.patientName?.toLowerCase().includes(query) ||
      p.pid?.toLowerCase().includes(query) ||
      p.doctorName?.toLowerCase().includes(query) ||
      p.transactionId?.toLowerCase().includes(query) ||
      String(p.dbId).includes(query)
    );

    // Combine them, marking status/type
    const prescriptions = [
      ...matchingPending.map(p => ({ ...p, isPending: true })),
      ...matchingHistory.map(p => ({ ...p, isPending: false }))
    ].slice(0, 5); // Limit to top 5

    // Search medicines
    const matchingMedicines = (medicines || []).filter(m =>
      m.name?.toLowerCase().includes(query) ||
      m.group?.toLowerCase().includes(query) ||
      m.sku?.toLowerCase().includes(query) ||
      m.manufacturer?.toLowerCase().includes(query) ||
      m.dosageForm?.toLowerCase().includes(query) ||
      String(m.id).includes(query)
    ).slice(0, 5);

    // Search suppliers
    const matchingSuppliers = (suppliers || []).filter(s =>
      s.name?.toLowerCase().includes(query) ||
      s.contactPerson?.toLowerCase().includes(query) ||
      s.email?.toLowerCase().includes(query) ||
      s.phone?.toLowerCase().includes(query)
    ).slice(0, 5);

    return { prescriptions, medicines: matchingMedicines, suppliers: matchingSuppliers };
  }, [searchQuery, pendingPrescriptions, patientHistory, medicines, suppliers]);

  const flatResults = useMemo(() => {
    const list = [];
    (searchResults.prescriptions || []).forEach(p => {
      list.push({ type: 'prescription', id: `p-${p.dbId}-${p.isPending ? 'pending' : 'history'}`, data: p });
    });
    (searchResults.medicines || []).forEach(m => {
      list.push({ type: 'medicine', id: `m-${m.id}`, data: m });
    });
    (searchResults.suppliers || []).forEach(s => {
      list.push({ type: 'supplier', id: `s-${s.id}`, data: s });
    });
    return list;
  }, [searchResults]);

  const handleSelectResult = (item) => {
    setShowSearchResults(false);
    setSearchQuery("");
    setActiveIndex(-1);
    if (item.type === 'prescription') {
      if (item.data.isPending) {
        navigate(`/prescription/${item.data.pid}`);
      } else {
        navigate(`/transactions/${item.data.dbId}`);
      }
    } else if (item.type === 'medicine') {
      navigate(`/medicines/${item.data.id}`);
    } else if (item.type === 'supplier') {
      navigate(`/inventory/suppliers`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < flatResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < flatResults.length) {
        handleSelectResult(flatResults[activeIndex]);
      } else if (flatResults.length > 0) {
        handleSelectResult(flatResults[0]);
      }
    } else if (e.key === "Escape") {
      setShowSearchResults(false);
      inputRef.current?.blur();
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowSearchResults(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setActiveIndex(-1);
  }, [searchQuery]);

  const hasResults = useMemo(() => {
    return (
      searchResults.prescriptions.length > 0 ||
      searchResults.medicines.length > 0 ||
      searchResults.suppliers.length > 0
    );
  }, [searchResults]);

  const notifications = useMemo(
    () =>
      sortNotificationsByCriticalThenLatest(
        buildPharmacistNotifications(medicines, {
          notifStockAlerts: preferences.notifStockAlerts,
          notifPrescriptionQueue: preferences.notifPrescriptionQueue,
          pendingCount: pendingPrescriptions.length,
        })
      ),
    [medicines, pendingPrescriptions.length, preferences]
  );

  const { readNotificationIds, markAsRead } = useReadNotifications(notifications);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
    [notifications, readNotificationIds]
  );

  const handleLogout = async () => {
    await logout();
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
        <div ref={searchContainerRef} className="flex-1 max-w-xl mx-12 relative">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#061E8A] transition-colors"
              size={18}
            />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search prescriptions, medicines, suppliers..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(true);
              }}
              onFocus={() => setShowSearchResults(true)}
              onKeyDown={handleKeyDown}
              className="w-full bg-[#F3F7FA] border-none rounded-full py-2.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-[#061E8A]/10 transition-all outline-none text-gray-700"
            />
          </div>

          {/* Search Results Popover */}
          {showSearchResults && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 p-4 max-h-[450px] overflow-y-auto text-left animate-in fade-in slide-in-from-top-2 duration-200">
              {!hasResults ? (
                <div className="py-8 text-center text-gray-400 text-xs font-semibold">
                  No matching results found for "{searchQuery}"
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Prescriptions Category */}
                  {searchResults.prescriptions.length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Prescriptions</h4>
                      <div className="space-y-1.5">
                        {searchResults.prescriptions.map((p, pIdx) => {
                          const flatIndex = pIdx;
                          return (
                            <button
                              key={`p-${p.dbId}-${p.isPending ? 'pending' : 'history'}`}
                              onClick={() => handleSelectResult({ type: 'prescription', data: p })}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-colors text-left group cursor-pointer border ${
                                flatIndex === activeIndex
                                  ? "bg-slate-50 border-slate-200"
                                  : "hover:bg-slate-50 border-transparent hover:border-slate-150"
                              }`}
                            >
                              <div>
                                <p className={`text-xs font-bold ${flatIndex === activeIndex ? "text-[#061E8A]" : "text-slate-800"} group-hover:text-[#061E8A]`}>
                                  {p.patientName}
                                </p>
                                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                  Patient ID: {p.pid} • Doctor: {p.doctorName}
                                </p>
                              </div>
                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                                p.isPending 
                                  ? "bg-orange-50 text-orange-600" 
                                  : "bg-emerald-50 text-emerald-600"
                              }`}>
                                {p.isPending ? "Pending" : "Dispensed"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Medicines Category */}
                  {searchResults.medicines.length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Medicines</h4>
                      <div className="space-y-1.5">
                        {searchResults.medicines.map((m, mIdx) => {
                          const flatIndex = searchResults.prescriptions.length + mIdx;
                          return (
                            <button
                              key={`m-${m.id}`}
                              onClick={() => handleSelectResult({ type: 'medicine', data: m })}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-colors text-left group cursor-pointer border ${
                                flatIndex === activeIndex
                                  ? "bg-slate-50 border-slate-200"
                                  : "hover:bg-slate-50 border-transparent hover:border-slate-150"
                              }`}
                            >
                              <div>
                                <p className={`text-xs font-bold ${flatIndex === activeIndex ? "text-[#061E8A]" : "text-slate-800"} group-hover:text-[#061E8A]`}>
                                  {m.name}
                                </p>
                                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                  ID: {m.sku || `SKU-${m.id}`} • Group: {m.group || "-"}
                                </p>
                              </div>
                              <span className="text-[9px] font-black px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full uppercase">
                                {m.dosageForm || "Drug"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Suppliers Category */}
                  {searchResults.suppliers.length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Suppliers</h4>
                      <div className="space-y-1.5">
                        {searchResults.suppliers.map((s, sIdx) => {
                          const flatIndex = searchResults.prescriptions.length + searchResults.medicines.length + sIdx;
                          return (
                            <button
                              key={`s-${s.id}`}
                              onClick={() => handleSelectResult({ type: 'supplier', data: s })}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-colors text-left group cursor-pointer border ${
                                flatIndex === activeIndex
                                  ? "bg-slate-50 border-slate-200"
                                  : "hover:bg-slate-50 border-transparent hover:border-slate-150"
                              }`}
                            >
                              <div>
                                <p className={`text-xs font-bold ${flatIndex === activeIndex ? "text-[#061E8A]" : "text-slate-800"} group-hover:text-[#061E8A]`}>
                                  {s.name}
                                </p>
                                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                                  Contact: {s.contactPerson || "-"} • Email: {s.email || "-"}
                                </p>
                              </div>
                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                                s.status === "Active" 
                                  ? "bg-emerald-50 text-emerald-600" 
                                  : "bg-slate-100 text-slate-500"
                              }`}>
                                {s.status || "Active"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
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
                className="relative p-2.5 hover:bg-gray-100 rounded-full transition-colors group cursor-pointer"
              >
                <Bell size={20} className={showNotifications ? "text-[#061E8A]" : "group-hover:text-[#061E8A]"} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 bg-red-500 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown Popover */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40 dropdown-overlay" onClick={() => setShowNotifications(false)}></div>
                  
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-white text-left">
                      <span className="text-xs font-black text-[#061E8A] uppercase tracking-wider">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase">
                          {unreadCount} Active
                        </span>
                      )}
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50 text-left">
                      {notifications.length > 0 ? (
                        notifications.map((notif) => {
                          const isRead = readNotificationIds.includes(notif.id);
                          return (
                            <div 
                              key={notif.id} 
                              onClick={() => {
                                markAsRead(notif.id);
                                setShowNotifications(false);
                                if (notif.route) navigate(notif.route);
                              }}
                              className={`p-4 hover:bg-blue-50/30 transition-colors cursor-pointer flex gap-3 items-start ${
                                isRead ? "opacity-60" : ""
                              }`}
                            >
                              <div className={`w-1 h-8 rounded-full flex-shrink-0 mt-0.5 ${
                                isRead
                                  ? 'bg-gray-200'
                                  : notif.severity === 'critical' 
                                    ? 'bg-red-500' 
                                    : notif.severity === 'warning' 
                                      ? 'bg-orange-500' 
                                      : 'bg-blue-500'
                              }`}></div>
                              
                              <div className="flex-1 min-w-0">
                                <p className={`text-[11px] font-extrabold leading-tight truncate ${isRead ? "text-slate-600" : "text-slate-950"}`}>{notif.title}</p>
                                <p className={`text-[10px] font-semibold mt-0.5 leading-snug ${isRead ? "text-slate-500" : "text-slate-800"}`}>{notif.message}</p>
                                <span className={`text-[8px] font-extrabold uppercase tracking-widest mt-1 block ${isRead ? "text-slate-400" : "text-slate-500"}`}>
                                  {notif.firstSeenAt ? formatTimeAgo(new Date(notif.firstSeenAt)) : "Just now"}
                                </span>
                              </div>
                            </div>
                          );
                        })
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
              <MessageSquare size={20} className="group-hover:text-[#061E8A]" />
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
              <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-[#061E8A]/10 group-hover:border-[#061E8A]/30 transition-all shadow-sm">
                <img
                  src={profile.profilePicture || "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop"}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            
            {showProfileDropdown && (
              <>
                <div className="fixed inset-0 z-40 dropdown-overlay" onClick={() => setShowProfileDropdown(false)}></div>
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