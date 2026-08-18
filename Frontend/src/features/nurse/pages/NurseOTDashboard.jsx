import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clock, Calendar, Activity, CheckCircle, ChevronRight, User, Scissors, AlertTriangle } from "lucide-react";
import { getNurseOTDashboardStats } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NurseOTDashboard() {
  const navigate = useNavigate();
  const { profile, nurseContext } = useNurseProfile();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") {
      setStats(null);
      setLoading(false);
      return;
    }

    const fetchDashboardData = async () => {
      try {
        const response = await getNurseOTDashboardStats();
        setStats(response.data);
      } catch (err) {
        console.error("Error fetching OT dashboard stats:", err);
        setError(err.response?.data?.error || "Failed to load OT Dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const now = new Date();

  // If no active duty context, show standard Duty Block
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") {
    return (
      <NurseLayout>
        <div className="flex flex-col gap-6 font-sans">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight leading-tight">
                Good {now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, {profile?.name || "Nurse"}
              </h1>
            </div>
          </div>
          <div className="mt-8"><NurseDutyBlock /></div>
        </div>
      </NurseLayout>
    );
  }

  if (loading) {
    return (
      <NurseLayout>
        <div className="p-6 space-y-6">
          <div className="animate-pulse bg-gray-200 h-8 w-64 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map(i => <div key={i} className="animate-pulse bg-gray-100 h-24 rounded-2xl"></div>)}
          </div>
          <div className="animate-pulse bg-gray-100 h-64 rounded-3xl w-full"></div>
        </div>
      </NurseLayout>
    );
  }

  if (error) {
    return (
      <NurseLayout>
        <div className="p-6">
          <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-200 flex flex-col items-center justify-center text-center">
            <AlertTriangle size={32} className="mb-3 text-red-500" />
            <h3 className="font-bold text-lg">Dashboard Error</h3>
            <p className="mt-1 font-medium">{error}</p>
          </div>
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans px-2 py-4 max-w-7xl mx-auto">
        
        {/* ================= HEADER ================= */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] tracking-tight leading-tight">
              {stats?.nurseName || profile?.name || "OT Nurse"}
            </h1>
            <p className="text-sm text-slate-500 font-bold mt-1.5 flex items-center gap-2">
              <span className="text-[#061E8A]">OT Nurse</span>
              <span className="text-slate-300">•</span>
              <span className="text-gray-700">{stats?.assignedOtRoom || "Operation Theatre"}</span>
              <span className="text-slate-300">•</span>
              <span>{stats?.shiftLabel || "Shift"}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200">
              <Clock size={16} className="text-[#061E8A]" />
              <span className="text-sm font-bold text-slate-700">
                {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">
              Last updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
          </div>
        </div>

        {/* ================= STATISTICS CARDS ================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Today's Cases */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between transition hover:shadow-md">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Today's Cases</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-[#061E8A] leading-none">{stats?.todayCasesCount || 0}</span>
                <span className="text-xs font-bold text-slate-400">Scheduled</span>
              </div>
            </div>
            <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
              <Calendar size={20} />
            </div>
          </div>

          {/* In Progress */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between transition hover:shadow-md">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">In Progress</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className={`text-2xl font-black leading-none ${stats?.inProgressCount > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                  {stats?.inProgressCount || 0}
                </span>
                <span className="text-xs font-bold text-slate-400">Active</span>
              </div>
            </div>
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${stats?.inProgressCount > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-50 text-slate-400'}`}>
              <Activity size={20} />
            </div>
          </div>

          {/* Completed Today */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between transition hover:shadow-md">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completed Today</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-emerald-600 leading-none">{stats?.completedTodayCount || 0}</span>
                <span className="text-xs font-bold text-slate-400">Finished</span>
              </div>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
              <CheckCircle size={20} />
            </div>
          </div>

          {/* Next Case */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between transition hover:shadow-md">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Next Case</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-lg font-black text-gray-800 leading-none">
                  {stats?.nextCase ? stats.nextCase.surgery.startTime?.slice(0, 5) : "—"}
                </span>
              </div>
            </div>
            <div className="w-11 h-11 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center shrink-0">
              <Clock size={20} />
            </div>
          </div>
        </div>

        {/* ================= MAIN CONTENT ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Section 1: Current Operation */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <Activity size={18} className="text-amber-500" />
              <h4 className="text-base font-black text-gray-900">Current Operation</h4>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-center">
              {stats?.currentOperation?.error === "CONFLICT" ? (
                <div className="text-center p-4 bg-red-50 rounded-2xl border border-red-100">
                  <AlertTriangle size={32} className="mx-auto text-red-500 mb-2" />
                  <p className="text-sm font-bold text-red-700">{stats.currentOperation.message}</p>
                </div>
              ) : stats?.currentOperation?.surgery ? (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <span className="bg-[#061E8A] text-white text-xs font-bold px-2.5 py-1 rounded-md">
                      {stats.currentOperation.surgery.patientId}
                    </span>
                    <h3 className="text-xl font-black text-gray-900">{stats.currentOperation.surgery.patientName}</h3>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-sm font-bold text-[#061E8A] mb-3">{stats.currentOperation.surgery.procedureName}</p>
                    <div className="grid grid-cols-2 gap-3 text-sm text-gray-600 font-medium">
                      <p className="flex items-center gap-1.5"><User size={14} className="text-gray-400" /> Dr. {stats.currentOperation.surgery.doctorName}</p>
                      <p className="flex items-center gap-1.5"><Scissors size={14} className="text-gray-400" /> {stats.currentOperation.surgery.otRoom}</p>
                      <p className="flex items-center gap-1.5"><Clock size={14} className="text-gray-400" /> Started: {new Date(stats.currentOperation.surgery.actualStartTime).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${stats.currentOperation.surgery.id}`)}
                    className="mt-2 bg-[#061E8A] hover:bg-[#041B83] text-white px-5 py-3 rounded-xl text-sm font-bold shadow-md transition active:scale-95 flex items-center justify-center gap-2"
                  >
                    Continue Intraoperative Care <ChevronRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-400 py-6">
                  <Activity size={48} className="mx-auto mb-3 opacity-20" />
                  <p className="text-lg font-bold text-gray-300">OT Room on Standby</p>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Up Next */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <Calendar size={18} className="text-purple-500" />
              <h4 className="text-base font-black text-gray-900">Up Next</h4>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-center">
              {stats?.nextCase?.surgery ? (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <span className="bg-purple-100 text-purple-700 text-xs font-black px-2.5 py-1 rounded-md">
                      {stats.nextCase.surgery.startTime?.slice(0, 5)}
                    </span>
                    <h3 className="text-lg font-black text-gray-900">{stats.nextCase.surgery.patientName}</h3>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <p className="text-sm font-bold text-gray-700 mb-2">{stats.nextCase.surgery.procedureName}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500 font-medium">
                      <span className="flex items-center gap-1.5"><User size={14}/> Dr. {stats.nextCase.surgery.doctorName}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate("/nurse/ot-schedule")}
                    className="mt-2 bg-white hover:bg-gray-50 border border-gray-200 text-[#061E8A] px-5 py-3 rounded-xl text-sm font-bold transition active:scale-95 flex items-center justify-center gap-2"
                  >
                    View OT Schedule <ChevronRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-400 py-6">
                  <CheckCircle size={48} className="mx-auto mb-3 opacity-20" />
                  <p className="text-lg font-bold text-gray-300">No upcoming surgeries</p>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Today's Schedule Preview */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scissors size={18} className="text-[#061E8A]" />
                <h4 className="text-base font-black text-gray-900">Today's Schedule Preview</h4>
              </div>
              <button 
                onClick={() => navigate("/nurse/ot-schedule")}
                className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer"
              >
                View Full Schedule <ChevronRight size={14} />
              </button>
            </div>
            
            <div className="p-0">
              {stats?.schedulePreview?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50/50 border-b border-gray-100 uppercase text-[10px] font-black text-gray-400 tracking-wider">
                      <tr>
                        <th className="px-6 py-3">Time</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Patient</th>
                        <th className="px-6 py-3">Procedure</th>
                        <th className="px-6 py-3">Surgeon</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {stats.schedulePreview.map((item, idx) => {
                        const { surgery } = item;
                        return (
                          <tr key={idx} className="hover:bg-gray-50 transition">
                            <td className="px-6 py-3 font-bold text-gray-900 whitespace-nowrap">
                              {surgery.startTime ? surgery.startTime.slice(0, 5) : "--:--"}
                            </td>
                            <td className="px-6 py-3 whitespace-nowrap">
                              <span className={`px-2 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase ${
                                surgery.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' :
                                surgery.status === 'In Progress' ? 'bg-amber-100 text-amber-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {surgery.status}
                              </span>
                            </td>
                            <td className="px-6 py-3 font-bold text-gray-900">
                              {surgery.patientName}
                            </td>
                            <td className="px-6 py-3 font-semibold text-[#061E8A]">
                              {surgery.procedureName}
                            </td>
                            <td className="px-6 py-3 font-medium text-gray-500 whitespace-nowrap">
                              Dr. {surgery.doctorName || "Unassigned"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-sm font-semibold text-gray-500">No surgeries scheduled for today.</p>
                </div>
              )}
            </div>
          </div>
          
        </div>
      </div>
    </NurseLayout>
  );
}
