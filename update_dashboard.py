file_path = "Frontend/src/features/nurse/pages/NurseDashboard.jsx"

content = """import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  AlertTriangle, CheckCheck, ChevronRight, ClipboardList,
  HeartPulse, FileText, Bell, Calendar as CalendarIcon, Clock, ChevronLeft,
  Users, BedDouble
} from "lucide-react";
import {
  getNurseBeds,
  getNursePatients,
  getNurseDashboardStats,
} from "../../../services/nurseService";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseDashboard from "./HeadNurseDashboard";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const { nurseContext, assignmentType, profile } = useNurseProfile();

  // Determine if it's Head Nurse
  const isHeadNurse = assignmentType === 'HEAD_NURSE';

  // State
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [census, setCensus] = useState({ occupied: 0, total: 24, pct: 0 });

  // Calendar State
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(new Date().getDate());

  const getNurseId = () => {
    return profile?.id || profile?.nurseId || "N-001";
  };

  useEffect(() => {
    if (isHeadNurse) return;
    
    const fetchDashboardData = async () => {
      try {
        const nurseId = getNurseId();
        
        // Fetch Patients (My Load)
        const patientsResponse = await getNursePatients(nurseId);
        setPatients(patientsResponse.data || []);
        
        // Fetch Beds for Census
        const bedsResponse = await getNurseBeds();
        const bedsList = bedsResponse.data || [];
        const occ = bedsList.filter(b => b.status === "OCCUPIED" || b.patientId).length;
        const tot = bedsList.length || 24;
        setCensus({
          occupied: occ,
          total: tot,
          pct: tot > 0 ? Math.round((occ / tot) * 100) : 0
        });

        // Fetch Stats/Alerts
        const statsResponse = await getNurseDashboardStats(nurseId);
        if (statsResponse.data?.recentAlerts) {
          setAlerts(statsResponse.data.recentAlerts.map(a => ({
            id: a.id || Math.random(),
            patient: a.patientName || "Unknown",
            room: a.room || "Ward",
            message: a.detail || a.title || "Requires attention",
            minutesAgo: "Just now",
            critical: a.isCritical || false,
            actions: ["Acknowledge", "View Record"]
          })));
        } else {
          setAlerts([]);
        }

      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [isHeadNurse, profile]);

  const handleAcknowledgeAlert = (id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
    toast.success("Alert acknowledged.");
  };

  // Render Head Nurse Dashboard if applicable
  if (isHeadNurse) {
    return <HeadNurseDashboard />;
  }

  // Current Date logic
  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const todayVal = now.getDate();
  const calendarYear = calendarDate.getFullYear();
  const calendarMonth = calendarDate.getMonth();

  return (
    <NurseLayout>
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-3">
              Good {now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, {profile?.name || 'Nurse'} ??
            </h1>
            <p className="text-gray-500 font-medium text-sm mt-1">
              {nurseContext?.targetLabel || "General Duty"} • {nurseContext?.shiftLabel || "Active Shift"}
            </p>
          </div>
          <div className="flex items-center gap-3 bg-[#F5F8FF] px-5 py-2.5 rounded-xl border border-blue-100">
            <Clock size={18} className="text-[#061E8A]" />
            <span className="text-sm font-bold text-[#061E8A]">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </div>
        </div>

        {/* Quick Actions (Simplified & Essential) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: HeartPulse, label: "Record Vitals", path: "/nurse/vitals", color: "bg-rose-50 text-rose-600 hover:bg-rose-100 border-rose-100" },
            { icon: FileText, label: "Daily Notes", path: "/nurse/daily-notes", color: "bg-amber-50 text-amber-600 hover:bg-amber-100 border-amber-100" },
            { icon: Bell, label: "Notifications", path: "/nurse/notifications", color: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border-indigo-100" },
            { icon: CalendarIcon, label: "My Schedule", path: "/nurse/schedule", color: "bg-teal-50 text-teal-600 hover:bg-teal-100 border-teal-100" }
          ].map((action, idx) => {
            const Icon = action.icon;
            return (
              <Link key={idx} to={action.path} className={`flex items-center justify-center gap-3 p-4 rounded-2xl border transition-all duration-200 shadow-sm hover:shadow-md ${action.color}`}>
                <Icon size={20} />
                <span className="text-sm font-bold tracking-wide">{action.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column (Alerts & My Load) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Urgent Patient Alerts */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#FAFAFA]">
                <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                  <AlertTriangle size={16} className="text-[#D97706]" /> Urgent Alerts
                </h2>
                {alerts.length > 0 && (
                  <button onClick={() => setAlerts([])} className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1">
                    Clear All <CheckCheck size={14} />
                  </button>
                )}
              </div>
              
              <div className="p-6 space-y-4">
                {alerts.map(a => (
                  <div key={a.id} className={`p-5 rounded-xl border flex items-start gap-4 ${a.critical ? 'bg-red-50/50 border-red-100' : 'bg-orange-50/50 border-orange-100'}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${a.critical ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                      {a.critical ? <AlertTriangle size={18} /> : <ClipboardList size={18} />}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-gray-900">{a.room} - {a.patient}</h4>
                        <span className="text-[10px] text-gray-500 font-bold uppercase bg-white px-2 py-1 rounded-full border border-gray-200">{a.minutesAgo}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{a.message}</p>
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => handleAcknowledgeAlert(a.id)} className={`px-4 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm transition active:scale-95 ${a.critical ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'}`}>
                          {a.actions[0]}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {alerts.length === 0 && (
                  <div className="text-center py-8 text-gray-400 italic font-medium">
                    ? All patient status flags are stable. No urgent alerts.
                  </div>
                )}
              </div>
            </div>

            {/* Patient Census (My Load) */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 bg-[#FAFAFA]">
                <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                  <Users size={16} className="text-[#061E8A]" /> My Patient Load
                </h2>
              </div>
              <div className="p-6">
                {loading ? (
                  <p className="text-sm text-gray-400 italic text-center py-4">Loading assigned patients...</p>
                ) : patients.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <Users size={32} className="text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500 font-medium">No patients currently assigned to your active ward.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {patients.map((p, idx) => (
                      <div key={p.patientId || idx} onClick={() => navigate("/nurse/patients")} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-blue-200 transition-all cursor-pointer group flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-[#061E8A] to-[#0a2fd6] flex items-center justify-center flex-shrink-0 text-sm font-black text-white shadow-inner">
                            {p.patientName ? p.patientName.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "PT"}
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider group-hover:text-[#061E8A] transition-colors">
                              {p.room || p.bed ? `${p.room || ''} ${p.bed ? `- ${p.bed}` : ''}`.trim() : 'Unassigned Bed'}
                            </p>
                            <p className="font-bold text-gray-900 text-sm mt-0.5 truncate max-w-[140px]">{p.patientName || "Unknown Patient"}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`w-2 h-2 rounded-full ${p.status === 'Critical' ? 'bg-red-500' : p.status === 'Stable' ? 'bg-green-500' : 'bg-orange-500'}`} />
                              <p className="text-[10px] text-gray-500 font-semibold">{p.status || "Stable"}</p>
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={18} className="text-gray-300 group-hover:text-[#061E8A] group-hover:translate-x-1 transition-all flex-shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Right Column (Census Stats & Calendar) */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Ward Census Stats */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 relative overflow-hidden group">
              <div className="absolute -right-6 -top-6 text-[#F5F8FF] group-hover:scale-110 transition-transform duration-500">
                <BedDouble size={120} />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">WARD CENSUS</p>
                <div className="flex items-baseline gap-2 mt-3">
                  <span className="text-[48px] font-black text-[#061E8A] leading-none">{census.occupied}</span>
                  <span className="text-[20px] text-gray-400 font-bold">/ {census.total}</span>
                </div>
                <p className="text-xs text-gray-500 font-semibold mt-2">Beds occupied ({census.pct}%)</p>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden mt-5">
                  <div className={`h-full rounded-full transition-all duration-1000 ${census.pct > 90 ? 'bg-red-500' : census.pct > 75 ? 'bg-orange-500' : 'bg-[#061E8A]'}`} style={{ width: `${census.pct}%` }} />
                </div>
              </div>
            </div>

            {/* Receptionist Style Working Calendar */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-6">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-black text-[#061E8A]">
                  {calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-1">
                  <button 
                    onClick={() => {
                      const newD = new Date(calendarDate);
                      newD.setMonth(newD.getMonth() - 1);
                      setCalendarDate(newD);
                      setSelectedCalendarDay(1);
                    }}
                    className="p-1.5 hover:bg-white rounded-md text-gray-600 shadow-sm transition-all"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => {
                      const newD = new Date(calendarDate);
                      newD.setMonth(newD.getMonth() + 1);
                      setCalendarDate(newD);
                      setSelectedCalendarDay(1);
                    }}
                    className="p-1.5 hover:bg-white rounded-md text-gray-600 shadow-sm transition-all"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
  
              {(() => {
                const year = calendarDate.getFullYear();
                const month = calendarDate.getMonth();
                const firstDay = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const startOffset = firstDay === 0 ? 6 : firstDay - 1; 
                const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  
                const cells = [];
                for (let i = 0; i < startOffset; i++) cells.push(null);
                for (let i = 1; i <= daysInMonth; i++) cells.push(i);
  
                return (
                  <div className="w-full">
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {days.map(d => (
                        <div key={d} className="text-center text-[10px] font-black text-gray-400 uppercase">{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((day, idx) => (
                        <div
                          key={idx}
                          onClick={() => day && setSelectedCalendarDay(day)}
                          className={`aspect-square flex items-center justify-center rounded-lg text-xs font-bold transition-all
                            ${day === todayVal && month === todayMonth && year === todayYear
                              ? 'bg-[#061E8A] text-white shadow-md' 
                              : day === selectedCalendarDay
                              ? 'bg-blue-50 text-[#061E8A] ring-1 ring-[#061E8A]/30'
                              : day 
                                ? 'text-gray-700 hover:bg-gray-50 cursor-pointer' 
                                : ''}`}
                        >
                          {day || ''}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
"""

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Updated NurseDashboard.jsx")
