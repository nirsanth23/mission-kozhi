import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  ChevronRight, 
  Edit, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Activity, 
  Users, 
  BedDouble,
  Bell,
  CheckSquare,
  Plus,
  Calendar,
  Thermometer
} from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NurseDashboard() {
  const { profile } = useNurseProfile();
  const navigate = useNavigate();
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Stats Data
  const [stats, setStats] = useState({
    patientsUnderCare: 0,
    pendingVitals: 0,
    occupancyPercent: 0,
    urgentAlerts: 0
  });

  const [alerts, setAlerts] = useState([
    { id: 1, type: "Critical", patient: "John Doe", message: "High BP detected (160/110)", time: "10 mins ago" },
    { id: 2, type: "Warning", patient: "Jane Smith", message: "Temperature rising (101°F)", time: "25 mins ago" },
  ]);

  const [tasks, setTasks] = useState([
    { id: 1, task: "Morning Medication Round - Ward 4", completed: false, priority: "High" },
    { id: 2, task: "Wound Dressing Change - Patient B05", completed: true, priority: "Normal" },
    { id: 3, task: "Shift Handoff Report Preparation", completed: false, priority: "High" },
  ]);

  const [currentDeployment, setCurrentDeployment] = useState(null);
  const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  // WHY: This central function fetches all dashboard data, including stats, alerts, and current deployment.
  const fetchDashboardStats = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const nurseId = profile?.nurseId || session?.username || '';

      const statsRes = await axios.get(`${API_BASE_URL}/api/nurse/dashboard/stats?nurseId=${nurseId}`, { headers });
      setStats(statsRes.data);
      if (statsRes.data.recentAlerts) {
        setAlerts(statsRes.data.recentAlerts.map(a => ({
          id: a.id,
          type: a.type || "Info",
          patient: a.patientName || "System",
          message: a.message,
          time: new Date(a.createdAt).toLocaleTimeString()
        })));
      }

      // WHY: Fetch today's schedule to show the nurse exactly where they are deployed (Ward or OPD)
      const scheduleRes = await axios.get(`${API_BASE_URL}/api/nurse/schedule/today?nurseId=${nurseId}`, { headers });
      if (scheduleRes.data) {
        const inp = scheduleRes.data.inpatient || [];
        const outp = scheduleRes.data.outpatient || [];
        
        if (inp.length > 0) {
          // Logic to format Inpatient deployment for display
          setCurrentDeployment({
            ...inp[0],
            displayTitle: inp[0].wardUnit,
            displaySubtitle: `Room ${inp[0].roomNumber}`,
            category: inp[0].assignmentCategory
          });
        } else if (outp.length > 0) {
          // Logic to format Outpatient (OPD) deployment for display
          setCurrentDeployment({
            ...outp[0],
            displayTitle: outp[0].roomName,
            displaySubtitle: `Assisting Dr. ${outp[0].doctorName}`,
            category: 'OPD'
          });
        }
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  const toggleTask = (id) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const clearAlerts = () => {
    if (window.confirm("Clear all real-time alerts?")) {
      setAlerts([]);
    }
  };

  const changeMonth = (direction) => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + direction, 1));
  };

  return (
    <NurseLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-[24px] font-bold text-gray-800">Ward Overview</h1>
        <div className="text-sm text-gray-500 bg-gray-100 px-4 py-2 rounded-full font-medium">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* STATS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          icon={<Users className="text-blue-600" />} 
          label="Patients in Ward" 
          value={stats.patientsUnderCare || 0} 
          color="bg-blue-50"
          link="/nurse/inpatient-services"
        />
        <StatCard 
          icon={<CheckCircle2 className="text-green-600" />} 
          label="My Assigned Patients" 
          value={stats.myAssignedPatients || 0} 
          color="bg-green-50"
          link="/nurse/inpatient-services"
        />
        <StatCard 
          icon={<Activity className="text-orange-600" />} 
          label="Pending Vitals" 
          value={stats.pendingVitalUpdates} 
          color="bg-orange-50"
          link="/nurse/vitals"
        />
        <StatCard 
          icon={<AlertCircle className="text-red-600" />} 
          label="Critical Patients" 
          value={stats.urgentAlerts} 
          color="bg-red-50"
          link="/nurse/notifications"
        />
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* ALERTS SECTION */}
        <div className="col-span-12 lg:col-span-7 space-y-8">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Bell size={20} className="text-red-500" />
                <h2 className="font-bold text-gray-800">Real-time Alerts</h2>
              </div>
              <button 
                onClick={clearAlerts}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Clear all alerts
              </button>
            </div>
            <div className="p-4 space-y-3">
              {alerts.length > 0 ? alerts.map(alert => (
                <div key={alert.id} className="flex items-start gap-4 p-4 rounded-xl bg-red-50/50 border border-red-100 hover:bg-red-50 transition-colors">
                  <div className={`p-2 rounded-lg ${alert.type === 'Critical' ? 'bg-red-100' : 'bg-orange-100'}`}>
                    <AlertCircle size={20} className={alert.type === 'Critical' ? 'text-red-600' : 'text-orange-600'} />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-gray-900">{alert.patient}</span>
                      <span className="text-xs text-gray-500 font-medium">{alert.time}</span>
                    </div>
                    <p className="text-sm text-gray-700 mt-1">{alert.message}</p>
                  </div>
                </div>
              )) : (
                <div className="text-center py-6 text-gray-400">No active alerts.</div>
              )}
            </div>
          </div>

          {/* TASKS SECTION */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CheckSquare size={20} className="text-blue-600" />
                <h2 className="font-bold text-gray-800">Daily Tasks Checklist</h2>
              </div>
              <button className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                <Plus size={18} />
              </button>
            </div>
            <div className="divide-y divide-gray-50">
              {tasks.map(task => (
                <div key={task.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                  <button 
                    onClick={() => toggleTask(task.id)}
                    className={`h-6 w-6 rounded-md border flex items-center justify-center transition-all ${
                      task.completed ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 bg-white'
                    }`}
                  >
                    {task.completed && <CheckCircle2 size={16} />}
                  </button>
                  <span className={`flex-1 text-sm font-medium ${task.completed ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                    {task.task}
                  </span>
                  <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-md ${
                    task.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CALENDAR & UTILS */}
        <div className="col-span-12 lg:col-span-5 space-y-8">
           <div className="rounded-2xl border border-gray-100 bg-white px-6 py-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <p className="text-[16px] font-bold text-gray-800 uppercase tracking-tight">
                {calendarMonth.toLocaleString('default', { month: 'long' })} {calendarMonth.getFullYear()}
              </p>
              <div className="flex items-center gap-2">
                <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-400">
                  <ChevronLeft size={20} />
                </button>
                <button onClick={() => changeMonth(1)} className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-400">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[11px] font-black text-gray-400 uppercase mb-4">
              {"S M T W T F S".split(" ").map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-4 text-center">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => {
                const isToday = new Date().getDate() === n && 
                                new Date().getMonth() === calendarMonth.getMonth();
                const isSelected = selectedDate.getDate() === n &&
                                  selectedDate.getMonth() === calendarMonth.getMonth();

                return (
                  <button
                    key={n}
                    onClick={() => setSelectedDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), n))}
                    className={`h-9 w-9 mx-auto flex items-center justify-center rounded-xl text-sm font-bold transition-all ${
                      isSelected 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-110' 
                      : isToday 
                        ? 'bg-blue-50 text-blue-600' 
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
              <CheckCircle2 size={20} className="text-blue-600" />
              <h2 className="font-bold text-gray-800">My Current Deployment</h2>
            </div>
            <div className="p-6">
              {currentDeployment ? (
                <div className="flex items-center gap-6">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
                    currentDeployment.category === 'OPD' ? 'bg-purple-50 text-purple-600' :
                    currentDeployment.category === 'Dressing' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    {currentDeployment.category === 'OPD' ? <Calendar size={32} /> : 
                     currentDeployment.category === 'Dressing' ? <Thermometer size={32} /> : <BedDouble size={32} />}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-gray-900">{currentDeployment.displayTitle}</h3>
                    <p className="text-sm font-bold text-blue-600 uppercase tracking-widest mt-1">{currentDeployment.displaySubtitle} • {currentDeployment.category || 'Duty'}</p>
                    <div className="flex items-center gap-2 mt-3 text-xs text-gray-400 font-bold uppercase">
                      <Clock size={12} /> Shift: {currentDeployment.shiftLabel || 'Full Day'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4 text-center">
                  <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                    <AlertCircle size={24} className="text-gray-300" />
                  </div>
                  <p className="text-sm font-bold text-gray-400 uppercase">No active deployment found for today</p>
                  <p className="text-xs text-gray-400 mt-1">Please contact the ward administrator</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg shadow-blue-100">
            <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
              <Clock size={20} />
              Shift Information
            </h3>
            <div className="space-y-4 mt-4">
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <p className="text-white/70 text-xs font-bold uppercase">Active Nurse in Charge</p>
                <p className="font-bold text-sm">{session?.user?.fullName || 'Not Available'}</p>
              </div>
              <div className="bg-white/10 p-3 rounded-xl border border-white/10">
                <p className="text-white/70 text-xs font-bold uppercase">Role</p>
                <p className="font-bold text-sm">{currentDeployment?.assignmentCategory || 'General Duty'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

function StatCard({ icon, label, value, color, link }) {
  return (
    <Link to={link} className={`p-6 rounded-2xl ${color} border border-white shadow-sm hover:shadow-md transition-all group flex flex-col justify-between h-[140px]`}>
      <div className="flex justify-between items-start">
        <div className="p-2.5 bg-white rounded-xl shadow-sm transition-transform group-hover:scale-110">
          {icon}
        </div>
        <div className="text-[32px] font-black text-gray-900 leading-none">
          {value}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold text-gray-600">{label}</p>
        <div className="w-10 h-1 bg-gray-200 mt-2 rounded-full overflow-hidden">
          <div className="w-2/3 h-full bg-blue-500 rounded-full"></div>
        </div>
      </div>
    </Link>
  );
}


