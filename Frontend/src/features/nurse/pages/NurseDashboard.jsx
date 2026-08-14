import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  AlertTriangle,
  CheckCheck,
  MoreVertical,
  ChevronRight,
  ClipboardList,
  Users, UserPlus, BedDouble, HeartPulse, FileText, Bell, History
} from "lucide-react";
import {
  getNurseTasks,
  getNurseBeds,
  getNursePatients,
  getNurseDashboardStats,
  markNotificationRead,
  createNurseTask,
  toggleNurseTask,
  deleteNurseTask
} from "../../../services/nurseService";
import toast from "react-hot-toast";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseDashboard from "./HeadNurseDashboard";
import NurseConfirmModal from "../component/common/NurseConfirmModal";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const modal = useModal();
  const { nurseContext, hasReliableContext, assignmentType, assignedWardCode } = useNurseProfile();


  // State
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    patientsUnderCare: 0,
    myAssignedPatients: 0,
    pendingVitalUpdates: 0,
    bedOccupancyPercent: 0,
    urgentAlerts: 0,
    role: "NURSE",
    dutyStatus: "",
    recentAlerts: []
  });

  // Task list state


  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

    const fetchData = async () => {
    if (assignmentType === 'HEAD_NURSE') return;
    setLoading(true);
    try {
      const nurseId = getNurseId();
      const bedsResponse = await getNurseBeds();
      setBeds(bedsResponse.data);
      const patientsResponse = await getNursePatients(nurseId);
      setPatients(patientsResponse.data);
      
      const statsResponse = await getNurseDashboardStats(nurseId);
      setStats(statsResponse.data);
      if (statsResponse.data?.recentAlerts) {
        setAlerts(statsResponse.data.recentAlerts.map(a => ({
          id: a.id,
          room: a.room || "Room 402",
          patient: a.patientName || "System",
          message: a.message,
          critical: a.type === "Critical",
          minutesAgo: a.createdAt ? new Date(a.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "JUST NOW",
          actions: ["Acknowledge", "View Chart"]
        })));
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Compute Census Stats
  const census = useMemo(() => {
    const total = beds.length || 0;
    const occupied = beds.filter(b => (b.status || "").toLowerCase() === "occupied").length || 0;
    const pct = total === 0 ? 0 : Math.round((occupied / total) * 100);
    return { total, occupied, pct };
  }, [beds]);

  const [alerts, setAlerts] = useState([]);

  const handleAcknowledgeAlert = async (id) => {
    try {
      await markNotificationRead(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error("Failed to acknowledge alert:", error);
      setAlerts(prev => prev.filter(a => a.id !== id));
    }
  };

  const handleAddCustomTask = async (e) => {
    e.preventDefault();
    if (!newTask.title || !newTask.time) return toast.error("Task title and time are required.");
    try {
      const nurseId = getNurseId();
      await createNurseTask({
        nurseId,
        taskTime: newTask.time,
        title: newTask.title,
        subtitle: newTask.subtitle || "General Task",
        completed: false
      });
      setNewTask({ time: "", title: "", subtitle: "" });
          } catch (error) {
      console.error("Error creating custom task:", error);
      toast.error("Failed to add task.");
    }
  };

  const toggleTaskCompleted = async (id) => {
    try {
      await toggleNurseTask(id);
          } catch (error) {
      console.error("Error toggling task completion:", error);
      toast.error("Failed to update task.");
    }
  };

  const handleDeleteTask = (id) => {
    setDeleteTaskTarget(id);
  };

  const confirmDeleteTaskAction = async () => {
    if (!deleteTaskTarget) return;
    const id = deleteTaskTarget;
    setDeleteTaskTarget(null);

    try {
      await deleteNurseTask(id);
      setActiveTaskMenu(null);
      } catch (error) {
      console.error("Error deleting task:", error);
      toast.error("Failed to delete task.");
    }
  };

  if (assignmentType === 'HEAD_NURSE') {
    return <HeadNurseDashboard />;
  }

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">

        {!assignedWardCode ? (
          <div className="bg-white rounded-2xl p-16 text-center border-2 border-dashed border-gray-200 mt-10">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} className="text-gray-300" />
            </div>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">No Active Duty Assigned</h3>
            <p className="text-gray-400 mt-3 max-w-sm mx-auto text-xs leading-relaxed">
              You are not assigned any work today. Please contact the Ward In-Charge if this is an error.
            </p>
          </div>
        ) : (
          <>
        {hasReliableContext && (
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 shadow-sm mb-2">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-black text-indigo-900 uppercase tracking-widest">
                  {assignmentType === 'WARD_INCHARGE_NURSE' ? 'Ward Incharge' :
                   assignmentType === 'HEAD_NURSE' ? 'Global Nursing Administration' :
                   assignmentType === 'STAFF_NURSE' ? 'Staff Nurse' :
                   assignmentType === 'ICU_NURSE' ? 'ICU Nurse' :
                   assignmentType === 'OT_NURSE' ? 'OT Nurse' :
                   assignmentType === 'DRESSING_NURSE' ? 'Dressing Nurse' :
                   assignmentType === 'OUTPATIENT_NURSE' ? 'Outpatient Nurse' :
                   assignmentType.replace(/_/g, ' ')}
                </h2>
                <p className="text-sm text-indigo-700 font-bold mt-1 flex items-center gap-2">
                  {nurseContext?.targetName ? `Target: ${nurseContext.targetName}` : 
                   nurseContext?.assignedWardCode ? `Ward: ${nurseContext.assignedWardCode}` : 
                   "Assignment not configured yet"}
                  {nurseContext?.departmentName && <span className="text-indigo-400">| {nurseContext.departmentName}</span>}
                </p>
                {nurseContext?.shiftLabel && (
                  <p className="text-xs text-indigo-500 font-semibold mt-1">
                    Shift: {nurseContext.shiftLabel} 
                    {nurseContext.shiftStart && nurseContext.shiftEnd ? ` (${nurseContext.shiftStart} - ${nurseContext.shiftEnd})` : ''}
                  </p>
                )}
              </div>
              {assignmentType === 'HEAD_NURSE' && (
                <span className="px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                  Head Nurse Privileges
                </span>
              )}
            </div>
            
            <div className="mt-4 pt-3 border-t border-indigo-100/50 flex flex-wrap gap-2">
              {assignmentType === 'HEAD_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: All nurse/area coverage overview • Shift coverage quick action • Notifications</span>
              )}
              {assignmentType === 'WARD_INCHARGE_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: Ward patients • Ward rooms • Ward staff coverage • Transfer/discharge coordination quick actions</span>
              )}
              {assignmentType === 'STAFF_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: Patient care • Vitals • Daily notes • Own schedule</span>
              )}
              {assignmentType === 'ICU_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: Critical vitals • ICU beds/patients fallback • Own schedule</span>
              )}
              {assignmentType === 'OT_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: OT schedule • OT notes/tasks • Own schedule</span>
              )}
              {assignmentType === 'DRESSING_NURSE' && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: Dressing tasks/wound notes • Own schedule</span>
              )}
              {(assignmentType === 'OUTPATIENT_NURSE' || assignmentType === 'OUTPATIENT_ASSISTANT_NURSE') && (
                <span className="text-xs text-indigo-800 font-semibold">Includes: OPD patient support • Pre-consultation/vitals • Own schedule</span>
              )}
            </div>
          </div>
        )}

        {/* ─── Top Row: 3 Stat Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Ward Census */}
          <Link to="/nurse/beds" className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col justify-between min-h-[150px] hover:shadow-md hover:border-[#061E8A]/30 transition group cursor-pointer block">
            <div>
              <div className="flex justify-between items-start">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest group-hover:text-[#061E8A] transition">WARD CENSUS</p>
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[44px] font-black text-[#041B83] leading-none">{census.occupied}</span>
                <span className="text-[20px] text-gray-400 font-bold">/ {census.total}</span>
              </div>
              <p className="text-xs text-gray-400 font-semibold mt-1">Beds occupied ({census.pct}%)</p>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-4">
              <div className="bg-[#041B83] h-full rounded-full transition-all duration-500 group-hover:bg-[#061E8A]" style={{ width: `${census.pct}%` }} />
            </div>
          </Link>

                  </div>

        {/* ─── Quick Actions ─── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { icon: UserPlus, label: "New Admission", path: "/nurse/admissions", color: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
              { icon: BedDouble, label: "View Beds", path: "/nurse/beds", color: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100" },
              { icon: Users, label: "Patient Care", path: "/nurse/patients", color: "bg-purple-50 text-purple-600 hover:bg-purple-100" },
              { icon: HeartPulse, label: "Vitals", path: "/nurse/vitals", color: "bg-rose-50 text-rose-600 hover:bg-rose-100" },
              { icon: FileText, label: "Daily Notes", path: "/nurse/daily-notes", color: "bg-amber-50 text-amber-600 hover:bg-amber-100" },
              { icon: Bell, label: "Notifications", path: "/nurse/notifications", color: "bg-red-50 text-red-600 hover:bg-red-100" },
              { icon: History, label: "Schedule", path: "/nurse/schedule", color: "bg-teal-50 text-teal-600 hover:bg-teal-100" }
            ].map((action, idx) => {
              const Icon = action.icon;
              return (
                <Link key={idx} to={action.path} className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-200 ${action.color}`}>
                  <Icon size={20} className="mb-2" />
                  <span className="text-[10px] font-bold text-gray-700 text-center uppercase tracking-wide">{action.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* ─── Middle Section: Alerts + Tasks (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Urgent Patient Alerts */}
          <div className="lg:col-span-12 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-black text-gray-900">Urgent Patient Alerts</h2>
              {alerts.length > 0 && (
                <button 
                  onClick={() => setAlerts([])}
                  className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1"
                >
                  Clear All <CheckCheck size={14} />
                </button>
              )}
            </div>

            <div className="space-y-4">
              {alerts.map(a => (
                <div key={a.id} className={`bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-start gap-4 border-l-[4px] ${
                  a.critical ? 'border-l-[#93000A]' : 'border-l-[#D97706]'
                }`}>
                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    a.critical ? 'bg-[#FEE2E2]' : 'bg-[#FEF3C7]'
                  }`}>
                    {a.critical 
                      ? <AlertTriangle size={20} className="text-[#93000A]" />
                      : <ClipboardList size={20} className="text-[#D97706]" />
                    }
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-gray-900 text-sm">{a.room} - {a.patient}</h4>
                      <span className="text-[10px] text-gray-400 font-bold uppercase">{a.minutesAgo}</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">{a.message}</p>
                    <div className="flex gap-3 pt-1">
                      <button 
                        onClick={() => handleAcknowledgeAlert(a.id)}
                        className="px-5 py-2 rounded-lg text-xs font-bold text-white shadow-sm transition active:scale-95 bg-[#93000A] hover:bg-[#7a0008]"
                      >
                        {a.actions[0]}
                      </button>
                      <button 
                        onClick={() => navigate("/nurse/beds")}
                        className="px-5 py-2 rounded-lg text-xs font-bold bg-[#E5E7EB] text-[#374151] hover:bg-gray-300 transition"
                      >
                        {a.actions[1]}
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {alerts.length === 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-gray-400 italic shadow-sm">
                  ✓ All patient status flags are stable. No urgent alerts.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* --- Bottom: Patient Census (My Load) --- */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-gray-900">Patient Census (My Load)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading ? (
              <p className="text-sm text-gray-400 italic col-span-3">Loading assigned patients...</p>
            ) : patients.length === 0 ? (
              <p className="text-sm text-gray-400 italic col-span-3 py-4">No patients currently assigned to your caseload.</p>
            ) : patients.map((p, idx) => (
              <div 
                key={p.patientId || idx} 
                onClick={() => navigate("/nurse/beds")}
                className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-blue-100 transition cursor-pointer flex justify-between items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-100 bg-[#061E8A] flex items-center justify-center flex-shrink-0 text-xs font-bold text-white uppercase">
                    {p.patientName ? p.patientName.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "PT"}
                  </div>
                  <div>
                    <p className="text-[10px] text-[#061E8A] font-bold">Room {p.bed || p.room || "—"}</p>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">{p.patientName}</p>
                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">{p.diagnosis || "ADMITTED"}</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-400 ml-2 flex-shrink-0" />
              </div>
            ))}
          </div>
        </div>
          </>
        )}
      </div>


    </NurseLayout>
  );
}
