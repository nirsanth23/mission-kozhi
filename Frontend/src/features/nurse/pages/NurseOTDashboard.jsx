import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clock, Calendar, Activity, CheckCircle, ChevronRight, User, Scissors, AlertTriangle } from "lucide-react";
import { getNurseOTDashboardStats } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";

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
  }, [nurseContext]);

  const now = new Date();

  // If no active duty context, show standard Duty Block
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") {
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <NursePageHeader 
            title={`Good ${now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, ${profile?.name || "Nurse"}`}
          />
          <div><NurseDutyBlock /></div>
        </div>
      </NurseLayout>
    );
  }

  if (error) {
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto">
          <NurseEmptyState 
            icon={AlertTriangle} 
            title="Dashboard Error" 
            description={error} 
          />
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title={stats?.nurseName || profile?.name || "OT Nurse"}
          subtitle={
            loading ? "Loading assignment..." :
            `OT Nurse • ${stats?.assignedOtRoom || "Operation Theatre"} • ${stats?.shiftLabel || "Shift"}`
          }
          action={
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl shadow-sm border border-slate-200">
                <Clock size={16} className="text-[#061E8A]" />
                <span className="text-xs font-bold text-slate-700">
                  {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">
                Last updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          }
        />

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="animate-pulse bg-slate-100 h-[135px] rounded-2xl"></div>)}
            </div>
            <div className="animate-pulse bg-slate-100 h-64 rounded-2xl w-full"></div>
          </div>
        ) : (
          <>
            {/* ================= STATISTICS CARDS ================= */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <NurseStatCard 
                label="Today's Cases"
                value={stats?.todayCasesCount || 0}
                trend="Scheduled"
                icon={Calendar}
              />
              <NurseStatCard 
                label="In Progress"
                value={stats?.inProgressCount || 0}
                trend="Active"
                icon={Activity}
                fontColor={(stats?.inProgressCount || 0) > 0 ? 'text-amber-500' : undefined}
                isOrangeBorder={(stats?.inProgressCount || 0) > 0}
              />
              <NurseStatCard 
                label="Completed Today"
                value={stats?.completedTodayCount || 0}
                trend="Finished"
                icon={CheckCircle}
                fontColor={(stats?.completedTodayCount || 0) > 0 ? 'text-emerald-500' : undefined}
                isEmeraldBorder={(stats?.completedTodayCount || 0) > 0}
              />
              <NurseStatCard 
                label="Next Case"
                value={stats?.nextCase ? stats.nextCase.surgery.startTime?.slice(0, 5) : "—"}
                icon={Clock}
                fontColor="text-slate-800"
              />
            </div>

            {/* ================= MAIN CONTENT ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Section 1: Current Operation */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4 p-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Activity size={18} className="text-amber-500" />
                  <h4 className="text-base font-semibold text-slate-900">Current Operation</h4>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  {stats?.currentOperation?.error === "CONFLICT" ? (
                    <NurseEmptyState 
                      icon={AlertTriangle} 
                      title="Conflict" 
                      description={stats.currentOperation.message} 
                    />
                  ) : stats?.currentOperation?.surgery ? (
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <span className="bg-[#061E8A] text-white text-[10px] font-black px-2 py-1 rounded tracking-wider">
                          {stats.currentOperation.surgery.patientId}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">{stats.currentOperation.surgery.patientName}</h3>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <p className="text-sm font-semibold text-[#061E8A] mb-3">{stats.currentOperation.surgery.procedureName}</p>
                        <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 font-medium">
                          <p className="flex items-center gap-1.5"><User size={14} className="text-slate-400" /> Dr. {stats.currentOperation.surgery.doctorName}</p>
                          <p className="flex items-center gap-1.5"><Scissors size={14} className="text-slate-400" /> {stats.currentOperation.surgery.otRoom}</p>
                          <p className="flex items-center gap-1.5"><Clock size={14} className="text-slate-400" /> Started: {new Date(stats.currentOperation.surgery.actualStartTime).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${stats.currentOperation.surgery.id}`)}
                        className="mt-2 w-full bg-[#061E8A] hover:bg-[#04155f] text-white py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
                      >
                        Continue Intraoperative Care <ChevronRight size={16} />
                      </button>
                    </div>
                  ) : (
                    <NurseEmptyState 
                      icon={Activity} 
                      title="OT Room on Standby" 
                      description="No operation currently in progress." 
                    />
                  )}
                </div>
              </div>

              {/* Section 2: Up Next */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4 p-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Calendar size={18} className="text-purple-500" />
                  <h4 className="text-base font-semibold text-slate-900">Up Next</h4>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  {stats?.nextCase?.surgery ? (
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <span className="bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-black px-2 py-1 rounded tracking-wider">
                          {stats.nextCase.surgery.startTime?.slice(0, 5)}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">{stats.nextCase.surgery.patientName}</h3>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <p className="text-sm font-semibold text-slate-900 mb-2">{stats.nextCase.surgery.procedureName}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-600 font-medium">
                          <span className="flex items-center gap-1.5"><User size={14} className="text-slate-400"/> Dr. {stats.nextCase.surgery.doctorName}</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => navigate("/nurse/ot-schedule")}
                        className="mt-2 w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
                      >
                        View OT Schedule <ChevronRight size={16} />
                      </button>
                    </div>
                  ) : (
                    <NurseEmptyState 
                      icon={CheckCircle} 
                      title="No upcoming surgeries" 
                    />
                  )}
                </div>
              </div>

              {/* Section 3: Today's Schedule Preview */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4 p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Scissors size={18} className="text-[#061E8A]" />
                    <h4 className="text-base font-semibold text-slate-900">Today's Schedule Preview</h4>
                  </div>
                  <button 
                    onClick={() => navigate("/nurse/ot-schedule")}
                    className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer"
                  >
                    View Full Schedule <ChevronRight size={14} />
                  </button>
                </div>
                
                {stats?.schedulePreview?.length > 0 ? (
                  <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs">
                        <tr>
                          <th className="px-4 py-3">Time</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">Procedure</th>
                          <th className="px-4 py-3">Surgeon</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                        {stats.schedulePreview.map((item, idx) => {
                          const { surgery } = item;
                          return (
                            <tr key={idx} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                                {surgery.startTime ? surgery.startTime.slice(0, 5) : "--:--"}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <NurseBadge status={surgery.status} />
                              </td>
                              <td className="px-4 py-3 font-semibold text-slate-900">
                                {surgery.patientName}
                              </td>
                              <td className="px-4 py-3 font-semibold text-[#061E8A]">
                                {surgery.procedureName}
                              </td>
                              <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                                Dr. {surgery.doctorName || "Unassigned"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <NurseEmptyState 
                    icon={Calendar} 
                    title="Schedule Clear" 
                    description="No surgeries scheduled for today." 
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </NurseLayout>
  );
}
