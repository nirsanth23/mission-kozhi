import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { 
  Users, UserCheck, Clock, Activity, AlertCircle, ChevronRight, Stethoscope
} from "lucide-react";
import toast from "react-hot-toast";
import { getNurseDashboardStats } from "../../../services/nurseService";
import { useNurseProfile } from "../context/NurseProfileContext";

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
      toast.error("Failed to load outpatient dashboard");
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

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-[1400px] mx-auto w-full pb-10">
        
        {/* HEADER */}
        <div className="bg-[#061E8A] text-white rounded-3xl p-8 shadow-md relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col">
            <h1 className="text-3xl font-black mb-1 flex items-center gap-3">
              {isConsultation ? "Consultation Room" : "OPD Unit"} Overview
            </h1>
            <p className="text-[#A5B4FC] font-medium text-[15px] flex items-center gap-2">
              {profile?.name} &bull; {stats?.role?.replace("_", " ")}
            </p>
          </div>
          
          <div className="relative z-10 mt-6 md:mt-0 flex gap-4">
            <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20">
              <p className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider mb-0.5">Location</p>
              <p className="font-bold text-lg leading-tight">{stats?.assignedWard || "Not Assigned"}</p>
            </div>
            {isConsultation && stats?.shiftLabel && (
              <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20">
                <p className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider mb-0.5">Session / Doctor</p>
                <p className="font-bold text-lg leading-tight">{stats?.shiftLabel}</p>
              </div>
            )}
            {!isConsultation && (
              <div className="bg-white/10 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/20">
                <p className="text-xs font-bold text-[#A5B4FC] uppercase tracking-wider mb-0.5">Shift</p>
                <p className="font-bold text-lg leading-tight">{stats?.shiftLabel || "Unknown"}</p>
              </div>
            )}
          </div>
        </div>

        {/* OFF DUTY STATE */}
        {isOffDuty ? (
          <div className="bg-white rounded-3xl p-10 border border-gray-200 shadow-sm text-center flex flex-col items-center justify-center">
            <AlertCircle size={48} className="text-amber-500 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">You are currently Off Duty</h2>
            <p className="text-gray-500">Please check your schedule or contact the head nurse if you believe this is an error.</p>
          </div>
        ) : (
          <>
            {/* KPI CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-300">
                  <Users size={64} className="text-[#061E8A]" />
                </div>
                <div>
                  <h3 className="text-gray-500 font-bold text-[13px] uppercase tracking-wider mb-1">Total Queue</h3>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-black text-gray-900 leading-none">{queue.length}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-sm font-semibold text-gray-600">Routed today</span>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-300">
                  <Clock size={64} className="text-amber-500" />
                </div>
                <div>
                  <h3 className="text-gray-500 font-bold text-[13px] uppercase tracking-wider mb-1">Waiting Assessment</h3>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-black text-gray-900 leading-none">{totalWaiting}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-sm font-semibold text-gray-600">Pending vitals</span>
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:scale-110 transition-transform duration-300">
                  <UserCheck size={64} className="text-emerald-500" />
                </div>
                <div>
                  <h3 className="text-gray-500 font-bold text-[13px] uppercase tracking-wider mb-1">Assessed Today</h3>
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-black text-gray-900 leading-none">{totalAssessed}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-sm font-semibold text-gray-600">Recorded vitals</span>
                </div>
              </div>

            </div>

            {/* QUEUE TABLE */}
            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2 text-gray-900">
                  <Stethoscope className="text-[#061E8A]" size={18} />
                  <h4 className="text-[16px] font-bold tracking-tight">
                    {isConsultation ? "Consultation Queue" : "OPD Queue"}
                  </h4>
                </div>
                <button 
                  onClick={() => navigate('/nurse/patients')}
                  className="text-[12px] font-bold text-[#061E8A] hover:bg-[#061E8A]/5 px-3 py-1.5 rounded-lg transition"
                >
                  View All Patients
                </button>
              </div>

              {loading ? (
                <div className="py-8 text-center">
                  <div className="animate-pulse flex flex-col gap-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-12 bg-gray-100 rounded-xl w-full"></div>)}
                  </div>
                </div>
              ) : queue.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <Users size={32} className="text-gray-400 mb-3" />
                  <p className="text-[14px] font-semibold text-gray-500">No patients in the queue right now.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Patient</th>
                        <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Status</th>
                        <th className="pb-3 text-[11px] font-bold uppercase text-gray-400">Last Vitals</th>
                        <th className="pb-3 text-[11px] font-bold uppercase text-gray-400 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queue.map((p, idx) => {
                        const needsVitals = !p.lastVitals || p.lastVitals === 'N/A' || p.lastVitals === "No records";
                        return (
                          <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <td className="py-4">
                              <p className="text-[13px] font-bold text-gray-900">{p.patientName}</p>
                              <p className="text-[11px] font-medium text-gray-500">{p.patientId}</p>
                            </td>
                            <td className="py-4">
                              <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase ${
                                needsVitals ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                              }`}>
                                {needsVitals ? 'Pending Assessment' : 'Assessed'}
                              </span>
                            </td>
                            <td className="py-4 text-[12px] font-medium text-gray-500">
                              {needsVitals ? "--" : p.lastVitals}
                            </td>
                            <td className="py-4 text-right">
                              <button 
                                onClick={() => navigate(`/nurse/vitals/add`, { state: { patientInfo: p } })}
                                className="inline-flex items-center justify-center gap-1.5 bg-white border border-[#061E8A] text-[#061E8A] hover:bg-[#061E8A] hover:text-white px-3 py-1.5 rounded-lg text-[12px] font-bold transition"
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
