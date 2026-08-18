import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  ClipboardList, CheckCircle, Clock, ArrowRight, UserCheck, ShieldAlert
} from "lucide-react";
import { getNurseDressingDashboardStats } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NurseDressingDashboard() {
  const navigate = useNavigate();
  const { assignmentType, profile, nurseContext } = useNurseProfile();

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
      <div className="flex flex-col gap-6 font-sans">
        
        {/* ================= HEADER ================= */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight leading-tight">
              Dressing Unit, {formatName(profile?.name)}
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-2">
              <span className="font-bold text-slate-700">Dressing Nurse</span>
              <span className="text-slate-300">•</span>
              {loading ? (
                <span className="animate-pulse bg-gray-200 h-4 w-32 rounded"></span>
              ) : stats.activeDutyRoom ? (
                <span>{stats.activeDutyRoom}</span>
              ) : (
                <span>No active room assignment</span>
              )}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl shadow-sm border border-slate-200">
              <Clock size={16} className="text-[#061E8A]" />
              <span className="text-xs font-bold text-slate-700">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Last updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </div>
        </div>

        {(nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") ? (
          <div className="mt-8"><NurseDutyBlock /></div>
        ) : (
          <>
            {/* ================= STATISTICS CARDS ================= */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Pending Requests */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Pending Requests</h3>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className={`text-4xl font-black leading-none ${stats.pendingRequests > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                        {loading ? "—" : stats.pendingRequests}
                      </span>
                    </div>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${stats.pendingRequests > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'}`}>
                    <ClipboardList size={24} />
                  </div>
                </div>
                <div className="mt-6">
                  <button 
                    onClick={() => navigate("/nurse/dressing-requests")}
                    className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[13px] font-bold rounded-xl transition-colors flex justify-center items-center gap-2"
                  >
                    View Queue <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {/* Accepted Requests */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Currently Serving</h3>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className={`text-4xl font-black leading-none ${stats.acceptedRequests > 0 ? 'text-[#061E8A]' : 'text-slate-400'}`}>
                        {loading ? "—" : stats.acceptedRequests}
                      </span>
                    </div>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${stats.acceptedRequests > 0 ? 'bg-[#EAF6FF] text-[#061E8A]' : 'bg-slate-100 text-slate-400'}`}>
                    <UserCheck size={24} />
                  </div>
                </div>
                <div className="mt-6">
                  <button 
                    onClick={() => navigate("/nurse/dressing-requests")}
                    className="w-full py-2.5 bg-[#F8FAFC] hover:bg-[#EAF6FF] text-[#061E8A] text-[13px] font-bold rounded-xl transition-colors flex justify-center items-center gap-2"
                  >
                    Continue Service <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              {/* Completed Today */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Completed Today</h3>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className={`text-4xl font-black leading-none ${stats.completedToday > 0 ? 'text-emerald-500' : 'text-slate-400'}`}>
                        {loading ? "—" : stats.completedToday}
                      </span>
                    </div>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${stats.completedToday > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    <CheckCircle size={24} />
                  </div>
                </div>
                <div className="mt-6">
                   <div className="w-full py-2.5 text-center text-[13px] font-medium text-slate-400">
                    Resets at Midnight
                   </div>
                </div>
              </div>

            </div>

            {/* Quick Actions Row */}
            <div className="grid grid-cols-1 gap-6">
               <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#EAF6FF] to-transparent rounded-bl-full opacity-50 z-0"></div>
                 
                 <div className="z-10 flex-1">
                   <h2 className="text-xl font-bold text-[#061E8A] mb-2">Manage Dressing Queue</h2>
                   <p className="text-sm text-slate-500 max-w-lg leading-relaxed">
                     Process incoming dressing requests, update statuses, and log service charges for billing securely from the outpatient queue.
                   </p>
                 </div>
                 
                 <div className="z-10 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                   <Link 
                     to="/nurse/dressing-requests"
                     className="px-6 py-3.5 bg-[#061E8A] hover:bg-[#051566] text-white text-[14px] font-bold rounded-xl transition-all shadow-md shadow-blue-900/20 flex items-center justify-center gap-2 whitespace-nowrap hover:-translate-y-0.5"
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
