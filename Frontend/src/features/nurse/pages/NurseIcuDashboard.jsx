import React, { useEffect, useState } from "react";
import { useNurseProfile } from "../context/NurseProfileContext";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { getNurseDashboardStats } from "../../../services/nurseService";
import { Link, useNavigate } from "react-router-dom";
import { Activity, Users, BedDouble, AlertCircle, FileText, ChevronRight, CheckCheck, Info } from "lucide-react";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function NurseIcuDashboard() {
  const { nurseContext, profile } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (nurseContext?.dutyContextStatus === 'ACTIVE') {
      fetchStats();
      const interval = setInterval(fetchStats, 60000);
      return () => clearInterval(interval);
    }
  }, [nurseContext, profile]);

  const fetchStats = async () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || profile?.nurseId || profile?.id || "N-001";
      const response = await getNurseDashboardStats(nurseId);
      setStats(response.data);
    } catch (err) {
      console.error("Failed to load ICU dashboard stats", err);
    } finally {
      setLoading(false);
    }
  };

  const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title="ICU Care Portal"
          subtitle={`Assigned Unit: ${nurseContext?.roomNumber || 'Unknown'}`}
          action={
            <div className="text-right flex flex-col items-end gap-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{currentDate}</p>
              <div className="mt-1 inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 text-blue-700 rounded-xl font-bold text-xs border border-blue-200">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Shift Active
              </div>
            </div>
          }
        />

        {nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE' ? (
          <div><NurseDutyBlock /></div>
        ) : loading ? (
          <div className="text-center text-slate-500 py-12">Loading ICU data...</div>
        ) : (
          <>
            {/* Critical Alerts Banner */}
            {stats?.criticalAlerts?.length > 0 && (
              <div className="bg-rose-50 border-l-4 border-rose-500 p-6 rounded-2xl">
                <div className="flex items-start gap-4">
                  <AlertCircle className="text-rose-500 mt-1" size={24} />
                  <div>
                    <h3 className="text-rose-800 font-bold text-lg">Critical Alerts ({stats.criticalAlerts.length})</h3>
                    <ul className="mt-2 space-y-1">
                      {stats.criticalAlerts.slice(0, 3).map((alert, idx) => (
                        <li key={idx} className="text-rose-700 text-sm font-medium flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-rose-400 rounded-full"></span>
                          {alert.message || alert}
                        </li>
                      ))}
                      {stats.criticalAlerts.length > 3 && (
                        <li className="text-rose-600 text-sm font-semibold mt-2">
                          + {stats.criticalAlerts.length - 3} more critical alerts...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* ================= STATISTICS CARDS ================= */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <NurseStatCard 
                label="ICU Patients"
                value={stats?.patientsInWard || 0}
                icon={Users}
              />
              <NurseStatCard 
                label="Bed Occupancy"
                value={stats?.bedsOccupied || 0}
                trend={`/ ${stats?.bedsTotal || 0} Beds`}
                icon={BedDouble}
                isEmeraldBorder={(stats?.bedsOccupied || 0) > 0}
              />
              <NurseStatCard 
                label="Critical Patients"
                value={stats?.criticalPatientsCount || 0}
                icon={Activity}
                fontColor={(stats?.criticalPatientsCount || 0) > 0 ? 'text-rose-600' : undefined}
                isRedBorder={(stats?.criticalPatientsCount || 0) > 0}
              />
            </div>

            {/* ================= MAIN CONTENT ROW 1 ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* ICU Patient Overview */}
              <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h2 className="text-base font-semibold text-[#061E8A]">ICU Patient Overview</h2>
                  <Link to="/nurse/patients" className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors">
                    View All <ChevronRight size={14} />
                  </Link>
                </div>
                
                {(!stats?.patientsInAssignedArea || stats.patientsInAssignedArea.length === 0) ? (
                  <NurseEmptyState icon={Info} title="No admitted patients" description="No admitted patients in this ICU unit." />
                ) : (
                  <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs">
                        <tr>
                          <th className="px-4 py-3">Bed</th>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Last Vitals</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                        {stats.patientsInAssignedArea.map((patient, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900">{patient.bed}</td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">{patient.name || patient.patientName}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">{patient.diagnosis || 'Diagnosis N/A'}</div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <NurseBadge status={patient.status || "Unknown"} />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-slate-500 font-medium">
                              {patient.lastVitals}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <button
                                onClick={() => navigate(`/nurse/service-charges?patientId=${patient.patientId}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F8FAFC] text-[#061E8A] hover:bg-[#EAF6FF] font-semibold text-xs rounded-lg transition-colors border border-slate-200"
                              >
                                Service Charges
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Sidebar: Activity & Pending */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                  <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Activity className="text-slate-400" size={18} />
                    Recent Activity
                  </h2>
                  <div className="space-y-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                    {stats?.recentWardActivity?.slice(0, 5).map((activity, idx) => (
                      <div key={idx} className="flex gap-4 relative">
                        <div className="w-4 h-4 rounded-full bg-white border-4 border-[#061E8A] z-10 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{activity.description || activity.message}</p>
                          <p className="text-[10px] font-bold text-slate-400 tracking-wider mt-1">{activity.time}</p>
                        </div>
                      </div>
                    ))}
                    {(!stats?.recentWardActivity || stats.recentWardActivity.length === 0) && (
                      <div className="pl-6 text-sm text-slate-500">No recent activity.</div>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                  <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <FileText className="text-slate-400" size={18} />
                    Pending Items
                  </h2>
                  <ul className="space-y-3">
                    {stats?.pendingItemsList?.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                        <div className="w-1.5 h-1.5 mt-1.5 rounded-full bg-orange-400 shrink-0"></div>
                        <span className="text-sm text-slate-700 font-medium">{item.message || item}</span>
                      </li>
                    ))}
                    {(!stats?.pendingItemsList || stats.pendingItemsList.length === 0) && (
                      <p className="text-sm text-slate-500 text-center py-2">All tasks completed.</p>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </NurseLayout>
  );
}
