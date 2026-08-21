import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { 
  Users, UserCheck, Clock, AlertCircle, ChevronRight, Stethoscope
} from "lucide-react";
import { getNurseDashboardStats } from "../../../services/nurseService";
import { useNurseProfile } from "../context/NurseProfileContext";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { customSwal } from "../../../utils/customSwal";


const formatLastVitalsTime = (dateString) => {
  if (!dateString || dateString === 'N/A' || dateString === 'No records') return '--';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // fallback if it's already formatted
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch (e) {
    return dateString;
  }
};

export default function NurseOutpatientDashboard() {
  const { profile } = useNurseProfile();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.nurseId) {
      loadStats();
    }
  }, [profile]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const res = await getNurseDashboardStats(profile.nurseId);
      if (res.data) {
        setStats(res.data);
      }
    } catch (error) {
      console.error("Dashboard fetch error:", error);
      customSwal.fire({ title: 'Error', text: "Failed to load outpatient dashboard", icon: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const isConsultation = stats?.role === "CONSULTATION_NURSE";
  const isOffDuty = stats?.role === "OUTPATIENT_NURSE" && stats?.shiftLabel === "Off Duty";

  // Aggregate outpatient stats based on queue
  const queue = stats?.patientsInAssignedArea || [];
  const totalWaiting = queue.filter(p => !p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records").length;
  const totalAssessed = queue.filter(p => p.lastVitals && p.lastVitals !== 'N/A' && p.lastVitals !== "No records").length;
  const now = new Date();

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-10">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title={isConsultation ? "Consultation Room Overview" : "OPD Unit Overview"}
          subtitle={`${profile?.name} • ${stats?.role?.replace("_", " ")}`}
          action={
            <div className="flex gap-4 items-end">
              <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex flex-col items-end">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location</span>
                <span className="font-bold text-sm text-slate-900">{stats?.assignedWard || "Not Assigned"}</span>
              </div>
              {isConsultation && stats?.shiftLabel && (
                <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Session / Doctor</span>
                  <span className="font-bold text-sm text-slate-900">{stats?.shiftLabel}</span>
                </div>
              )}
              {!isConsultation && (
                <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Shift</span>
                  <span className="font-bold text-sm text-slate-900">{stats?.shiftLabel || "Unknown"}</span>
                </div>
              )}
            </div>
          }
        />

        {/* OFF DUTY STATE */}
        {isOffDuty ? (
          <NurseEmptyState 
            icon={AlertCircle} 
            title="You are currently Off Duty" 
            description="Please check your schedule or contact the head nurse if you believe this is an error."
          />
        ) : (
          <>
            {/* KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <NurseStatCard 
                label="Total Queue"
                value={queue.length}
                trend="Routed today"
                icon={Users}
              />
              <NurseStatCard 
                label="Waiting Assessment"
                value={totalWaiting}
                trend="Pending vitals"
                icon={Clock}
                fontColor={totalWaiting > 0 ? 'text-amber-500' : undefined}
                isOrangeBorder={totalWaiting > 0}
              />
              <NurseStatCard 
                label="Assessed Today"
                value={totalAssessed}
                trend="Recorded vitals"
                icon={UserCheck}
                fontColor={totalAssessed > 0 ? 'text-emerald-500' : undefined}
                isEmeraldBorder={totalAssessed > 0}
              />
            </div>

            {/* QUEUE TABLE */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Stethoscope className="text-[#061E8A]" size={18} />
                  <h4 className="text-base font-semibold text-slate-900">
                    {isConsultation ? "Consultation Queue" : "OPD Queue"}
                  </h4>
                </div>
                <button 
                  onClick={() => navigate('/nurse/patients')}
                  className="text-xs font-bold text-[#061E8A] hover:underline transition bg-transparent border-none cursor-pointer"
                >
                  View All Patients
                </button>
              </div>

              {loading ? (
                <div className="py-8 text-center">
                  <div className="animate-pulse flex flex-col gap-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl w-full"></div>)}
                  </div>
                </div>
              ) : queue.length === 0 ? (
                <NurseEmptyState 
                  icon={Users} 
                  title="Queue is empty" 
                  description="No patients in the queue right now." 
                />
              ) : (
                <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3">Patient</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Last Vitals</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                      {queue.map((p, idx) => {
                        const needsVitals = !p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records";
                        return (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{p.patientName}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">{p.patientId}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <NurseBadge status={needsVitals ? 'Pending' : 'Completed'} />
                            </td>
                            <td className="px-4 py-3 text-slate-500">
                              {needsVitals ? "--" : formatLastVitalsTime(p.lastVitals)}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <button 
                                onClick={() => navigate(`/nurse/outpatient-vitals/add/${p.patientId}`, { state: { patientInfo: p } })}
                                className="inline-flex items-center justify-center gap-1.5 bg-white border border-[#061E8A] text-[#061E8A] hover:bg-[#061E8A] hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition"
                              >
                                {needsVitals ? "Record Vitals" : "View"} <ChevronRight size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </>
        )}
      </div>
    </NurseLayout>
  );
}
