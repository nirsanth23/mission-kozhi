import React, { useState } from "react";
import { 
  Users, User, AlertTriangle, Bell, Wifi, 
  CheckSquare, Square, Plus, ChevronRight
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function OTSchedule() {
  // Alert state
  const [alerts, setAlerts] = useState([
    {
      id: 1,
      bed: "Bed 402",
      patient: "Patient: Miller, J.",
      message: "SpO2 dropped below threshold (88%). Vital sign monitor triggered automated alert.",
      time: "2 mins ago",
      type: "critical",
      actions: [
        { label: "Acknowledge", style: "red" },
        { label: "View History", style: "outlined" }
      ]
    },
    {
      id: 2,
      bed: "Bed 315",
      patient: "Patient: Rodriguez, L.",
      message: 'IV infusion "Normal Saline" near completion. Estimated 50ml remaining.',
      time: "15 mins ago",
      type: "info",
      actions: [
        { label: "Prepare Bag", style: "blue" }
      ]
    },
    {
      id: 3,
      bed: "Bed 409",
      patient: "Patient: Zhang, W.",
      message: "Patient call button pressed. Requested assistance for pain medication.",
      time: "22 mins ago",
      type: "question",
      actions: [
        { label: "Attending", style: "blue" }
      ]
    }
  ]);

  // Daily Tasks
  const [dailyTasks, setDailyTasks] = useState([
    { id: 1, label: "Perform morning vitals round - ICU North", sub: "Scheduled: 08:00 AM", completed: false },
    { id: 2, label: "Post-op assessment: Bed 402", sub: "Priority: High", completed: false },
    { id: 3, label: "Check medication supplies in Station B", sub: "Completed 07:15 AM", completed: true },
    { id: 4, label: "Handoff report for Night Shift", sub: "Scheduled: 06:45 PM", completed: false }
  ]);

  // Ward occupancy grid data
  const wardGrid = [
    [
      { room: 301, status: "occupied" }, { room: 302, status: "occupied" }, { room: 303, status: "occupied" },
      { room: 304, status: "urgent" }, { room: 305, status: "urgent" }, { room: 306, status: "occupied" },
      { room: 307, status: "occupied" }, { room: 308, status: "occupied" }
    ],
    [
      { room: 309, status: "occupied" }, { room: 310, status: "occupied" }, { room: 311, status: "occupied" },
      { room: 312, status: "occupied" }, { room: 313, status: "occupied" }, { room: 314, status: "occupied" },
      { room: 315, status: "empty" }, { room: 316, status: "occupied" }
    ],
    [
      { room: 317, status: "occupied" }, { room: 318, status: "empty" }, { room: 319, status: "empty" },
      { room: 320, status: "empty" }, { room: 321, status: "occupied" }, { room: 322, status: "occupied" },
      { room: 323, status: "urgent" }, { room: 324, status: "occupied" }
    ]
  ];

  const completedCount = dailyTasks.filter(t => t.completed).length;

  const toggleTask = (id) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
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
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">TOTAL PATIENTS</p>
                <p className="text-[44px] font-black text-[#041B83] leading-none mt-2">32</p>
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
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">MY ASSIGNED</p>
                <p className="text-[44px] font-black text-[#041B83] leading-none mt-2">8</p>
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
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">URGENT/CRITICAL</p>
                <p className="text-[44px] font-black text-[#C92A2A] leading-none mt-2">4</p>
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

                <button className="w-full py-3 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition mt-2">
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
                      <div
                        key={cell.room}
                        className={`rounded-lg py-3 text-center text-sm font-bold ${getRoomColor(cell.status)}`}
                      >
                        {cell.room}
                      </div>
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

              <button className="w-full mt-6 py-3 rounded-xl bg-white text-[#061E8A] text-xs font-bold shadow-md hover:bg-gray-100 active:scale-95 transition">
                Request Shift Break
              </button>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
