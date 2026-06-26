import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { 
  Users, User, AlertTriangle, Bell, Wifi, 
  CheckSquare, Square, Plus, ChevronRight
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";

export default function OTSchedule() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);

  // Click handlers for top statistic cards
  const handleTotalPatientsClick = () => {
    // Navigate to patient list showing all patients
    navigate('/nurse/patients');
  };

  const handleMyAssignedClick = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const username = session?.username || '';
    // Pass assignedTo query param to filter by logged-in nurse
    navigate(`/nurse/patients?assignedTo=${username}`);
  };

  const handleUrgentClick = () => {
    // Pass filter=urgent to display only urgent/critical patients
    navigate('/nurse/patients?filter=urgent');
  };

  const [beds, setBeds] = useState([]);
  const [stats, setStats] = useState({
    patientsUnderCare: 0,
    myAssignedPatients: 0,
    urgentAlerts: 0
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    const nurseId = session?.username || '';
    return { API_BASE_URL, headers, nurseId };
  };

  const fetchData = async () => {
    try {
      const { API_BASE_URL, headers, nurseId } = getApiConfig();
      const bedsResponse = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      setBeds(bedsResponse.data);

      const statsResponse = await axios.get(`${API_BASE_URL}/api/nurse/dashboard/stats/${nurseId}`, { headers });
      setStats(statsResponse.data);
      if (statsResponse.data?.recentAlerts) {
        setAlerts(statsResponse.data.recentAlerts.map(a => ({
          id: a.id,
          bed: a.room || "Bed 402",
          patient: "Patient: " + (a.patientName || "System"),
          message: a.message,
          time: a.createdAt ? new Date(a.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "JUST NOW",
          type: a.type === "Critical" ? "critical" : "info",
          actions: a.type === "Critical"
            ? [{ label: "Acknowledge", style: "red" }, { label: "View History", style: "outlined" }]
            : [{ label: "Prepare Bag", style: "blue" }]
        })));
      }
    } catch (error) {
      console.error("Failed to fetch Ward Overview data:", error);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000); // poll every 15 seconds
    return () => clearInterval(interval);
  }, []);

  // Daily Tasks
  const [dailyTasks, setDailyTasks] = useState([
    { id: 1, label: "Perform morning vitals round - ICU North", sub: "Scheduled: 08:00 AM", completed: false },
    { id: 2, label: "Post-op assessment: Bed 402", sub: "Priority: High", completed: false },
    { id: 3, label: "Check medication supplies in Station B", sub: "Completed 07:15 AM", completed: true },
    { id: 4, label: "Handoff report for Night Shift", sub: "Scheduled: 06:45 PM", completed: false }
  ]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ label: "", sub: "" });

  const wardGrid = useMemo(() => {
    const ward4CBeds = beds.filter(b => b.wardUnit === "Ward 4C");
    if (ward4CBeds.length === 0) {
      return Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 8 }, (_, c) => ({ room: 301 + r * 8 + c, status: "empty" }))
      );
    }
    ward4CBeds.sort((a, b) => a.bedNumber - b.bedNumber);
    const grid = [];
    for (let i = 0; i < ward4CBeds.length; i += 8) {
      grid.push(ward4CBeds.slice(i, i + 8).map(b => {
        let status = "empty";
        if (b.status === "Occupied") status = "occupied";
        else if (b.status === "Urgent" || b.status === "Critical") status = "urgent";
        return {
          room: b.bedNumber,
          status: status
        };
      }));
    }
    return grid;
  }, [beds]);

  const completedCount = dailyTasks.filter(t => t.completed).length;

  const toggleTask = (id) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleAddCustomTask = (e) => {
    e.preventDefault();
    if (!newTask.label) { toast.error("Task title is required."); return; }
    setDailyTasks(prev => [...prev, {
      id: Date.now(),
      label: newTask.label,
      sub: newTask.sub || "General Task",
      completed: false
    }]);
    setShowTaskModal(false);
    setNewTask({ label: "", sub: "" });
  };

  const handleRequestBreak = () => {
    toast.success("Shift break request submitted to Floor Manager!");
  };

  const handleAcknowledgeAlert = async (id) => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.put(`${API_BASE_URL}/api/nurse/notifications/${id}/read`, {}, { headers });
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error("Failed to acknowledge alert:", error);
      setAlerts(prev => prev.filter(a => a.id !== id));
    }
  };

  const getAlertIcon = (type) => {
    if (type === "critical") return <span className="text-red-600 text-lg font-black">✳</span>;
    if (type === "info") return <span className="text-[#061E8A] text-base">🎧</span>;
    return <span className="text-[#061E8A] text-base font-bold bg-blue-100 w-6 h-6 rounded-full flex items-center justify-center text-xs">?</span>;
  };

  const getRoomColor = (status) => {
    if (status === "occupied") return "bg-[#3B5BDB] text-white";
    if (status === "urgent") return "bg-[#C92A2A] text-white";
    return "bg-gray-200 text-gray-500";
  };


  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A]">Ward Overview</h1>

        {/* ─── Top Row: 3 Stat Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Patients */}
          <div onClick={handleTotalPatientsClick} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm cursor-pointer hover:shadow-lg transition transform hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">TOTAL PATIENTS</p>
                <p className="text-[44px] font-black text-[#041B83] leading-none mt-2">{stats.patientsUnderCare}</p>
                <p className="text-xs text-green-600 font-semibold mt-2 flex items-center gap-1">
                  <span>📈</span> +2 from last shift
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <Users size={22} className="text-[#061E8A]" />
              </div>
            </div>
          </div>

          {/* My Assigned */}
          <div onClick={handleMyAssignedClick} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm cursor-pointer hover:shadow-lg transition transform hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">MY ASSIGNED</p>
                <p className="text-[44px] font-black text-[#041B83] leading-none mt-2">{stats.myAssignedPatients}</p>
                <p className="text-xs text-green-600 font-semibold mt-2 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block" /> Current active caseload
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                <User size={22} className="text-[#061E8A]" />
              </div>
            </div>
          </div>

          {/* Urgent/Critical */}
          <div onClick={handleUrgentClick} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm cursor-pointer hover:shadow-lg transition transform hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">URGENT/CRITICAL</p>
                <p className="text-[44px] font-black text-[#C92A2A] leading-none mt-2">{stats.urgentAlerts}</p>
                <p className="text-xs text-orange-500 font-semibold mt-2 flex items-center gap-1">
                  <AlertTriangle size={12} /> Requires immediate attention
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <Bell size={22} className="text-[#C92A2A]" />
              </div>
            </div>
          </div>
        </div>

        {/* ─── Middle Section: Alerts + Tasks (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Real-time Patient Alerts */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
                  <Wifi size={18} className="text-[#C92A2A]" />
                  Real-time Patient Alerts
                </h2>
                <button 
                  onClick={() => setAlerts([])}
                  className="text-xs font-bold text-[#061E8A] hover:underline"
                >
                  Clear all alerts
                </button>
              </div>

              {/* Alert Items */}
              <div className="divide-y divide-gray-50">
                {alerts.map(a => (
                  <div key={a.id} className="px-6 py-5 flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      {getAlertIcon(a.type)}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-gray-900 text-sm">{a.bed} - {a.patient}</h4>
                        <span className="text-[10px] text-gray-400 font-semibold flex-shrink-0 ml-4">{a.time}</span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">{a.message}</p>
                      <div className="flex gap-3 pt-1">
                        {a.actions.map((action, i) => (
                          <button 
                            key={i}
                            onClick={() => {
                              if (action.label === "Acknowledge") {
                                handleAcknowledgeAlert(a.id);
                              }
                            }}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition active:scale-95 ${
                              action.style === "red" 
                                ? "bg-[#93000A] text-white hover:bg-[#7a0008]"
                                : action.style === "blue"
                                ? "bg-[#061E8A] text-white hover:bg-[#041B83]"
                                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {alerts.length === 0 && (
                  <div className="px-6 py-12 text-center text-gray-400 italic text-sm">
                    ✓ No active alerts. All patients stable.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Daily Tasks */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100">
                <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
                  ✨ Daily Tasks
                </h2>
                <span className="bg-[#061E8A] text-white text-[10px] font-bold px-2.5 py-1 rounded-md">
                  {completedCount}/{dailyTasks.length} Done
                </span>
              </div>

              <div className="px-5 py-4 space-y-4">
                <div className="space-y-4">
                  {dailyTasks.map(t => (
                    <div key={t.id} className="flex items-start gap-3 cursor-pointer" onClick={() => toggleTask(t.id)}>
                      {t.completed ? (
                        <CheckSquare size={18} className="text-teal-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <Square size={18} className="text-gray-300 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className={`text-xs font-bold ${t.completed ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                          {t.label}
                        </p>
                        <p className="text-[10px] text-gray-400 font-medium mt-0.5">{t.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={() => setShowTaskModal(true)}
                  className="w-full py-3 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition mt-2"
                >
                  + Add custom task
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Bottom Section: Ward Grid + Shift Progress ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Ward Occupancy Grid */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-base font-black text-gray-900">Ward Occupancy Grid</h2>
                <div className="flex items-center gap-4 text-[10px] font-semibold text-gray-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#3B5BDB]" /> Occupied</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-gray-300" /> Empty</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C92A2A]" /> Urgent</span>
                </div>
              </div>

              <div className="space-y-2">
                {wardGrid.map((row, ri) => (
                  <div key={ri} className="grid grid-cols-8 gap-2">
                    {row.map((cell) => (
                      <Link
                        to={`/nurse/beds?room=${cell.room}`}
                        key={cell.room}
                        className={`rounded-lg py-3 text-center text-sm font-bold ${getRoomColor(cell.status)} cursor-pointer hover:shadow-md transition`}
                      >
                        {cell.room}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Shift Progress */}
          <div className="lg:col-span-4">
            <div className="bg-gradient-to-br from-[#061E8A] to-[#041B83] text-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-black">Shift Progress</h3>
              <p className="text-xs text-white/70 mt-1 italic">4 hours remaining in current shift</p>

              <div className="mt-6 space-y-4">
                {/* Time Elapsed */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-white/80">Time Elapsed</span>
                    <span className="text-white font-bold">66%</span>
                  </div>
                  <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                    <div className="bg-white h-full rounded-full" style={{ width: "66%" }} />
                  </div>
                </div>

                {/* Rounds Completed */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-white/80">Rounds Completed</span>
                    <span className="text-white font-bold">2/3</span>
                  </div>
                  <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                    <div className="bg-white h-full rounded-full" style={{ width: "66%" }} />
                  </div>
                </div>
              </div>

              <button 
                onClick={handleRequestBreak}
                className="w-full mt-6 py-3 rounded-xl bg-white text-[#061E8A] text-xs font-bold shadow-md hover:bg-gray-100 active:scale-95 transition"
              >
                Request Shift Break
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Custom Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-2 mb-2">
              <h3 className="font-bold text-gray-900 text-sm">Add Custom Task</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-gray-400 hover:text-gray-600">
                <span className="text-lg">✕</span>
              </button>
            </div>
            <form onSubmit={handleAddCustomTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Task Description *</label>
                <input
                  type="text"
                  placeholder="e.g. Prepare Room 302"
                  value={newTask.label}
                  onChange={(e) => setNewTask(p => ({ ...p, label: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Schedule Time / Priority</label>
                <input
                  type="text"
                  placeholder="e.g. Scheduled: 10:00 AM"
                  value={newTask.sub}
                  onChange={(e) => setNewTask(p => ({ ...p, sub: e.target.value }))}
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
                  className="px-4 py-2 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md hover:bg-[#041B83]"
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
