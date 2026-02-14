import { useState, useMemo } from "react";
import NurseLayout from "../../components/layout/NurseLayout";

export default function NurseNotifications() {
  const [notifications, setNotifications] = useState([
    { id: 1, type: "Emergency Alert", detail: "Patient in Ward G-24 Bed 102 requires immediate assistance. Heart rate elevated.", time: "2024-10-26 10:30AM", isRead: false, isCritical: true },
    { id: 2, type: "Emergency Alert", detail: "Vitals update missed for Patient HMS-9 (Antony). Please check status.", time: "2024-10-26 10:35AM", isRead: false, isCritical: true },
    { id: 3, type: "System Alert", detail: "Inventory request for Augmentin 625 has been rejected by pharmacy.", time: "2024-10-26 10:40AM", isRead: true, isCritical: false },
    { id: 4, type: "Emergency Alert", detail: "New patient admission transfer pending for Bed ICU-2-101.", time: "2024-10-26 10:45AM", isRead: false, isCritical: true },
  ]);

  const [filter, setFilter] = useState("all"); // all, unread, critical

  // --- Logic: Dynamic Summary Counts ---
  const summary = useMemo(() => ({
    all: notifications.length,
    unread: notifications.filter(n => !n.isRead).length,
    critical: notifications.filter(n => n.isCritical).length
  }), [notifications]);

  // --- Logic: Filtered List ---
  const filteredList = useMemo(() => {
    if (filter === "unread") return notifications.filter(n => !n.isRead);
    if (filter === "critical") return notifications.filter(n => n.isCritical);
    return notifications;
  }, [notifications, filter]);

  // --- Logic: Toggle Read/Unread State ---
  const toggleReadStatus = (id) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, isRead: !n.isRead } : n
    ));
  };

  return (
    <NurseLayout title="Notifications">
      
      {/* Notification Summary Cards */}
      <div className="bg-white rounded-2xl border shadow-sm p-8 mb-8">
        <h3 className="text-xl font-bold mb-6">Notification Summary</h3>
        <div className="grid grid-cols-3 gap-6">
          <NotifyStatBox 
            label="All Notifications" 
            value={summary.all} 
            icon="💬" 
            active={filter === "all"}
            onClick={() => setFilter("all")}
          />
          <NotifyStatBox 
            label="Unread" 
            value={summary.unread} 
            icon="📂" 
            active={filter === "unread"}
            onClick={() => setFilter("unread")}
          />
          <NotifyStatBox 
            label="Critical Alerts" 
            value={summary.critical} 
            icon="🚨" 
            active={filter === "critical"}
            onClick={() => setFilter("critical")}
          />
        </div>
      </div>

      {/* Notification List Section */}
      <div className="bg-white rounded-2xl border shadow-sm p-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold tracking-tight">Notification List Section</h3>
          <p className="text-xs text-gray-400 font-bold italic">Showing {filter.toUpperCase()} alerts</p>
        </div>

        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredList.map((note) => (
            <div 
              key={note.id} 
              className={`flex items-center justify-between p-6 rounded-2xl border-2 transition-all 
                ${note.isRead ? "bg-gray-50 border-transparent" : "bg-white border-blue-100 shadow-sm"}`}
            >
              <div className="flex gap-6 items-start flex-1">
                <div className={`text-2xl p-3 rounded-xl ${note.isCritical ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"}`}>
                   {note.isCritical ? "🚨" : "🔔"}
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-black text-[#1D242E]">{note.type}</span>
                    {!note.isRead && <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></span>}
                  </div>
                  <p className="text-sm text-gray-500 max-w-2xl leading-relaxed">
                    {note.isRead ? note.detail : <b>{note.detail}</b>}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-3 min-w-[180px]">
                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  {note.time}
                </div>
                <button 
                  onClick={() => toggleReadStatus(note.id)}
                  className={`px-6 py-2 rounded-xl text-xs font-bold transition-all active:scale-95
                    ${note.isRead ? "bg-[#53B4E4] text-white" : "bg-blue-50 text-[#53B4E4] hover:bg-blue-100"}`}
                >
                  {note.isRead ? "Make as unread" : "Make as read"}
                </button>
              </div>
            </div>
          ))}

          {filteredList.length === 0 && (
            <div className="text-center py-20 text-gray-400 font-bold italic">
              No notifications found in this category.
            </div>
          )}
        </div>
      </div>
    </NurseLayout>
  );
}

// --- Helper Stat Component ---

function NotifyStatBox({ label, value, icon, active, onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`border-2 rounded-2xl p-6 flex items-center gap-6 cursor-pointer transition-all duration-300
        ${active ? "border-[#53B4E4] bg-blue-50/20 shadow-lg -translate-y-1" : "border-transparent shadow-sm bg-gray-50 hover:bg-white"}`}
    >
      <div className="text-3xl bg-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-4xl font-black text-[#1D242E] leading-none">{value}</p>
      </div>
    </div>
  );
}