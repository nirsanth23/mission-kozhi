import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  ChevronRight, 
  History, 
  FastForward, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseSchedule() {
  const [activeTab, setActiveTab] = useState("today");
  const [schedule, setSchedule] = useState({ inpatient: [], outpatient: [], hasAssignment: false });
  const [pastSchedule, setPastSchedule] = useState({ inpatient: [], outpatient: [] });
  const [futureSchedule, setFutureSchedule] = useState({ inpatient: [], outpatient: [] });
  const [loading, setLoading] = useState(true);

  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  const nurseId = session?.username || '';
  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
  const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

  useEffect(() => {
    fetchSchedules();
  }, []);

  // WHY: This component fetches 3 distinct timelines (Past, Today, Future) to give the nurse a complete overview of their hospital deployments.
  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const [todayRes, pastRes, futureRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/schedule/today?nurseId=${nurseId}`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/schedule/past?nurseId=${nurseId}`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/schedule/future?nurseId=${nurseId}`, { headers })
      ]);
      
      // Normalize today's data
      const normalizedToday = {
        inpatient: todayRes.data.inpatient || [],
        outpatient: (todayRes.data.outpatient || []).map(oa => ({
          ...oa,
          assignmentCategory: 'OPD',
          wardUnit: oa.roomName,
          roomNumber: null,
          workType: `Assisting Dr. ${oa.doctorName || 'N/A'}`
        })),
        // WHY: We check if ANY data exists to toggle the "No Active Duty" placeholder UI.
        hasAssignment: (todayRes.data.inpatient?.length > 0) || (todayRes.data.outpatient?.length > 0)
      };
      
      // Normalize past data
      const normalizedPast = {
        inpatient: pastRes.data.inpatient || [],
        outpatient: (pastRes.data.outpatient || []).map(oa => ({
          ...oa,
          assignmentCategory: 'OPD',
          wardUnit: oa.roomName,
          roomNumber: null,
          workType: `Assisting Dr. ${oa.doctorName || 'N/A'}`
        }))
      };

      // Normalize future data
      const normalizedFuture = {
        inpatient: futureRes.data.inpatient || [],
        outpatient: (futureRes.data.outpatient || []).map(oa => ({
          ...oa,
          assignmentCategory: 'OPD',
          wardUnit: oa.roomName,
          roomNumber: null,
          workType: `Assisting Dr. ${oa.doctorName || 'N/A'}`
        }))
      };

      setSchedule(normalizedToday);
      setPastSchedule(normalizedPast);
      setFutureSchedule(normalizedFuture);
    } catch (error) {
      console.error("Error fetching schedules:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderAssignmentCard = (assignment, type) => (
    <div key={assignment.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group">
      <div className="flex items-center gap-5">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
          type === 'past' ? 'bg-gray-100 text-gray-500' : 
          type === 'today' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
        }`}>
          {assignment.assignmentCategory === 'OPD' ? <Calendar size={28} /> : <MapPin size={28} />}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-800 text-lg">
              {assignment.wardUnit} {assignment.roomNumber ? `— Room ${assignment.roomNumber}` : ''}
            </h3>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
              assignment.assignmentCategory === 'OPD' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
            }`}>
              {assignment.assignmentCategory}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-sm font-medium text-gray-500">
            <span className="flex items-center gap-1"><Clock size={14} /> {assignment.shiftLabel || 'Full Day'}</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span className="text-gray-400">{assignment.status || 'Active'}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            {assignment.assignmentDate || assignment.startDate || 'No Date'}
          </p>
          <p className="text-sm font-bold text-[#3D56A9] mt-1">{assignment.workType || 'General Care'}</p>
        </div>
        <div className="p-2 rounded-full bg-gray-50 text-gray-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
          <ChevronRight size={20} />
        </div>
      </div>
    </div>
  );

  return (
    <NurseLayout title="My Duty Schedule">
      <div className="flex flex-col gap-8">
        {/* TABS HEADER */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 w-fit">
          <TabButton 
            active={activeTab === "past"} 
            onClick={() => setActiveTab("past")} 
            icon={<History size={18} />} 
            label="Past History" 
          />
          <TabButton 
            active={activeTab === "today"} 
            onClick={() => setActiveTab("today")} 
            icon={<Calendar size={18} />} 
            label="Today's Duty" 
          />
          <TabButton 
            active={activeTab === "future"} 
            onClick={() => setActiveTab("future")} 
            icon={<FastForward size={18} />} 
            label="Upcoming" 
          />
        </div>

        {/* CONTENT */}
        <div className="space-y-6">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-10 w-10 border-4 border-[#53B4E4] border-t-transparent rounded-full mb-4"></div>
              <div className="text-gray-400 font-bold uppercase tracking-widest text-sm">Syncing with Central Registry...</div>
            </div>
          ) : (
            <>
              {activeTab === "today" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        <CheckCircle2 className="text-blue-600" /> Current Assignments
                      </h2>
                      <p className="text-xs text-gray-400 font-medium ml-8">Real-time status from Ward Administrator</p>
                    </div>
                    <div className="bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm text-sm font-bold text-gray-600">
                      {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                  
                  {schedule.hasAssignment ? (
                    <div className="grid gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      {schedule.inpatient.map(a => renderAssignmentCard(a, 'today'))}
                      {schedule.outpatient.map(a => renderAssignmentCard(a, 'today'))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-[2rem] p-16 text-center border-2 border-dashed border-gray-200">
                      <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={40} className="text-gray-300" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-400 uppercase tracking-widest">No Active Duty Assigned</h3>
                      <p className="text-gray-400 mt-3 max-w-sm mx-auto text-sm leading-relaxed">
                        There are no room or ward assignments found for your ID today. 
                        Please contact the Ward In-Charge if this is an error.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "past" && (
                <div className="space-y-6">
                  <div className="flex flex-col">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <History className="text-gray-400" /> Professional Service Record
                    </h2>
                    <p className="text-xs text-gray-400 font-medium ml-8">Historical log of completed ward deployments</p>
                  </div>
                  <div className="grid gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient].sort((a,b) => b.assignmentDate?.localeCompare(a.assignmentDate) || 0).map(a => renderAssignmentCard(a, 'past'))}
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient].length === 0 && (
                      <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 text-gray-400 font-bold uppercase tracking-widest text-xs">
                        No previous records found in the registry.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "future" && (
                <div className="space-y-6">
                  <div className="flex flex-col">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <FastForward className="text-green-600" /> Upcoming Deployments
                    </h2>
                    <p className="text-xs text-gray-400 font-medium ml-8">Scheduled assignments for the coming days</p>
                  </div>
                  <div className="grid gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient].sort((a,b) => a.assignmentDate?.localeCompare(b.assignmentDate) || 0).map(a => renderAssignmentCard(a, 'future'))}
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient].length === 0 && (
                      <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 text-gray-400 font-bold uppercase tracking-widest text-xs">
                        No future deployments have been scheduled yet.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </NurseLayout>
  );
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
        active 
          ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
          : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
