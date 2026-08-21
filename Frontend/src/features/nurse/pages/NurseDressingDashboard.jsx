import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ClipboardList, CheckCircle, Clock, ArrowRight, UserCheck, Stethoscope, Activity, User
} from "lucide-react";
import { getNurseDressingDashboardStats } from "../../../services/nurseService";
import { getOutpatientDressingRequests } from "../api/nurseDressingRequestApi";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";

export default function NurseDressingDashboard() {
  const navigate = useNavigate();
  const { profile, nurseContext, assignedWardCode } = useNurseProfile();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingRequests: 0,
    acceptedRequests: 0,
    completedToday: 0,
    activeDutyRoom: "",
  });
  
  const [recentRequests, setRecentRequests] = useState([]);
  const roomName = assignedWardCode || "Dressing/Wound Care unit";

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const statsResponse = await getNurseDressingDashboardStats();
        if (statsResponse.data) {
          setStats(statsResponse.data);
        }
        
        // Also fetch the queue to show recent items
        if (nurseContext?.dutyContextStatus === "ACTIVE") {
           const queueData = await getOutpatientDressingRequests(roomName);
           // Show up to 5 pending or accepted items on dashboard
           const activeRequests = (queueData || []).filter(r => r.status === 'Pending' || r.status === 'Accepted');
           setRecentRequests(activeRequests.slice(0, 5));
        }
      } catch (error) {
        console.error("Error fetching dressing dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [nurseContext?.dutyContextStatus, roomName]);

  const formatName = (name) => {
    if (!name) return "Nurse";
    return name.replace(/\sstaff$/i, '').trim();
  };

  const now = new Date();

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title={`Dressing Unit, ${formatName(profile?.name)}`}
          subtitle={
            loading ? "Loading assignment..." :
            stats.activeDutyRoom ? `Dressing Nurse • ${stats.activeDutyRoom}` :
            "Dressing Nurse • No active room assignment"
          }
          action={
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl shadow-sm border border-slate-200">
                <Clock size={16} className="text-[#061E8A]" />
                <span className="text-xs font-bold text-slate-700">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Last updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            </div>
          }
        />

        {(nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") ? (
          <div className="mt-8"><NurseDutyBlock /></div>
        ) : (
          <>
            {/* ================= STATISTICS CARDS ================= */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <NurseStatCard 
                label="Pending Requests"
                value={loading ? "-" : stats.pendingRequests}
                fontColor={!loading && stats.pendingRequests > 0 ? 'text-amber-500' : undefined}
                isOrangeBorder={!loading && stats.pendingRequests > 0}
                icon={ClipboardList}
              />
              <NurseStatCard 
                label="Currently Serving"
                value={loading ? "-" : stats.acceptedRequests}
                fontColor={!loading && stats.acceptedRequests > 0 ? 'text-[#061E8A]' : undefined}
                isBlueBorder={!loading && stats.acceptedRequests > 0}
                icon={UserCheck}
              />
              <NurseStatCard 
                label="Completed Today"
                value={loading ? "-" : stats.completedToday}
                fontColor={!loading && stats.completedToday > 0 ? 'text-emerald-500' : undefined}
                isEmeraldBorder={!loading && stats.completedToday > 0}
                icon={CheckCircle}
                trend="Resets at Midnight"
              />
            </div>

            {/* ================= RECENT REQUESTS PREVIEW ================= */}
            <div className="mt-4 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Recent Dressing Requests</h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">Top active requests waiting in queue</p>
                </div>
                <button 
                  onClick={() => navigate("/nurse/dressing-requests")}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#061E8A] text-sm font-bold rounded-lg transition-colors flex items-center gap-2"
                >
                  View Full Queue <ArrowRight size={16} />
                </button>
              </div>

              {loading ? (
                 <div className="p-12 flex justify-center items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div>
                 </div>
              ) : recentRequests.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50/50">
                        <th className="py-3 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Patient</th>
                        <th className="py-3 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Type</th>
                        <th className="py-3 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Doctor</th>
                        <th className="py-3 px-6 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentRequests.map(req => (
                        <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#061E8A]">
                                  <User size={14} />
                               </div>
                               <div>
                                  <p className="text-sm font-bold text-slate-900">{req.patientName}</p>
                                  <p className="text-xs text-slate-500 font-medium">ID: {req.patientId}</p>
                               </div>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">{req.dressingType}</span>
                          </td>
                          <td className="py-4 px-6">
                             <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                              <Stethoscope size={14} className="text-slate-400" />
                              {req.doctorName || 'N/A'}
                            </p>
                          </td>
                          <td className="py-4 px-6 text-center">
                             <NurseBadge status={req.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-12 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                    <ClipboardList className="text-slate-300" size={32} />
                  </div>
                  <h4 className="text-slate-700 font-bold mb-1">No Active Requests</h4>
                  <p className="text-sm text-slate-500 max-w-sm">There are no pending or accepted dressing requests in the queue at the moment.</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </NurseLayout>
  );
}
