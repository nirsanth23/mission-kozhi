import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Clock, Users, Activity, AlertTriangle, ChevronRight, CheckCheck, Info, BedDouble, ArrowRight
} from "lucide-react";
import {
  getNurseDashboardStats,
} from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseDashboard from "./HeadNurseDashboard";
import NurseDressingDashboard from "./NurseDressingDashboard";
import NurseOTDashboard from "./NurseOTDashboard";
import NurseOutpatientDashboard from "./NurseOutpatientDashboard";
import NurseIcuDashboard from "./NurseIcuDashboard";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const { assignmentType, profile, nurseContext } = useNurseProfile();

  const isHeadNurse = assignmentType === 'HEAD_NURSE';
  const isDressingNurse = assignmentType === 'DRESSING_NURSE';
  const isOTNurse = profile?.nurseCategory === 'OT_NURSE' || profile?.nurseType === 'OT_NURSE' || profile?.role === 'OT_NURSE';
  const isOutpatientNurse = assignmentType === 'OUTPATIENT_NURSE' || assignmentType === 'CONSULTATION_NURSE';
  const isIcuNurse = assignmentType === 'ICU_NURSE' || profile?.nurseCategory === 'ICU_NURSE';

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    role: "",
    shiftLabel: "",
    assignedWard: "",
    patientsInWard: 0,
    bedsOccupied: 0,
    bedsTotal: 0,
    criticalPatientsCount: 0,
    pendingTasksCount: 0,
    patientsInAssignedArea: [],
    criticalAlerts: [],
    recentWardActivity: [],
    pendingItemsList: []
  });

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || profile?.nurseId || profile?.id || "N-001";
  };

  useEffect(() => {
    if (isHeadNurse || isDressingNurse || isIcuNurse || isOTNurse || isOutpatientNurse) return;
    
    const fetchDashboardData = async () => {
      try {
        const nurseId = getNurseId();
        const statsResponse = await getNurseDashboardStats(nurseId);
        
        if (statsResponse.data) {
          setStats(statsResponse.data);
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isHeadNurse, isDressingNurse, isOTNurse, isIcuNurse, isOutpatientNurse, profile]);

  if (isHeadNurse) return <HeadNurseDashboard />;
  if (isDressingNurse) return <NurseDressingDashboard />;
  if (isOTNurse) return <NurseOTDashboard />;
  if (isOutpatientNurse) return <NurseOutpatientDashboard />;
  if (isIcuNurse) return <NurseIcuDashboard />;

  const formatName = (name) => {
    if (!name) return "Nurse";
    return name.replace(/\sstaff$/i, '').trim();
  };

  const formatRole = (roleStr) => {
    let rawRole = roleStr;
    if (!rawRole || rawRole === 'IDLE_NURSE' || rawRole === 'Nurse' || rawRole === 'STAFF_NURSE') {
      rawRole = profile?.nurseCategory || profile?.nurseType || profile?.role || assignmentType || stats?.role || "Staff Nurse";
    }
    if (rawRole === 'IDLE_NURSE') {
      rawRole = profile?.nurseCategory || profile?.nurseType || "Staff Nurse";
    }
    
    const cleaned = String(rawRole).replace(/_/g, ' ').trim();
    return cleaned
      .split(' ')
      .map(w => {
        const up = w.toUpperCase();
        if (up === 'OT' || up === 'ICU' || up === 'OPD' || up === 'ER') return up;
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(' ');
  };

  const getPatientsTitle = () => {
    const role = (stats.role || profile?.nurseCategory || "").toLowerCase();
    if (role.includes("icu")) return "Patients in ICU";
    if (role.includes("dressing")) return "Patients in Room";
    if (role.includes("opd") || role.includes("triage") || role.includes("outpatient")) return "Patients in OPD";
    if (role.includes("ot") || role.includes("theater")) return "OT Patients";
    return "Patients in Ward";
  };

  const now = new Date();

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title={`Good ${now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, ${formatName(profile?.name)}`}
          subtitle={
            loading ? "Loading assignment..." :
            (!stats.assignedWard || stats.assignedWard.includes("No active ward")) ? 
              `${formatRole(stats.role || profile?.nurseCategory)} • No active ward/unit assignment for this shift` :
              `${formatRole(stats.role || profile?.nurseCategory)} • ${stats.assignedWard} • ${stats.shiftLabel}`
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
          <div><NurseDutyBlock /></div>
        ) : (
          <>
            {/* ================= STATISTICS CARDS ================= */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <NurseStatCard 
                label={getPatientsTitle()}
                value={loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.patientsInWard}
                trend="Admitted"
                icon={Users}
              />
              <NurseStatCard 
                label="Bed Status"
                value={loading || !stats.assignedWard || stats.assignedWard === "Not Assigned" || stats.assignedWard.includes("No active ward") ? "—" : `${stats.bedsTotal > 0 ? Math.round((stats.bedsOccupied / stats.bedsTotal) * 100) : 0}%`}
                trend={`${stats.bedsOccupied} of ${stats.bedsTotal} Beds`}
                isEmeraldBorder={stats.bedsOccupied > 0}
                icon={BedDouble}
              />
              <NurseStatCard 
                label="Critical Patients"
                value={loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.criticalPatientsCount}
                trend="Need Attention"
                fontColor={!loading && stats.criticalPatientsCount > 0 ? 'text-rose-600' : undefined}
                isRedBorder={!loading && stats.criticalPatientsCount > 0}
                icon={AlertTriangle}
              />
              <NurseStatCard 
                label="Pending Items"
                value={loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.pendingTasksCount}
                trend="Actions"
                fontColor={!loading && stats.pendingTasksCount > 0 ? 'text-orange-500' : undefined}
                isOrangeBorder={!loading && stats.pendingTasksCount > 0}
                icon={Activity}
              />
            </div>

            {/* ================= MAIN CONTENT ROW 1 ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Patients in Assigned Ward/Unit */}
              <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Users className="text-[#061E8A]" size={18} />
                    <h4 className="text-base font-semibold text-slate-900">{getPatientsTitle()}</h4>
                  </div>
                  {!loading && stats.patientsInAssignedArea.length > 0 && (
                    <button onClick={() => navigate("/nurse/patients")} className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors outline-none cursor-pointer bg-transparent border-none">
                      View All <ArrowRight size={14} />
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="py-6 text-center">
                    <div className="animate-pulse flex flex-col gap-3">
                      {[1, 2, 3].map(i => <div key={i} className="h-10 bg-slate-100 rounded-lg w-full"></div>)}
                    </div>
                  </div>
                ) : !stats.assignedWard || stats.assignedWard === "Not Assigned" || stats.assignedWard.includes("No active ward") ? (
                  <NurseEmptyState icon={Info} title="No active assignment" description="No active ward/unit assignment for this shift." />
                ) : stats.patientsInAssignedArea.length === 0 ? (
                  <NurseEmptyState icon={BedDouble} title="No patients" description={`No admitted patients in ${stats.assignedWard}.`} />
                ) : (
                  <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs">
                        <tr>
                          <th className="px-4 py-3">Room/Bed</th>
                          <th className="px-4 py-3">Patient</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Last Vitals</th>
                          <th className="px-4 py-3">Alert</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                        {stats.patientsInAssignedArea.slice(0, 8).map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-semibold text-slate-900">{p.room}</td>
                            <td className="px-4 py-3">{p.patientName}</td>
                            <td className="px-4 py-3">
                              {(!p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records") ? (
                                <NurseBadge status="Not Assessed" />
                              ) : (
                                <NurseBadge status={p.status || "Unknown"} />
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-500">{p.lastVitals}</td>
                            <td className="px-4 py-3 text-rose-600 font-semibold">{p.alert || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Critical Alerts */}
              <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <AlertTriangle className="text-rose-500" size={18} />
                  <h4 className="text-base font-semibold text-slate-900">Critical Alerts</h4>
                </div>

                {loading ? (
                  <div className="py-6 text-center">
                    <div className="animate-pulse flex flex-col gap-3">
                      {[1, 2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl w-full"></div>)}
                    </div>
                  </div>
                ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
                   <NurseEmptyState icon={Info} title="No active assignment" description="Available when a ward/unit is assigned." />
                ) : stats.criticalAlerts.length === 0 ? (
                  <div className="py-6 flex flex-col items-center justify-center text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <CheckCheck size={28} className="text-emerald-400 mb-2" />
                    <p className="text-xs font-semibold text-slate-500">No critical patient alerts</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {stats.criticalAlerts.map((a, idx) => (
                      <div key={idx} className="p-4 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl">
                        <h5 className="text-sm font-bold text-slate-900 mb-1">{a.room} - {a.patientName}</h5>
                        <p className="text-xs font-medium text-rose-700">{a.message}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mt-2">Recorded: {a.minutesAgo}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ================= MAIN CONTENT ROW 2 ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Pending Items */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Activity className="text-orange-500" size={18} />
                  <h4 className="text-base font-semibold text-slate-900">Pending Items</h4>
                </div>
                
                {loading ? (
                  <div className="py-4 text-center">
                    <div className="animate-pulse flex flex-col gap-2">
                      <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                      <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                    </div>
                  </div>
                ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
                  <div className="py-4 text-center text-xs font-medium text-slate-400 italic">Available when a ward/unit is assigned.</div>
                ) : stats.pendingItemsList.length === 0 ? (
                  <div className="py-4 text-center text-xs font-medium text-slate-400 italic">No pending items.</div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {stats.pendingItemsList.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm font-medium text-slate-700">
                        <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
                        <span>{item.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Recent Ward Activity */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Clock className="text-[#061E8A]" size={18} />
                  <h4 className="text-base font-semibold text-slate-900">Recent Ward Activity</h4>
                </div>
                
                {loading ? (
                  <div className="py-4 text-center">
                    <div className="animate-pulse flex flex-col gap-4">
                      <div className="h-6 bg-slate-100 rounded w-full"></div>
                      <div className="h-6 bg-slate-100 rounded w-3/4"></div>
                    </div>
                  </div>
                ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
                  <div className="py-4 text-center text-xs font-medium text-slate-400 italic">Available when a ward/unit is assigned.</div>
                ) : stats.recentWardActivity.length === 0 ? (
                  <div className="py-4 text-center text-xs font-medium text-slate-400 italic">No recent activity today.</div>
                ) : (
                  <ul className="flex flex-col gap-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                    {stats.recentWardActivity.map((act, idx) => (
                      <li key={idx} className="flex items-start gap-4 relative">
                        <div className="w-[16px] h-[16px] rounded-full bg-white border-[4px] border-[#061E8A] z-10 shrink-0 mt-0.5" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-800">{act.message}</span>
                          <span className="text-[10px] font-bold text-slate-400 tracking-wider mt-1">{act.time}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}

      </div>
    </NurseLayout>
  );
}
