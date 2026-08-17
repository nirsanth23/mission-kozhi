import React, { useState, useEffect } from "react";
import { Scissors, AlertCircle, Clock, Calendar, CheckCircle, ChevronRight, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import toast from "react-hot-toast";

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

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "in progress":
        return "bg-blue-100 text-[#061E8A] border-blue-200";
      case "completed":
        return "bg-green-100 text-green-700 border-green-200";
      case "scheduled":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-32 bg-gray-200 rounded-xl"></div>
            <div className="h-32 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </NurseLayout>
    );
  }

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

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-2">
              <Scissors size={24} />
              Operation Theatre Schedule
            </h1>
            <p className="text-sm text-gray-500 font-medium mt-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <p className="text-xs font-bold text-[#061E8A] bg-[#061E8A]/10 inline-block px-2 py-1 rounded mt-2">
              Today's surgical schedule for {assignedRoom}
            </p>
          </div>
          
          {/* Summary Chips */}
          {!error && surgeries.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="bg-yellow-50 border border-yellow-200 px-4 py-2 rounded-xl text-center">
                <p className="text-xs font-bold text-yellow-600 uppercase">Scheduled</p>
                <p className="text-lg font-black text-yellow-700">{scheduledCount}</p>
              </div>
              <div className="bg-blue-50 border border-blue-200 px-4 py-2 rounded-xl text-center">
                <p className="text-xs font-bold text-[#061E8A] uppercase">In Progress</p>
                <p className="text-lg font-black text-[#061E8A]">{inProgressCount}</p>
              </div>
              <div className="bg-green-50 border border-green-200 px-4 py-2 rounded-xl text-center">
                <p className="text-xs font-bold text-green-600 uppercase">Completed</p>
                <p className="text-lg font-black text-green-700">{completedCount}</p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-3">
            <AlertCircle size={20} />
            <p className="font-semibold text-sm">{error}</p>
          </div>
        )}

        {!error && surgeries.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar size={32} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">No Surgeries Scheduled</h3>
            <p className="text-gray-500 text-sm">No surgeries scheduled for {assignedRoom} today.</p>
          </div>
        )}

        {!error && surgeries.length > 0 && (
          <div className="grid grid-cols-1 gap-4">
            {sortedSurgeries.map((item, idx) => {
              const { surgery } = item;
              const isCompleted = surgery.status === "Completed";
              const isInProgress = surgery.status === "In Progress";

              return (
                <div key={idx} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    
                    {/* Time & Room info */}
                    <div className="flex items-center gap-6 md:w-1/4">
                      <div className="text-center bg-gray-50 px-4 py-3 rounded-xl border border-gray-100 min-w-[100px]">
                        <p className="text-sm font-black text-[#061E8A]">
                          {surgery.startTime ? surgery.startTime.slice(0, 5) : "--:--"}
                        </p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Scheduled</p>
                      </div>
                      <div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(surgery.status)}`}>
                          {surgery.status}
                        </span>
                        <div className="flex items-center gap-1.5 mt-2 text-sm font-semibold text-gray-600">
                          <Scissors size={14} className="text-gray-400" />
                          {surgery.otRoom}
                        </div>
                      </div>
                    </div>

                    {/* Patient & Procedure */}
                    <div className="md:w-1/2 flex flex-col gap-1 border-l border-gray-100 pl-6">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#061E8A] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          {surgery.patientId}
                        </span>
                        <h3 className="text-base font-black text-gray-900">{surgery.patientName}</h3>
                      </div>
                      <p className="text-sm font-bold text-[#061E8A] mt-1">{surgery.procedureName}</p>
                      
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 font-medium">
                        <span className="flex items-center gap-1"><User size={12}/> Dr. {surgery.doctorName || "Unassigned"}</span>
                      </div>

                      {isCompleted && surgery.actualStartTime && surgery.actualEndTime && (
                         <div className="mt-3 bg-gray-50 rounded-lg p-2 flex gap-4 text-xs text-gray-600 border border-gray-100">
                           <p><strong>Started:</strong> {new Date(surgery.actualStartTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                           <p><strong>Ended:</strong> {new Date(surgery.actualEndTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</p>
                           <p><strong>Duration:</strong> {surgery.totalDuration}</p>
                         </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="md:w-1/4 flex justify-end">
                      {isInProgress && (
                        <button 
                          onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                          className="bg-[#061E8A] hover:bg-[#041B83] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-md transition active:scale-95 flex items-center gap-2"
                        >
                          View Intraoperative Care <ChevronRight size={16} />
                        </button>
                      )}
                      
                      {isCompleted && (
                        <button 
                          onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                          className="bg-white hover:bg-gray-50 border border-gray-200 text-[#061E8A] px-5 py-2.5 rounded-xl text-sm font-bold transition active:scale-95 flex items-center gap-2"
                        >
                          <CheckCircle size={16} className="text-green-600" />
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
