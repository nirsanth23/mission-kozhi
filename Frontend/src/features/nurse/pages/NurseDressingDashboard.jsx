import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  ClipboardList, CheckCircle, Clock, ArrowRight, UserCheck
} from "lucide-react";
import { getNurseDressingDashboardStats } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";

export default function NurseDressingDashboard() {
  const navigate = useNavigate();
  const { profile, nurseContext } = useNurseProfile();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingRequests: 0,
    acceptedRequests: 0,
    completedToday: 0,
    activeDutyRoom: "",
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const statsResponse = await getNurseDressingDashboardStats();
        if (statsResponse.data) {
          setStats(statsResponse.data);
        }
      } catch (error) {
        console.error("Error fetching dressing dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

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
              
              <div className="flex flex-col gap-3">
                <NurseStatCard 
                  label="Pending Requests"
                  value={loading ? "—" : stats.pendingRequests}
                  fontColor={!loading && stats.pendingRequests > 0 ? 'text-amber-500' : undefined}
                  isOrangeBorder={!loading && stats.pendingRequests > 0}
                  icon={ClipboardList}
                />
                <button 
                  onClick={() => navigate("/nurse/dressing-requests")}
                  className="w-full py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl shadow-sm transition-colors flex justify-center items-center gap-2"
                >
                  View Queue <ArrowRight size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <NurseStatCard 
                  label="Currently Serving"
                  value={loading ? "—" : stats.acceptedRequests}
                  fontColor={!loading && stats.acceptedRequests > 0 ? 'text-[#061E8A]' : undefined}
                  isBlueBorder={!loading && stats.acceptedRequests > 0}
                  icon={UserCheck}
                />
                <button 
                  onClick={() => navigate("/nurse/dressing-requests")}
                  className="w-full py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-sm font-semibold rounded-xl shadow-sm transition-colors flex justify-center items-center gap-2"
                >
                  Continue Service <ArrowRight size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <NurseStatCard 
                  label="Completed Today"
                  value={loading ? "—" : stats.completedToday}
                  fontColor={!loading && stats.completedToday > 0 ? 'text-emerald-500' : undefined}
                  isEmeraldBorder={!loading && stats.completedToday > 0}
                  icon={CheckCircle}
                  trend="Resets at Midnight"
                />
              </div>

            </div>

            {/* Quick Actions Row */}
            <div className="grid grid-cols-1 mt-2">
               <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-50 to-transparent rounded-bl-full opacity-50 z-0"></div>
                 
                 <div className="z-10 flex-1">
                   <h2 className="text-lg font-semibold text-slate-900 mb-1">Manage Dressing Queue</h2>
                   <p className="text-sm text-slate-600 max-w-lg leading-relaxed">
                     Process incoming dressing requests, update statuses, and log service charges for billing securely from the outpatient queue.
                   </p>
                 </div>
                 
                 <div className="z-10 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                   <Link 
                     to="/nurse/dressing-requests"
                     className="px-6 py-3 bg-[#061E8A] hover:bg-[#04155f] text-white text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98]"
                   >
                     <ClipboardList size={18} /> Open Outpatient Dressing
                   </Link>
                 </div>
               </div>
            </div>
          </>
        )}
      </div>
    </NurseLayout>
  );
}
