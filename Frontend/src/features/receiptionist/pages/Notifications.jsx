import React, { useState, useEffect } from "react";
import { 
  Bell, Search, CheckCheck, Trash2, FlaskConical, Clock, 
  Truck, UserX, Info, ArrowRight, CheckCircle2, RefreshCw 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import customSwal from "../../../utils/customSwal.js";
import {
  getReceptionistNotifications,
  markReceptionistNotificationRead,
  markAllReceptionistNotificationsRead,
  deleteReceptionistNotification
} from "../services/receptionistNotificationService";
import { Pagination } from "../../../utils/pagination.jsx";

export default function ReceptionistNotifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const list = await getReceptionistNotifications();
      setNotifications(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error("Failed to load receptionist notifications", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const handleUpdate = () => fetchNotifications();
    window.addEventListener("receptionist_notifications_updated", handleUpdate);
    return () => window.removeEventListener("receptionist_notifications_updated", handleUpdate);
  }, []);

  const handleMarkRead = async (id, link) => {
    try {
      await markReceptionistNotificationRead(id);
      fetchNotifications();
      window.dispatchEvent(new Event("receptionist_notifications_updated"));
    } catch (e) {}
    if (link) {
      navigate(link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllReceptionistNotificationsRead();
      customSwal.success("All notifications marked as read");
      fetchNotifications();
      window.dispatchEvent(new Event("receptionist_notifications_updated"));
    } catch (e) {
      customSwal.error("Failed to mark all as read");
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteReceptionistNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      customSwal.success("Notification deleted");
      window.dispatchEvent(new Event("receptionist_notifications_updated"));
    } catch (e) {
      customSwal.error("Failed to delete notification");
    }
  };

  const filteredNotifications = notifications.filter(n => {
    const isUnread = !n.read && !n.isRead;
    if (activeFilter === "UNREAD" && !isUnread) return false;
    if (activeFilter === "LAB" && n.type !== "LAB_REQUEST") return false;
    if (activeFilter === "SCHEDULE" && n.type !== "DOCTOR_SCHEDULE") return false;
    if (activeFilter === "AMBULANCE" && n.type !== "AMBULANCE_VEHICLE" && n.type !== "AMBULANCE_DRIVER") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (n.title || "").toLowerCase().includes(q);
      const matchMsg = (n.message || "").toLowerCase().includes(q);
      return matchTitle || matchMsg;
    }
    return true;
  });

  const totalItems = filteredNotifications.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const paginatedList = filteredNotifications.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getNotifIcon = (type) => {
    switch (type) {
      case "LAB_REQUEST":
        return <div className="p-3 rounded-2xl bg-purple-50 text-purple-600 shrink-0"><FlaskConical size={20} /></div>;
      case "DOCTOR_SCHEDULE":
        return <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 shrink-0"><Clock size={20} /></div>;
      case "AMBULANCE_VEHICLE":
        return <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 shrink-0"><Truck size={20} /></div>;
      case "AMBULANCE_DRIVER":
        return <div className="p-3 rounded-2xl bg-orange-50 text-orange-600 shrink-0"><UserX size={20} /></div>;
      default:
        return <div className="p-3 rounded-2xl bg-blue-50 text-[#061E8A] shrink-0"><Info size={20} /></div>;
    }
  };

  const getBadgeLabel = (type) => {
    switch (type) {
      case "LAB_REQUEST":
        return { label: "Lab Test Request", color: "bg-purple-50 text-purple-700 border-purple-200" };
      case "DOCTOR_SCHEDULE":
        return { label: "Doctor Schedule", color: "bg-amber-50 text-amber-700 border-amber-200" };
      case "AMBULANCE_VEHICLE":
        return { label: "Ambulance Vehicle", color: "bg-rose-50 text-rose-700 border-rose-200" };
      case "AMBULANCE_DRIVER":
        return { label: "Ambulance Driver", color: "bg-orange-50 text-orange-700 border-orange-200" };
      default:
        return { label: "Notification", color: "bg-blue-50 text-[#061E8A] border-blue-200" };
    }
  };

  const unreadCount = notifications.filter(n => !n.read && !n.isRead).length;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#061E8A]/10 text-[#061E8A] flex items-center justify-center font-bold">
            <Bell size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#061E8A]">Notifications & Alerts</h1>
            <p className="text-sm text-slate-500 font-medium">
              Real-time alerts for Lab test requests, Doctor schedule updates, and Ambulance availability.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchNotifications}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#061E8A] transition-all cursor-pointer"
            title="Refresh"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md shadow-[#061E8A]/20 hover:bg-[#061E8A]/90 transition-all cursor-pointer"
            >
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: "ALL", label: "All", count: notifications.length },
            { id: "UNREAD", label: "Unread", count: unreadCount },
            { id: "LAB", label: "Lab Orders", count: notifications.filter(n => n.type === "LAB_REQUEST").length },
            { id: "SCHEDULE", label: "Doctor Schedule", count: notifications.filter(n => n.type === "DOCTOR_SCHEDULE").length },
            { id: "AMBULANCE", label: "Ambulance", count: notifications.filter(n => n.type === "AMBULANCE_VEHICLE" || n.type === "AMBULANCE_DRIVER").length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveFilter(tab.id);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                activeFilter === tab.id
                  ? "bg-[#061E8A] text-white shadow-sm"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                activeFilter === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:ring-2 focus:ring-[#061E8A]/10 outline-none text-slate-700"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-16 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-[#061E8A] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : paginatedList.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-slate-50 flex items-center justify-center mx-auto text-slate-400">
              <CheckCircle2 size={28} />
            </div>
            <p className="text-base font-bold text-slate-700">No notifications found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              There are no notifications matching your current filter criteria.
            </p>
          </div>
        ) : (
          paginatedList.map((n) => {
            const isUnread = !n.read && !n.isRead;
            const badge = getBadgeLabel(n.type);
            return (
              <div
                key={n.id}
                onClick={() => handleMarkRead(n.id, n.link)}
                className={`p-5 flex items-start justify-between gap-4 transition-all cursor-pointer group ${
                  isUnread ? "bg-blue-50/30 hover:bg-blue-50/60" : "hover:bg-slate-50/80"
                }`}
              >
                <div className="flex items-start gap-4 min-w-0">
                  {getNotifIcon(n.type)}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.color}`}>
                        {badge.label}
                      </span>
                      <span className="text-xs font-extrabold text-slate-900">
                        {n.title}
                      </span>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-4 pt-1">
                      <span className="text-[11px] font-medium text-slate-400">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                      {n.link && (
                        <span className="text-[11px] font-bold text-[#061E8A] flex items-center gap-1 group-hover:underline">
                          <span>Navigate to page</span>
                          <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleDelete(n.id, e)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                    title="Delete Notification"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalItems > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(newSize) => {
            setItemsPerPage(Number(newSize));
            setCurrentPage(1);
          }}
          pageSizeOptions={[5, 10, 20, 50]}
          itemName="Notifications"
          className="bg-white rounded-2xl border border-slate-200 shadow-sm"
        />
      )}
    </div>
  );
}
