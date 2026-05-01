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

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const [todayRes, pastRes, futureRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/schedule/today?nurseId=${nurseId}`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/schedule/past?nurseId=${nurseId}`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/schedule/future?nurseId=${nurseId}`, { headers })
      ]);
      setSchedule(todayRes.data);
      setPastSchedule(pastRes.data);
      setFutureSchedule(futureRes.data);
    } catch (error) {
      console.error("Error fetching schedules:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderAssignmentCard = (assignment, type) => (
    <div key={assignment.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between group">
      <div className="flex items-center gap-5">
        <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
          type === 'past' ? 'bg-gray-100 text-gray-500' : 
          type === 'today' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'
        }`}>
          {assignment.assignmentCategory === 'OPD' ? <Calendar size={28} /> : <MapPin size={28} />}
        </div>
        <div>
          <h3 className="font-bold text-gray-800 text-lg">
            {assignment.wardUnit} {assignment.roomNumber ? `— Room ${assignment.roomNumber}` : ''}
          </h3>
          <div className="flex items-center gap-3 mt-1 text-sm font-medium text-gray-500">
            <span className="flex items-center gap-1"><Clock size={14} /> {assignment.shiftLabel || 'Full Day'}</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span className="text-blue-500">{assignment.assignmentCategory}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{assignment.assignmentDate}</p>
          <p className="text-sm font-bold text-gray-700 mt-1">{assignment.workType || 'General Care'}</p>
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
            <div className="py-20 text-center text-gray-400 font-bold uppercase animate-pulse">Loading Schedule...</div>
          ) : (
            <>
              {activeTab === "today" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <CheckCircle2 className="text-blue-600" /> Today's Assignments
                    </h2>
                    <span className="text-sm font-bold text-gray-400">{new Date().toDateString()}</span>
                  </div>
                  
                  {schedule.hasAssignment ? (
                    <div className="grid gap-4">
                      {schedule.inpatient.map(a => renderAssignmentCard(a, 'today'))}
                      {schedule.outpatient.map(a => renderAssignmentCard(a, 'today'))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-gray-200">
                      <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertCircle size={32} className="text-gray-300" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">No Duty Assigned</h3>
                      <p className="text-gray-400 mt-2 max-w-xs mx-auto text-sm">
                        You have no active assignments for today. Please check your past history or wait for the administrator to deploy you.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "past" && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <History className="text-gray-400" /> Professional History
                  </h2>
                  <div className="grid gap-4">
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient].sort((a,b) => b.assignmentDate.localeCompare(a.assignmentDate)).map(a => renderAssignmentCard(a, 'past'))}
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient].length === 0 && (
                      <div className="text-center py-20 text-gray-400 font-bold uppercase">No past assignments found.</div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "future" && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <FastForward className="text-green-600" /> Upcoming Schedule
                  </h2>
                  <div className="grid gap-4">
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient].sort((a,b) => a.assignmentDate.localeCompare(b.assignmentDate)).map(a => renderAssignmentCard(a, 'future'))}
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient].length === 0 && (
                      <div className="text-center py-20 text-gray-400 font-bold uppercase">No upcoming assignments scheduled.</div>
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
