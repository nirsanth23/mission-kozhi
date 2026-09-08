import React, { useState, useEffect } from "react";
import {
  getNurseScheduleToday,
  getNurseSchedulePast,
  getNurseScheduleFuture
} from "../../../services/nurseService";
import { Calendar, Clock, MapPin, ChevronRight, History, FastForward, CheckCircle2, AlertCircle, Users, Scissors } from "lucide-react";
import { Link } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseSchedule from "./HeadNurseSchedule";

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm text-xs font-bold text-slate-700 flex items-center gap-3">
      <div className="p-1.5 bg-[#EAF6FF] rounded-md"><Clock size={14} className="text-[#061E8A]" /></div>
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-slate-300">|</span>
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

  const getAssignmentRoute = (assignment) => {
    const role = assignment.role || assignmentType;
    if (role === 'HEAD_NURSE') return '/nurse/head-nurse/schedule';
    if (role === 'OT_NURSE' || assignment.assignmentCategory === 'OT') return '/nurse/ot-schedule';
    if (role === 'DRESSING_NURSE') return '/nurse/dressing-requests';
    if (role === 'OUTPATIENT_NURSE' || assignment.assignmentCategory === 'OPD') return '/nurse/patients';
    if (['STAFF_NURSE', 'ICU_NURSE', 'WARD_INCHARGE_NURSE'].includes(role)) return '/nurse/beds';
    return null;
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
    <div key={`${assignment.id || assignment.roomNumber}-${assignment.assignmentDate}`} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between group hover:border-[#061E8A] hover:shadow-md transition-all gap-4">
      <div className="flex items-start sm:items-center gap-5">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-inner shrink-0 ${
          isOPD ? 'bg-purple-600' : 'bg-[#061E8A]'
        }`}>
          {isOPD ? <Calendar size={24} /> : (isOTNurse ? <Scissors size={24} /> : <MapPin size={24} />)}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1.5">
            <h3 className="font-bold text-slate-900 text-base">
              {displayUnit} {assignment.roomNumber ? `— Room ${assignment.roomNumber}` : ''}
            </h3>
            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider shadow-sm border ${
              isOPD ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-[#EAF6FF] text-[#061E8A] border-blue-200'
            }`}>
              {assignment.assignmentCategory}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200"><Clock size={12} className="text-slate-400" /> {assignment.shiftLabel || 'Full Day'}</span>
            <span className="text-emerald-600 flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200"><CheckCircle2 size={12} /> {assignment.status || 'Active'}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-auto w-full border-t sm:border-0 border-slate-100 pt-4 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            {assignment.assignmentDate || assignment.startDate || 'No Date'}
          </p>
          <p className="text-sm font-black text-[#061E8A]">{assignment.workType || 'General Care'}</p>
        </div>
        {getAssignmentRoute(assignment) && (
          <Link to={getAssignmentRoute(assignment)} className="p-2.5 rounded-xl bg-slate-50 text-slate-400 group-hover:bg-[#EAF6FF] group-hover:text-[#061E8A] border border-slate-200 group-hover:border-blue-200 transition-all shadow-sm">
            <ChevronRight size={20} />
          </Link>
        )}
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
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Schedule & Staff Hub"
          subtitle="View your past, current, and upcoming ward assignments."
        />

        {/* Tabs */}
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 w-fit">
          {tabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2.5 px-6 py-3 rounded-xl text-xs font-bold transition-all uppercase tracking-wider ${
                activeTab === tab.key
                  ? "bg-[#061E8A] text-white shadow-md"
                  : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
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
            <div className="py-24 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-4"></div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Syncing with Central Registry...</p>
            </div>
          ) : (
            <>
              {activeTab === "today" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider mb-1">
                        <CheckCircle2 className="text-emerald-600" size={18} /> Current Assignments
                      </h2>
                      <p className="text-[10px] text-slate-500 font-bold sm:ml-7 uppercase tracking-wider">Real-time status from Administrator</p>
                    </div>
                    <LiveClock />
                  </div>
                  {schedule.hasAssignment ? (
                    <div className="grid gap-4">
                      {schedule.inpatient.map(a => renderAssignmentCard(a))}
                      {schedule.outpatient.map(a => renderAssignmentCard(a))}
                    </div>
                  ) : (
                    <div className="py-12">
                      <NurseEmptyState 
                        icon={AlertCircle} 
                        title="No Active Duty Assigned" 
                        description="There are no room or ward assignments found for your ID today. Please contact the administrator if this is an error." 
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === "past" && (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider mb-1">
                      <History className="text-slate-500" size={18} /> Professional Service Record
                    </h2>
                    <p className="text-[10px] text-slate-500 font-bold ml-7 uppercase tracking-wider">Historical log of completed ward deployments</p>
                  </div>
                  <div className="grid gap-4">
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient]
                      .sort((a, b) => b.assignmentDate?.localeCompare(a.assignmentDate) || 0)
                      .map(a => renderAssignmentCard(a))}
                    {[...pastSchedule.inpatient, ...pastSchedule.outpatient].length === 0 && (
                      <div className="py-12">
                         <NurseEmptyState icon={History} title="No Records" description="No previous records found in the registry." />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "future" && (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider mb-1">
                      <FastForward className="text-blue-500" size={18} /> Upcoming Deployments
                    </h2>
                    <p className="text-[10px] text-slate-500 font-bold ml-7 uppercase tracking-wider">Scheduled assignments for the coming days</p>
                  </div>
                  <div className="grid gap-4">
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient]
                      .sort((a, b) => a.assignmentDate?.localeCompare(b.assignmentDate) || 0)
                      .map(a => renderAssignmentCard(a))}
                    {[...futureSchedule.inpatient, ...futureSchedule.outpatient].length === 0 && (
                      <div className="py-12">
                         <NurseEmptyState icon={FastForward} title="No Upcoming Duty" description="No future deployments have been scheduled yet." />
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
