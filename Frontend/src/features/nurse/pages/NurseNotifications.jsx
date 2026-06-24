import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import { Bell, RefreshCw } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  useEffect(() => { fetchNotifications(); }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/notifications`, { headers });
      const mapped = response.data.map(n => ({
        id: n.id,
        type: n.type || "System Alert",
        detail: n.detail || "",
        time: n.createdAt ? new Date(n.createdAt).toLocaleString() : "N/A",
        isRead: n.isRead || false,
        isCritical: n.isCritical || false,
      }));
      setNotifications(mapped);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => ({
    all: notifications.length,
    unread: notifications.filter(n => !n.isRead).length,
    critical: notifications.filter(n => n.isCritical).length
  }), [notifications]);

  const filteredList = useMemo(() => {
    if (filter === "unread") return notifications.filter(n => !n.isRead);
    if (filter === "critical") return notifications.filter(n => n.isCritical);
    return notifications;
  }, [notifications, filter]);

  const toggleReadStatus = async (id) => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.put(`${API_BASE_URL}/api/nurse/notifications/${id}/read`, {}, { headers });
      setNotifications(prev => prev.map(n =>
        n.id === id ? { ...n, isRead: response.data.isRead } : n
      ));
    } catch (error) {
      console.error("Error toggling read status:", error);
      setNotifications(prev => prev.map(n =>
        n.id === id ? { ...n, isRead: !n.isRead } : n
      ));
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Notifications</h1>
            <p className="text-sm text-gray-500 mt-1">View system alerts, critical warnings, and read/unread statuses.</p>
          </div>
          <button onClick={fetchNotifications} className="px-5 py-2.5 rounded-[10px] bg-[#061E8A] text-white text-sm font-semibold hover:bg-[#04155f] transition-colors shadow-sm flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "All", value: summary.all, key: "all", color: "text-[#061E8A]", bg: "bg-[#E8EDFF]" },
              { label: "Unread", value: summary.unread, key: "unread", color: "text-amber-600", bg: "bg-amber-50" },
              { label: "Critical", value: summary.critical, key: "critical", color: "text-red-600", bg: "bg-red-50" },
            ].map((card) => (
              <button
                key={card.key}
                onClick={() => setFilter(card.key)}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200
                  ${filter === card.key
                    ? "border-[#061E8A] bg-[#F0F3FF] shadow-sm ring-1 ring-[#061E8A]/20"
                    : "border-gray-100 hover:border-gray-200 hover:shadow-sm"
                  }`}
              >
                <div className={`w-12 h-12 rounded-xl ${card.bg} ${card.color} flex items-center justify-center text-xl font-bold`}>
                  {card.value}
                </div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{card.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Notification Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-[#F5F8FF] px-6 py-4 grid grid-cols-[120px_1fr_160px_80px_100px] gap-4 text-[10px] font-black text-[#061E8A] uppercase tracking-widest items-center border-b border-gray-100">
            <div>Type</div>
            <div>Details</div>
            <div>Time</div>
            <div className="text-center">Status</div>
            <div className="text-center">Action</div>
          </div>

          {/* Body */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Loading...</p>
            </div>
          ) : filteredList.length > 0 ? (
            <div>
              {filteredList.map((note) => (
                <div
                  key={note.id}
                  className={`px-6 py-4 grid grid-cols-[120px_1fr_160px_80px_100px] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition-colors text-sm
                    ${note.isRead ? "text-gray-400" : "text-gray-800"}
                    ${note.isCritical && !note.isRead ? "border-l-4 border-l-red-500" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${note.isCritical ? "bg-red-500" : "bg-[#061E8A]"}`}></span>
                    <span className={`font-bold text-xs ${note.isRead ? "text-gray-400" : "text-gray-800"}`}>{note.type}</span>
                  </div>
                  <div className={`text-xs leading-relaxed truncate ${note.isRead ? "" : "font-medium text-gray-700"}`}>
                    {note.detail}
                  </div>
                  <div className="text-[10px] text-gray-400 font-medium">{note.time}</div>
                  <div className="text-center">
                    {note.isRead ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">Read</span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">Unread</span>
                    )}
                  </div>
                  <div className="text-center">
                    <button
                      onClick={() => toggleReadStatus(note.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all
                        ${note.isRead
                          ? "bg-[#061E8A] text-white shadow-sm hover:bg-[#04155f]"
                          : "bg-[#F0F3FF] text-[#061E8A] hover:bg-[#E8EDFF]"
                        }`}
                    >
                      {note.isRead ? "Unread" : "Mark Read"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400 font-medium text-sm">
              No notifications found.
            </div>
          )}
        </div>
      </div>
    </NurseLayout>
  );
}
