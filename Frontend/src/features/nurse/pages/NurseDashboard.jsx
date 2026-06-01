import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Plus, 
  X, 
  AlertTriangle,
  UserCheck,
  CheckCircle
} from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseDashboard() {
  const navigate = useNavigate();

  // State
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  // Task list state
  const [tasks, setTasks] = useState([
    { id: 1, time: "10:45 AM", title: "Wound Dressing", subtitle: "Room 402 - Richardson, E.", completed: false },
    { id: 2, time: "11:15 AM", title: "IV Bag Change", subtitle: "Room 405 - Hernandez, J.", completed: false },
    { id: 3, time: "12:00 PM", title: "Vitals Check", subtitle: "All Assigned Patients", completed: false },
    { id: 4, time: "12:30 PM", title: "Discharge Paperwork", subtitle: "Room 410 - Bennett, J.", completed: false }
  ]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ time: "", title: "", subtitle: "" });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    const nurseId = session?.username || '';
    return { API_BASE_URL, headers, nurseId };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers, nurseId } = getApiConfig();
      
      // Fetch all beds (Ward Census)
      const bedsResponse = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      setBeds(bedsResponse.data);

      // Fetch assigned patients (My Load)
      const patientsResponse = await axios.get(`${API_BASE_URL}/api/nurse/patients?nurseId=${nurseId}`, { headers });
      setPatients(patientsResponse.data);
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
    const total = beds.length || 25; // fallback
    const occupied = beds.filter(b => (b.status || "").toLowerCase() === "occupied").length || 22; // fallback
    const pct = Math.round((occupied / total) * 100);
    return { total, occupied, pct };
  }, [beds]);

  // Urgent alerts
  const [alerts, setAlerts] = useState([
    { id: 1, room: "Room 402", patient: "Elena Richardson", type: "Critical Vitals", message: "Abnormal Vitals Detected: Tachycardia (112 BPM), BP 145/92. Immediate review required.", critical: true, minutesAgo: "2 MIN AGO" },
    { id: 2, room: "Room 415", patient: "Marcus Thorne", type: "STAT Labs", message: "New STAT Lab Results available: Potassium 5.8 mEq/L (Critical High). Notify attending.", critical: false, minutesAgo: "15 MIN AGO" }
  ]);

  const handleAcknowledgeAlert = (id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const handleAddCustomTask = (e) => {
    e.preventDefault();
    if (!newTask.title || !newTask.time) return alert("Task title and time are required.");
    setTasks(prev => [...prev, {
      id: Date.now(),
      time: newTask.time,
      title: newTask.title,
      subtitle: newTask.subtitle || "General Task",
      completed: false
    }]);
    setShowTaskModal(false);
    setNewTask({ time: "", title: "", subtitle: "" });
  };

  const toggleTaskCompleted = (id) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Header Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          patient discharge
        </div>

        {/* Dashboard Title */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Nurse Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">Real-time clinical management and patient care tracking.</p>
          </div>
        </div>

        {/* Top Census Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Ward Census Card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col justify-between h-[150px]">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Ward Census</p>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[34px] font-black text-blue-950">{census.occupied}</span>
                <span className="text-sm text-gray-400 font-bold">/ {census.total} Beds occupied ({census.pct}%)</span>
              </div>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-4">
              <div className="bg-blue-900 h-full rounded-full" style={{ width: `${census.pct}%` }}></div>
            </div>
          </div>

          {/* Medication Rounds Card */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col justify-between h-[150px]">
            <div>
              <div className="flex justify-between items-start">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Medication Rounds</p>
                <span className="bg-blue-50 text-blue-800 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md">In Progress</span>
              </div>
              <h3 className="font-bold text-gray-800 mt-2 text-base">Morning Shift A</h3>
              <p className="text-xs text-gray-400 mt-1">Next scheduled: 11:30 AM</p>
            </div>
            <div className="flex items-center justify-between text-xs font-semibold text-gray-700 mt-2">
              <span>Progress</span>
              <span>14/18 Patients</span>
            </div>
          </div>

          {/* My Assignments Card */}
          <div className="bg-blue-900 text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between h-[150px]">
            <div>
              <p className="text-xs font-semibold text-white/60 uppercase tracking-wider">My Assignments</p>
              <div className="text-[44px] font-black leading-none mt-2">06</div>
            </div>
            <p className="text-xs font-semibold text-white/80">High-acuity patients assigned to your load</p>
          </div>
        </div>

        {/* Dashboard Split: Alerts & Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Urgent Alerts */}
          <div className="lg:col-span-8 space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                🚨 Urgent Patient Alerts
              </h2>
              {alerts.length > 0 && (
                <button 
                  onClick={() => setAlerts([])}
                  className="text-xs font-bold text-blue-900 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            <div className="space-y-4">
              {alerts.map(a => (
                <div key={a.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-start gap-4">
                  <div className={`p-2.5 rounded-xl ${a.critical ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'}`}>
                    <AlertCircle size={22} />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-gray-900 text-sm">
                        {a.room} - {a.patient}
                      </h4>
                      <span className="text-[10px] text-gray-400 font-bold">{a.minutesAgo}</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                      {a.message}
                    </p>
                    <div className="flex gap-3 pt-2">
                      <button 
                        onClick={() => handleAcknowledgeAlert(a.id)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm transition active:scale-95 ${
                          a.critical ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-amber-500 text-white hover:bg-amber-600'
                        }`}
                      >
                        {a.critical ? 'Acknowledge' : 'Notify Doctor'}
                      </button>
                      <button 
                        onClick={() => navigate("/nurse/beds")}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
                      >
                        {a.critical ? 'View Chart' : 'View Labs'}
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

          {/* Right Column: Tasks Timeline */}
          <div className="lg:col-span-4 space-y-5">
            <h2 className="text-lg font-black text-gray-900">📅 Upcoming Tasks</h2>
            
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-5">
              <div className="space-y-4">
                {tasks.map(t => (
                  <div key={t.id} className="flex gap-3 items-start">
                    <div className="flex flex-col items-center">
                      <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition ${
                        t.completed ? 'bg-blue-900 border-blue-900 text-white' : 'border-gray-300 bg-white'
                      }`} onClick={() => toggleTaskCompleted(t.id)}>
                        {t.completed && <Check size={10} strokeWidth={4} />}
                      </div>
                      <div className="w-0.5 h-12 bg-gray-100 my-1"></div>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] font-black text-blue-900">{t.time}</span>
                        {t.title === "Wound Dressing" && !t.completed && (
                          <button 
                            onClick={() => toggleTaskCompleted(t.id)}
                            className="text-[10px] font-black text-blue-800 hover:underline"
                          >
                            Mark Complete
                          </button>
                        )}
                      </div>
                      <p className={`text-xs font-bold mt-0.5 ${t.completed ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{t.title}</p>
                      <p className="text-[10px] text-gray-400 font-semibold mt-0.5">{t.subtitle}</p>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setShowTaskModal(true)}
                className="w-full py-2.5 rounded-xl bg-blue-900 text-white text-xs font-bold shadow-sm hover:bg-blue-800 active:scale-95 transition"
              >
                + Add Custom Task
              </button>
            </div>
          </div>
        </div>

        {/* Patient Census My Load */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-gray-900">👤 Patient Census (My Load)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {loading ? (
              <p className="text-sm text-gray-400 italic col-span-3">Loading assigned patients...</p>
            ) : patients.length === 0 ? (
              <p className="text-sm text-gray-400 italic col-span-3">No patients currently assigned to your shift.</p>
            ) : (
              patients.map(p => (
                <div 
                  key={p.patientId} 
                  onClick={() => navigate("/nurse/admissions")}
                  className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-blue-100 transition cursor-pointer flex justify-between items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-800 flex items-center justify-center font-bold text-sm">
                      {p.patientName?.charAt(0) || "P"}
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 font-bold">Room {p.bed || p.room || "—"}</p>
                      <p className="font-bold text-gray-900 text-sm mt-0.5">{p.patientName}</p>
                      <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{p.diagnosis || "Post-Op Recovery"}</p>
                    </div>
                  </div>
                  <span className="text-gray-400 text-lg">›</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Custom Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b pb-2 mb-2">
              <h3 className="font-bold text-gray-900 text-sm">Add Custom Task</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddCustomTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Task Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Vitals Check"
                  value={newTask.title}
                  onChange={(e) => setNewTask(p => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Scheduled Time *</label>
                <input
                  type="text"
                  placeholder="e.g. 11:30 AM"
                  value={newTask.time}
                  onChange={(e) => setNewTask(p => ({ ...p, time: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Subtitle / Room Details</label>
                <input
                  type="text"
                  placeholder="e.g. Room 402 - Richardson, E."
                  value={newTask.subtitle}
                  onChange={(e) => setNewTask(p => ({ ...p, subtitle: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-600 text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold shadow-md hover:bg-blue-800"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}
