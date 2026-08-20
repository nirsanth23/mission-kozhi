import React, { useState, useEffect } from "react";
import { Scissors, AlertCircle, Calendar, CheckCircle, ChevronRight, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function OTSchedule() {
  const navigate = useNavigate();
  const [surgeries, setSurgeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSurgeries();
    const interval = setInterval(fetchSurgeries, 30000); // Polling every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchSurgeries = async () => {
    try {
      const response = await nurseService.get("/surgeries/today");
      setSurgeries(response.data || []);
      setError(null);
    } catch (err) {
      if (err.response && err.response.status === 403) {
         setError("Access Denied: You do not have the required OT Nurse role.");
      } else {
         setError("Failed to fetch OT Schedule. Make sure you are assigned to an OT today.");
      }
      console.error("Failed to fetch surgeries", err);
    } finally {
      setLoading(false);
    }
  };

  // Deterministic Sorting based on actual Date & Time
  const sortedSurgeries = [...surgeries].sort((a, b) => {
    const parseDateTime = (s) => {
      if (!s.surgery) return 0;
      let dateStr = s.surgery.surgeryDate || new Date().toISOString().split('T')[0];
      let timeStr = s.surgery.startTime || "00:00";
      // Handle "HH:MM:SS" vs "HH:MM"
      if (timeStr.length === 5) timeStr += ":00";
      const dt = new Date(`${dateStr}T${timeStr}`);
      return isNaN(dt.getTime()) ? 0 : dt.getTime();
    };
    return parseDateTime(a) - parseDateTime(b);
  });

  const scheduledCount = surgeries.filter(s => s.surgery?.status === "Scheduled").length;
  const inProgressCount = surgeries.filter(s => s.surgery?.status === "In Progress").length;
  const completedCount = surgeries.filter(s => s.surgery?.status === "Completed").length;
  
  // Extract assigned room from the first surgery if available
  const assignedRoom = surgeries.length > 0 ? surgeries[0].surgery?.otRoom : "your assigned OT Room";
  const now = new Date();

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <NursePageHeader 
          title="Operation Theatre Schedule"
          subtitle={`Today's surgical schedule for ${assignedRoom}`}
          action={
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl shadow-sm border border-slate-200">
                <Calendar size={16} className="text-[#061E8A]" />
                <span className="text-xs font-bold text-slate-700">
                  {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </span>
              </div>
            </div>
          }
        />

        {/* Summary Chips */}
        {!error && !loading && surgeries.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-4">
            <div className="bg-amber-50 border border-amber-200 px-4 py-2 rounded-xl text-center min-w-[120px]">
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Scheduled</p>
              <p className="text-xl font-black text-amber-700 mt-0.5">{scheduledCount}</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 px-4 py-2 rounded-xl text-center min-w-[120px]">
              <p className="text-[10px] font-bold text-[#061E8A] uppercase tracking-wider">In Progress</p>
              <p className="text-xl font-black text-[#061E8A] mt-0.5">{inProgressCount}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl text-center min-w-[120px]">
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Completed</p>
              <p className="text-xl font-black text-emerald-700 mt-0.5">{completedCount}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4 pt-4">
            <div className="h-32 bg-slate-100 rounded-2xl"></div>
            <div className="h-32 bg-slate-100 rounded-2xl"></div>
          </div>
        ) : error ? (
          <div className="bg-rose-50 text-rose-700 p-6 rounded-2xl border border-rose-200 flex items-center gap-3">
            <AlertCircle size={24} />
            <p className="font-semibold">{error}</p>
          </div>
        ) : surgeries.length === 0 ? (
          <NurseEmptyState 
            icon={Calendar} 
            title="No Surgeries Scheduled" 
            description={`No surgeries scheduled for ${assignedRoom} today.`}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {sortedSurgeries.map((item, idx) => {
              const { surgery } = item;
              const isCompleted = surgery.status === "Completed";
              const isInProgress = surgery.status === "In Progress";

              return (
                <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                  <div className={`absolute top-0 left-0 w-1.5 h-full ${isInProgress ? 'bg-amber-500' : isCompleted ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pl-2">
                    
                    {/* Time & Room info */}
                    <div className="flex items-center gap-6 md:w-1/4">
                      <div className="text-center bg-slate-50 px-4 py-3 rounded-xl border border-slate-100 min-w-[100px]">
                        <p className="text-sm font-black text-[#061E8A]">
                          {surgery.startTime ? surgery.startTime.slice(0, 5) : "--:--"}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Scheduled</p>
                      </div>
                      <div>
                        <NurseBadge status={surgery.status} />
                        <div className="flex items-center gap-1.5 mt-2 text-sm font-semibold text-slate-600">
                          <Scissors size={14} className="text-slate-400" />
                          {surgery.otRoom}
                        </div>
                      </div>
                    </div>

                    {/* Patient & Procedure */}
                    <div className="md:w-1/2 flex flex-col gap-1 border-l border-slate-100 pl-6">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#061E8A] text-white text-[10px] font-bold px-2 py-0.5 rounded tracking-wider">
                          {surgery.patientId}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-[#061E8A] transition-colors">{surgery.patientName}</h3>
                      </div>
                      <p className="text-sm font-semibold text-[#061E8A] mt-1">{surgery.procedureName}</p>
                      
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500 font-medium">
                        <span className="flex items-center gap-1.5"><User size={14} className="text-slate-400"/> Dr. {surgery.doctorName || "Unassigned"}</span>
                      </div>

                      {isCompleted && surgery.actualStartTime && surgery.actualEndTime && (
                         <div className="mt-3 bg-slate-50 rounded-xl p-3 flex gap-6 text-xs text-slate-600 font-medium border border-slate-100">
                           <p><span className="font-bold text-slate-700">Started:</span> {new Date(surgery.actualStartTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                           <p><span className="font-bold text-slate-700">Ended:</span> {new Date(surgery.actualEndTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                           <p><span className="font-bold text-slate-700">Duration:</span> {surgery.totalDuration}</p>
                         </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="md:w-1/4 flex justify-end">
                      {isInProgress && (
                        <button 
                          onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                          className="bg-[#061E8A] hover:bg-[#04155f] text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors flex items-center gap-2"
                        >
                          View Intraoperative Care <ChevronRight size={16} />
                        </button>
                      )}
                      
                      {isCompleted && (
                        <button 
                          onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                          className="bg-white hover:bg-slate-50 border border-slate-200 text-[#061E8A] px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm"
                        >
                          <CheckCircle size={16} className="text-emerald-600" />
                          View Nursing Record
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
