import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Search, Trash2, Droplet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as notificationService from '../services/adminNotificationService';

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchNotifs = async () => {
    try {
      setLoading(true);
      const data = await notificationService.getNotifications();
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to load notifications", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();

    window.addEventListener("storage", fetchNotifs);
    window.addEventListener("admin_notifications_updated", fetchNotifs);

    return () => {
      window.removeEventListener("storage", fetchNotifs);
      window.removeEventListener("admin_notifications_updated", fetchNotifs);
    };
  }, []);

  const handleNotifClick = async (notif) => {
    if (!notif.read) {
      try {
        await notificationService.markAsRead(notif.id);
      } catch (e) {
        console.error(e);
      }
    }
    const titleLower = (notif.title || "").toLowerCase();
    const msgLower = (notif.message || "").toLowerCase();
    const isBloodRequest = notif.type === "BLOOD_REQUEST" || titleLower.includes("blood") || msgLower.includes("blood");
    const isSupplierRequest = notif.type === "SUPPLIER_REQUEST" || titleLower.includes("supplier") || msgLower.includes("supplier");
    const isStockRequest = notif.type === "STOCK_REQUEST" || titleLower.includes("stock") || msgLower.includes("stock") || (!isBloodRequest && (titleLower.includes("request") || msgLower.includes("request")));
    
    if (isBloodRequest) {
      navigate("/admin/blood-bank");
    } else if (isSupplierRequest) {
      navigate("/admin/inventory-control/suppliers");
    } else if (isStockRequest) {
      navigate("/admin/inventory-control/pending-requests");
    } else if (titleLower.includes("medicine") || msgLower.includes("medicine")) {
      navigate("/admin/inventory-control/reports-analytics");
    }
  };

  const filtered = notifications.filter(n => 
    !n.read && (
      (n.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.message || "").toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  return (
    <div className="flex h-full flex-col gap-6 font-sans text-left p-6">
      <div className="flex shrink-0 items-center justify-between">
        <h1 className="text-[26px] font-extrabold tracking-tight text-[#061E8A]">Notifications</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64 rounded-xl border border-gray-100 bg-white py-2 pl-10 pr-4 text-[13px] shadow-sm outline-none font-semibold"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-[2rem] bg-white p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <div className="flex-1 overflow-y-auto pr-2">
          {loading ? (
            <div className="p-12 text-center text-slate-400 font-semibold text-xs">Loading notifications...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-semibold text-xs">No notifications found.</div>
          ) : (
            filtered.map((notif) => (
              <div
                key={notif.id}
                onClick={() => handleNotifClick(notif)}
                className={`mb-3 flex items-center justify-between rounded-2xl border p-5 transition-all cursor-pointer ${
                  !notif.read ? 'border-blue-100 bg-blue-50/30 shadow-sm hover:bg-blue-50/60' : 'border-gray-100 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-5">
                  <div
                    className={`rounded-xl p-3 ${
                      notif.type === 'BLOOD_REQUEST' || (notif.title || '').toLowerCase().includes('blood') ? 'bg-red-100 text-red-600' :
                      notif.type === 'SUCCESS' ? 'bg-green-100 text-green-600' :
                      notif.type === 'WARNING' || notif.type === 'ALERT' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {notif.type === 'BLOOD_REQUEST' || (notif.title || '').toLowerCase().includes('blood') ? <Droplet size={20} /> :
                     notif.type === 'SUCCESS' ? <CheckCircle2 size={20} /> :
                     notif.type === 'WARNING' || notif.type === 'ALERT' ? <AlertCircle size={20} /> : <Info size={20} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="text-[15px] font-bold text-gray-900">{notif.title}</p>
                      {!notif.read && <span className="h-2 w-2 rounded-full bg-[#061E8A]"></span>}
                    </div>
                    <p className="mt-0.5 text-[13px] text-gray-600 font-medium">{notif.message}</p>
                    <p className="mt-2 text-[11px] font-medium text-gray-400">
                      {new Date(notif.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
