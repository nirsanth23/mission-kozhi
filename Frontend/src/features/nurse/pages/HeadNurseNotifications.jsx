import React, { useState, useEffect } from "react";
import { 
  getNurseNotifications, 
  markNotificationRead,
  getHeadNurseWardsWithoutIncharge,
  getHeadNurseUnassigned,
  getHeadNurseOnDuty
} from "../../../services/nurseService";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";
import { Check } from "lucide-react";
import { useNurseProfile } from "../context/NurseProfileContext";
import { toLocalDateString } from "../utils/dateUtils";

export default function HeadNurseNotifications() {
  const { profile } = useNurseProfile();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const nurseId = getNurseId();
      if (!nurseId) return;
      const today = toLocalDateString();
      
      const [dbNotifsRes, noInchargeRes, unassignedRes, onDutyRes] = await Promise.all([
        getNurseNotifications(nurseId).catch(() => ({ data: [] })),
        getHeadNurseWardsWithoutIncharge(today).catch(() => ({ data: [] })),
        getHeadNurseUnassigned(today).catch(() => ({ data: [] })),
        getHeadNurseOnDuty(today).catch(() => ({ data: [] }))
      ]);

      const dbNotifs = dbNotifsRes.data || [];
      const noIncharge = noInchargeRes.data || [];
      const unassigned = unassignedRes.data || [];
      const onDuty = onDutyRes.data || [];

      let generatedAlerts = [];
      let alertIdCounter = -1;

      if (unassigned.length > 0) {
        generatedAlerts.push({
          id: alertIdCounter--,
          type: "STAFFING",
          title: "Unassigned Nurses Available",
          detail: `There are ${unassigned.length} active nurses available today without any shift assignment. Please assign them to a ward if needed.`,
          createdAt: new Date().toISOString(),
          isRead: false,
          isCritical: false,
          isGenerated: true
        });
      }

      if (noIncharge.length > 0) {
        generatedAlerts.push({
          id: alertIdCounter--,
          type: "COMPLIANCE",
          title: "Shifts Missing In-charge",
          detail: `There are ${noIncharge.length} active shifts missing an assigned In-charge nurse. This violates nursing administration protocols.`,
          createdAt: new Date().toISOString(),
          isRead: false,
          isCritical: true,
          isGenerated: true
        });
      }

      if (onDuty.length === 0) {
        generatedAlerts.push({
          id: alertIdCounter--,
          type: "CRITICAL",
          title: "Zero Staff Scheduled",
          detail: "No nurses are currently scheduled for any shifts today across any wards. Immediate action is required.",
          createdAt: new Date().toISOString(),
          isRead: false,
          isCritical: true,
          isGenerated: true
        });
      }

      setNotifications([...generatedAlerts, ...dbNotifs]);
    } catch (e) {
      console.error("Error fetching notifications:", e);
      toast.error("Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.nurseId) {
      fetchNotifications();
    }
  }, [profile?.nurseId]);

  const handleMarkRead = async (id, isGenerated) => {
    if (isGenerated) {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      toast.success("Alert dismissed for this session");
      return;
    }
    try {
      await markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      toast.success("Notification marked as read");
      window.dispatchEvent(new Event("nurse_notifications_updated"));
    } catch (e) {
      console.error("Error marking as read:", e);
      toast.error("Failed to mark as read");
    }
  };

  const handleRefresh = () => {
    fetchNotifications();
  };

  const allCount = notifications.length;
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const criticalCount = notifications.filter(n => n.isCritical).length;

  return (
    <NurseLayout>
      <div className="max-w-6xl mx-auto font-sans space-y-6">
        {/* Header Section */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight mb-1">Nursing Administration Alerts</h1>
            <p className="text-sm font-medium text-gray-500">
              Real-time staffing and compliance alerts generated from the active Duty Schedule.
            </p>
          </div>
          <button 
            onClick={handleRefresh}
            className="flex items-center gap-2 bg-[#061E8A] hover:bg-[#041B83] text-white px-5 py-2.5 rounded-xl font-bold shadow-md transition-all active:scale-95"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-9.21l5.67-1.36"/>
            </svg>
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-6 cursor-pointer hover:shadow-md transition">
            <div className="bg-[#EEF2FF] text-[#061E8A] w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black">
              {allCount}
            </div>
            <span className="font-bold text-gray-700 tracking-widest text-xs uppercase">TOTAL ALERTS</span>
          </div>

          <div className="bg-white rounded-2xl border border-blue-200 p-5 shadow-md flex items-center gap-6 cursor-pointer transform scale-105 z-10 ring-2 ring-blue-500/20">
            <div className="bg-[#FFF8F0] text-[#D97706] w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black shadow-sm">
              {unreadCount}
            </div>
            <span className="font-bold text-gray-700 tracking-widest text-xs uppercase">UNRESOLVED</span>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-6 cursor-pointer hover:shadow-md transition">
            <div className="bg-[#FEF2F2] text-[#DC2626] w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black">
              {criticalCount}
            </div>
            <span className="font-bold text-gray-700 tracking-widest text-xs uppercase">CRITICAL</span>
          </div>
        </div>

        <div className="bg-white/60 border-b border-gray-100 rounded-t-2xl px-6 py-4 flex items-center justify-between mt-4">
          <div className="w-[15%]">
            <span className="text-[10px] font-black tracking-widest text-blue-900 uppercase">CATEGORY</span>
          </div>
          <div className="flex-1 px-4">
            <span className="text-[10px] font-black tracking-widest text-blue-900 uppercase">ALERT DETAIL</span>
          </div>
          <div className="w-[15%] text-right pr-4">
            <span className="text-[10px] font-black tracking-widest text-blue-900 uppercase">TIME</span>
          </div>
          <div className="w-[10%] text-center">
            <span className="text-[10px] font-black tracking-widest text-blue-900 uppercase">STATUS</span>
          </div>
          <div className="w-[15%] text-right">
            <span className="text-[10px] font-black tracking-widest text-blue-900 uppercase">ACTION</span>
          </div>
        </div>

        <div className="bg-white rounded-b-2xl shadow-sm border border-t-0 border-gray-100 divide-y divide-gray-50 mb-12">
          {loading ? (
            <div className="px-6 py-12 text-center text-sm font-semibold text-gray-400">Loading alerts...</div>
          ) : notifications.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm font-semibold text-gray-400">No active alerts. Staffing is compliant.</div>
          ) : (
            notifications.map((notif) => (
              <div key={notif.id} className="px-6 py-5 flex items-center justify-between hover:bg-slate-50/50 transition group">
                <div className="w-[15%] flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${notif.isRead ? 'bg-gray-300' : (notif.isCritical ? 'bg-red-500' : 'bg-blue-600')}`} />
                  <span className="text-xs font-black text-gray-800 uppercase tracking-wide">
                    {notif.type || 'SYSTEM'}
                  </span>
                </div>
                
                <div className="flex-1 px-4 pr-12 min-w-0">
                  <p className="text-sm font-bold text-gray-800 mb-1">
                    {notif.title || (notif.isCritical ? 'Critical Alert' : 'System Notification')}
                    {notif.isGenerated && <span className="ml-2 px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 text-[9px] font-bold uppercase">Real-time DB State</span>}
                  </p>
                  <p className="text-xs font-semibold text-gray-500 truncate leading-relaxed">
                    {notif.detail || notif.message}
                  </p>
                </div>
                
                <div className="w-[15%] text-right pr-4">
                  <span className="text-[10px] font-bold text-gray-400 tracking-wider">
                    {new Date(notif.createdAt).toLocaleString('en-GB')}
                  </span>
                </div>

                <div className="w-[10%] text-center flex justify-center">
                  <span className={`px-3 py-1 rounded border text-[10px] font-black uppercase tracking-wider ${
                    notif.isRead 
                      ? 'border-gray-200 text-gray-400 bg-gray-50'
                      : 'border-amber-200 text-amber-700 bg-amber-50'
                  }`}>
                    {notif.isRead ? 'DISMISSED' : 'ACTIVE'}
                  </span>
                </div>

                <div className="w-[15%] text-right flex justify-end">
                  {!notif.isRead ? (
                    <button 
                      onClick={() => handleMarkRead(notif.id, notif.isGenerated)}
                      className="px-4 py-1.5 rounded-lg bg-[#EEF2FF] text-[#061E8A] hover:bg-blue-100 text-[10px] font-black tracking-wider uppercase transition shadow-sm"
                    >
                      Dismiss
                    </button>
                  ) : (
                    <span className="px-4 py-1.5 text-gray-300 flex justify-end items-center">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </NurseLayout>
  );
}
