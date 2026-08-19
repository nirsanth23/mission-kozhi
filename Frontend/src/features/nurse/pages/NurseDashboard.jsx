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
    if (isHeadNurse || isDressingNurse || isIcuNurse) return;
    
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
  }, [isHeadNurse, isDressingNurse, isOTNurse, isIcuNurse, profile]);

  if (isHeadNurse) {
    return <HeadNurseDashboard />;
  }

  if (isDressingNurse) {
    return <NurseDressingDashboard />;
  }

  if (isOTNurse) {
    return <NurseOTDashboard />;
  }

  if (isOutpatientNurse) {
    return <NurseOutpatientDashboard />;
  }

  if (isIcuNurse) {
    return <NurseIcuDashboard />;
  }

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

  if (isHeadNurse) {
    return <HeadNurseDashboard />;
  }

  const now = new Date();

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        
        {/* ================= HEADER ================= */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight leading-tight">
              Good {now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, {formatName(profile?.name)}
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-2">
              {loading ? (
                <span className="animate-pulse bg-gray-200 h-4 w-48 rounded"></span>
              ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
                <>
                  <span className="font-bold text-slate-700">{formatRole(stats.role || profile?.nurseCategory)}</span>
                  <span className="text-slate-300">•</span>
                  <span>No active ward/unit assignment for this shift</span>
                </>
              ) : (
                <>
                  <span className="font-bold text-slate-700">{formatRole(stats.role || profile?.nurseCategory)}</span>
                  <span className="text-slate-300">•</span>
                  <span>{stats.assignedWard}</span>
                  <span className="text-slate-300">•</span>
                  <span>{stats.shiftLabel}</span>
                </>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Patients in Ward */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{getPatientsTitle()}</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-2xl font-black text-[#061E8A] leading-none">
                  {loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.patientsInWard}
                </span>
                <span className="text-xs font-bold text-slate-400">Admitted</span>
              </div>
            </div>
            <div className="w-11 h-11 bg-[#EAF6FF] text-[#061E8A] rounded-full flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
          </div>

          {/* Bed Status */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bed Status</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                {loading || !stats.assignedWard || stats.assignedWard === "Not Assigned" || stats.assignedWard.includes("No active ward") ? (
                  <span className="text-2xl font-black text-slate-400 leading-none">—</span>
                ) : (
                  <>
                    <span className="text-2xl font-black text-[#061E8A] leading-none">
                      {stats.bedsTotal > 0 ? Math.round((stats.bedsOccupied / stats.bedsTotal) * 100) : 0}%
                    </span>
                    <span className="text-xs font-bold text-slate-400">{stats.bedsOccupied} of {stats.bedsTotal} Beds</span>
                  </>
                )}
              </div>
            </div>
            <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
              <BedDouble size={20} />
            </div>
          </div>

          {/* Critical Patients */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Critical Patients</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className={`text-2xl font-black leading-none ${!loading && stats.assignedWard && !stats.assignedWard.includes("No active ward") && stats.criticalPatientsCount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                  {loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.criticalPatientsCount}
                </span>
                <span className="text-xs font-bold text-slate-400">Need Attention</span>
              </div>
            </div>
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${!loading && stats.assignedWard && !stats.assignedWard.includes("No active ward") && stats.criticalPatientsCount > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400'}`}>
              <AlertTriangle size={20} />
            </div>
          </div>

          {/* Pending Items */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending Items</h3>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className={`text-2xl font-black leading-none ${!loading && stats.assignedWard && !stats.assignedWard.includes("No active ward") && stats.pendingTasksCount > 0 ? 'text-orange-500' : 'text-slate-400'}`}>
                  {loading || !stats.assignedWard || stats.assignedWard.includes("No active ward") ? "—" : stats.pendingTasksCount}
                </span>
                <span className="text-xs font-bold text-slate-400">Actions</span>
              </div>
            </div>
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${!loading && stats.assignedWard && !stats.assignedWard.includes("No active ward") && stats.pendingTasksCount > 0 ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400'}`}>
              <Activity size={20} />
            </div>
          </div>
        </div>
            {/* ================= MAIN CONTENT ROW 1 ================= */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Patients in Assigned Ward/Unit */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-gray-900">
                <Users className="text-[#061E8A]" size={18} />
                <h4 className="text-[16px] font-bold tracking-tight text-[#061E8A]">{getPatientsTitle()}</h4>
              </div>
              {!loading && stats.patientsInAssignedArea.length > 0 && (
                <button onClick={() => navigate("/nurse/patients")} className="text-[12px] font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors outline-none cursor-pointer bg-transparent border-none">
                  View All <ArrowRight size={14} />
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-6 text-center">
                <div className="animate-pulse flex flex-col gap-3">
                  {[1, 2, 3].map(i => <div key={i} className="h-10 bg-gray-100 rounded-lg w-full"></div>)}
                </div>
              </div>
            ) : !stats.assignedWard || stats.assignedWard === "Not Assigned" || stats.assignedWard.includes("No active ward") ? (
              <div className="py-6 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <Info size={28} className="text-gray-400 mb-2" />
                <p className="text-[13px] font-semibold text-gray-500">No active ward/unit assignment for this shift.</p>
              </div>
            ) : stats.patientsInAssignedArea.length === 0 ? (
              <div className="py-6 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <BedDouble size={28} className="text-gray-400 mb-2" />
                <p className="text-[13px] font-semibold text-gray-500">No admitted patients in {stats.assignedWard}.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="pb-3 text-[11px] font-bold uppercase text-gray-400 pl-2">Room/Bed</th>
                      <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Patient</th>
                      <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Status</th>
                      <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Last Vitals</th>
                      <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Alert</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.patientsInAssignedArea.slice(0, 8).map((p, idx) => (
                      <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="py-3 pl-2 text-[13px] font-bold text-gray-700">{p.room}</td>
                        <td className="py-3 text-[13px] font-semibold text-gray-900">{p.patientName}</td>
                        <td className="py-3">
                          <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase ${
                            (!p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records") ? 'bg-gray-200 text-gray-700' :
                            p.status?.toLowerCase() === 'critical' ? 'bg-rose-100 text-rose-700' : 
                            p.status?.toLowerCase() === 'stable' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {(!p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records") ? "Not Assessed" : (p.status || "Status Not Set")}
                          </span>
                        </td>
                        <td className="py-3 text-[12px] font-medium text-gray-500">{p.lastVitals}</td>
                        <td className="py-3 text-[12px] font-medium text-rose-600">{p.alert || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Critical Alerts */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
              <AlertTriangle className="text-rose-500" size={18} />
              <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Critical Alerts</h4>
            </div>

            {loading ? (
              <div className="py-6 text-center">
                <div className="animate-pulse flex flex-col gap-3">
                  {[1, 2].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl w-full"></div>)}
                </div>
              </div>
            ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
              <div className="py-6 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <Info size={28} className="text-gray-400 mb-2" />
                <p className="text-[13px] font-semibold text-gray-500">Available when a ward/unit is assigned.</p>
              </div>
            ) : stats.criticalAlerts.length === 0 ? (
              <div className="py-6 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <CheckCheck size={28} className="text-emerald-400 mb-2" />
                <p className="text-[13px] font-semibold text-gray-500">No critical patient alerts</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {stats.criticalAlerts.map((a, idx) => (
                  <div key={idx} className="p-3 bg-rose-50 border-l-[3px] border-rose-500 rounded-r-xl">
                    <h5 className="text-[13px] font-bold text-gray-900 leading-tight mb-1">{a.room} - {a.patientName}</h5>
                    <p className="text-[12px] font-medium text-rose-700">{a.message}</p>
                    <p className="text-[10px] font-bold text-gray-400 uppercase mt-1">Recorded: {a.minutesAgo}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ================= MAIN CONTENT ROW 2 ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Pending Items */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
              <Activity className="text-orange-500" size={18} />
              <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Pending Items</h4>
            </div>
            
            {loading ? (
              <div className="py-4 text-center">
                <div className="animate-pulse flex flex-col gap-2">
                  <div className="h-4 bg-gray-100 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                </div>
              </div>
            ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
              <div className="py-4 text-center text-[13px] font-medium text-gray-400 italic">Available when a ward/unit is assigned.</div>
            ) : stats.pendingItemsList.length === 0 ? (
              <div className="py-4 text-center text-[13px] font-medium text-gray-400 italic">No pending items.</div>
            ) : (
              <ul className="flex flex-col gap-3">
                {stats.pendingItemsList.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[13px] font-medium text-gray-700">
                    <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
                    <span>{item.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent Ward Activity */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
              <Clock className="text-[#061E8A]" size={18} />
              <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Recent Ward Activity</h4>
            </div>
            
            {loading ? (
              <div className="py-4 text-center">
                <div className="animate-pulse flex flex-col gap-4">
                  <div className="h-6 bg-gray-100 rounded w-full"></div>
                  <div className="h-6 bg-gray-100 rounded w-3/4"></div>
                </div>
              </div>
            ) : !stats.assignedWard || stats.assignedWard.includes("No active ward") ? (
              <div className="py-4 text-center text-[13px] font-medium text-gray-400 italic">Available when a ward/unit is assigned.</div>
            ) : stats.recentWardActivity.length === 0 ? (
              <div className="py-4 text-center text-[13px] font-medium text-gray-400 italic">No recent activity today.</div>
            ) : (
              <ul className="flex flex-col gap-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100">
                {stats.recentWardActivity.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-4 relative">
                    <div className="w-[16px] h-[16px] rounded-full bg-white border-[4px] border-[#061E8A] z-10 shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-[13px] font-bold text-gray-800">{act.message}</span>
                      <span className="text-[11px] font-bold text-gray-400 tracking-wider">{act.time}</span>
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
