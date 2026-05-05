import { useState, useMemo, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseNotifications() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // WHY: Retrieves real-time alerts (Critical or System) to ensure the nurse is aware of patient issues immediately.
  const fetchNotifications = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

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
    }
  };

  const [filter, setFilter] = useState("all");

  const summary = useMemo(() => ({
    all: notifications.length,
    unread: notifications.filter(n => !n.isRead).length,
    critical: notifications.filter(n => n.isCritical).length
  }), [notifications]);

  // WHY: Filters are used to help nurses quickly identify "Critical" alerts that require immediate clinical action.
  const filteredList = useMemo(() => {
    if (filter === "unread") return notifications.filter(n => !n.isRead);
    if (filter === "critical") return notifications.filter(n => n.isCritical);
    return notifications;
  }, [notifications, filter]);

  const toggleReadStatus = async (id) => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.put(`${API_BASE_URL}/api/nurse/notifications/${id}/read`, {}, { headers });
      
      setNotifications(prev => prev.map(n =>
        n.id === id ? { ...n, isRead: response.data.isRead } : n
      ));
    } catch (error) {
      console.error("Error toggling read status:", error);
      // Fallback to local toggle
      setNotifications(prev => prev.map(n =>
        n.id === id ? { ...n, isRead: !n.isRead } : n
      ));
    }
  };

  return (
    <NurseLayout title="Notifications">

      {/* Compact Summary Row */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "All", value: summary.all, key: "all", color: "text-labBlue", bg: "bg-blue-50" },
            { label: "Unread", value: summary.unread, key: "unread", color: "text-[#E4A812]", bg: "bg-yellow-50" },
            { label: "Critical", value: summary.critical, key: "critical", color: "text-[#D73F3F]", bg: "bg-red-50" },
          ].map((card) => (
            <button
              key={card.key}
              onClick={() => setFilter(card.key)}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200
                ${filter === card.key
                  ? "border-labBlue bg-blue-50/30 shadow-sm ring-1 ring-labBlue/30"
                  : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                }`}
            >
              <div className={`w-10 h-10 rounded-lg ${card.bg} ${card.color} flex items-center justify-center text-lg font-bold`}>
                {card.value}
              </div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Notification Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-300px)]">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <div className="w-max min-w-full">
            {/* TABLE HEADER */}
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[140px_1fr_180px_100px_130px] gap-4 text-[#000000] font-[Poppins] text-[16px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Type</div>
              <div>Details</div>
              <div>Time</div>
              <div className="text-center">Status</div>
              <div className="text-center">Action</div>
            </div>

            {/* TABLE BODY */}
            <div>
              {filteredList.length > 0 ? filteredList.map((note) => (
                <div
                  key={note.id}
                  className={`px-6 py-5 grid grid-cols-[140px_1fr_180px_100px_130px] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors font-[Poppins] text-[14px] font-normal
                    ${note.isRead ? "text-gray-400" : "text-[#1D242E]"}
                    ${note.isCritical && !note.isRead ? "border-l-4 border-l-[#D73F3F]" : ""}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${note.isCritical ? "bg-[#D73F3F]" : "bg-labBlue"}`}></span>
                    <span className={`font-medium text-sm ${note.isRead ? "text-gray-400" : "text-gray-800"}`}>{note.type}</span>
                  </div>
                  <div className={`text-sm leading-relaxed truncate ${note.isRead ? "" : "font-medium text-gray-700"}`}>
                    {note.detail}
                  </div>
                  <div className="text-xs text-gray-400 font-medium">{note.time}</div>
                  <div className="text-center">
                    {note.isRead ? (
                      <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-gray-100 text-gray-500">Read</span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-[#E4A812] text-white">Unread</span>
                    )}
                  </div>
                  <div className="text-center">
                    <button
                      onClick={() => toggleReadStatus(note.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95
                        ${note.isRead
                          ? "bg-labBlue text-white shadow-sm hover:bg-labBlueHover"
                          : "bg-blue-50 text-labBlue hover:bg-blue-100"
                        }`}
                    >
                      {note.isRead ? "Unread" : "Mark Read"}
                    </button>
                  </div>
                </div>
              )) : (
                <div className="text-center py-16 text-gray-400 font-medium">
                  No notifications found.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
