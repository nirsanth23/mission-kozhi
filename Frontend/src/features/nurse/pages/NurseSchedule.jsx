import React, { useState, useEffect } from "react";
import {
  getNurseScheduleToday,
  getNurseSchedulePast,
  getNurseScheduleFuture
} from "../../../services/nurseService";
import { Calendar, Clock, MapPin, ChevronRight, History, FastForward, CheckCircle2, AlertCircle, Users, Scissors } from "lucide-react";
import { Link } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseSchedule from "./HeadNurseSchedule";

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm text-xs font-bold text-gray-600 flex items-center gap-2">
      <Clock size={14} className="text-[#061E8A]" />
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-gray-300">|</span>
      <span className="text-[#061E8A]">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

export default function NurseSchedule() {
  return <NurseScheduleInternal />;
}

function NurseScheduleInternal() {
  const { profile, assignmentType } = useNurseProfile();
  const isOTNurse = profile?.nurseCategory === 'OT_NURSE';

  const [activeTab, setActiveTab] = useState("today");
  const [loading, setLoading] = useState(true);
  const [schedule, setSchedule] = useState({ hasAssignment: false, inpatient: [], outpatient: [] });
  const [pastSchedule, setPastSchedule] = useState({ inpatient: [], outpatient: [] });
  const [futureSchedule, setFutureSchedule] = useState({ inpatient: [], outpatient: [] });

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  useEffect(() => { fetchSchedule(); }, []);

  const fetchSchedule = async () => {
    setLoading(true);
    try {
      const nurseId = getNurseId();
      if (!nurseId) return;

      const [todayRes, pastRes, futureRes] = await Promise.all([
        getNurseScheduleToday(nurseId).catch(() => ({ data: {} })),
        getNurseSchedulePast(nurseId).catch(() => ({ data: {} })),
        getNurseScheduleFuture(nurseId).catch(() => ({ data: {} }))
      ]);

      const todayData = todayRes.data || {};
      const pastData = pastRes.data || {};
      const futureData = futureRes.data || {};

      setSchedule({
        hasAssignment: todayData.hasAssignment || (todayData.inpatient?.length > 0 || todayData.outpatient?.length > 0),
        inpatient: todayData.inpatient || [],
        outpatient: todayData.outpatient || []
      });

      setPastSchedule({
        inpatient: pastData.inpatient || [],
        outpatient: pastData.outpatient || []
      });

      setFutureSchedule({
        inpatient: futureData.inpatient || [],
        outpatient: futureData.outpatient || []
      });
    } catch (error) {
      console.error("Error fetching schedule:", error);
    } finally {
      setLoading(false);
    }
  };

  const renderAssignmentCard = (assignment) => {
    const isOPD = assignment.assignmentCategory === 'OPD';
    let displayUnit = assignment.wardUnit;
    
    // Rewrite "Ward X" to "OT Room X" for OT nurses, unless it's OPD
    if (isOTNurse && !isOPD && displayUnit && displayUnit.toLowerCase().includes('ward')) {
      displayUnit = displayUnit.replace(/Ward/i, 'OT Room');
    } else if (assignmentType === 'CONSULTATION_NURSE' && displayUnit && displayUnit.toLowerCase().includes('ward')) {
      displayUnit = displayUnit.replace(/Ward/i, 'Consultation Room');
    } else if (assignmentType === 'OUTPATIENT_NURSE' && displayUnit && displayUnit.toLowerCase().includes('ward')) {
      displayUnit = displayUnit.replace(/Ward/i, 'OPD Unit');
    }

    return (
    <div key={`${assignment.id || assignment.roomNumber}-${assignment.assignmentDate}`} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center justify-between group hover:shadow-md transition-all">
      <div className="flex items-center gap-5">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white ${
          isOPD ? 'bg-purple-500' : 'bg-[#061E8A]'
        }`}>
          {isOPD ? <Calendar size={22} /> : (isOTNurse ? <Scissors size={22} /> : <MapPin size={22} />)}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-800 text-sm">
              {displayUnit} {assignment.roomNumber ? `— Room ${assignment.roomNumber}` : ''}
            </h3>
            <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${
              isOPD ? 'bg-purple-100 text-purple-700' : 'bg-[#E8EDFF] text-[#061E8A]'
            }`}>
              {assignment.assignmentCategory}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs font-medium text-gray-500">
            <span className="flex items-center gap-1"><Clock size={12} /> {assignment.shiftLabel || 'Full Day'}</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span className="text-gray-400">{assignment.status || 'Active'}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            {assignment.assignmentDate || assignment.startDate || 'No Date'}
          </p>
          <p className="text-xs font-bold text-[#061E8A] mt-1">{assignment.workType || 'General Care'}</p>
        </div>
        <div className="p-2 rounded-full bg-gray-50 text-gray-400 group-hover:bg-[#F0F3FF] group-hover:text-[#061E8A] transition-colors">
          <ChevronRight size={18} />
        </div>
      </div>
    </div>
  );
  };

  const tabs = [
    { key: "past", icon: <History size={16} />, label: "Past History" },
    { key: "today", icon: <Calendar size={16} />, label: "Today's Duty" },
    { key: "future", icon: <FastForward size={16} />, label: "Upcoming" },
  ];

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Schedule & Staff Hub</h1>
          <p className="text-sm text-gray-500 mt-1">View your past, current, and upcoming ward assignments.</p>
        </div>



        {/* Tabs */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.key
                  ? "bg-[#061E8A] text-white shadow-lg"
                  : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="space-y-6">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Syncing with Central Registry...</p>
            </div>
          ) : (
            <>
              {activeTab === "today" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <CheckCircle2 className="text-[#061E8A]" size={20} /> Current Assignments
                      </h2>
                      <p className="text-[10px] text-gray-400 font-bold ml-7 uppercase tracking-wider">Real-time status from Administrator</p>
                    </div>
                    <LiveClock />
                  </div>
                  {schedule.hasAssignment ? (
                    <div className="grid gap-4">
                      {schedule.inpatient.map(a => renderAssignmentCard(a))}
                      {schedule.outpatient.map(a => renderAssignmentCard(a))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl p-16 text-center border-2 border-dashed border-gray-200">
                      <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={32} className="text-gray-300" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">No Active Duty Assigned</h3>
                      <p className="text-gray-400 mt-3 max-w-sm mx-auto text-xs leading-relaxed">
                        There are no room or ward assignments found for your ID today.
                        Please contact the Ward In-Charge if this is an error.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "past" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      <History className="text-gray-400" size={20} /> Professional Service Record
                    </h2>
                    <p className="text-[10px] text-gray-400 font-bold ml-7 uppercase tracking-wider">Historical log of completed ward deployments</p>
                  </div>
                  <div className="grid gap-4">
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient]
                      .sort((a, b) => b.assignmentDate?.localeCompare(a.assignmentDate) || 0)
                      .map(a => renderAssignmentCard(a))}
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
                  <div>
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      <FastForward className="text-emerald-600" size={20} /> Upcoming Deployments
                    </h2>
                    <p className="text-[10px] text-gray-400 font-bold ml-7 uppercase tracking-wider">Scheduled assignments for the coming days</p>
                  </div>
                  <div className="grid gap-4">
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient]
                      .sort((a, b) => a.assignmentDate?.localeCompare(b.assignmentDate) || 0)
                      .map(a => renderAssignmentCard(a))}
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
