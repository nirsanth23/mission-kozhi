import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Edit, Trash2 } from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseDashboard() {
  const navigate = useNavigate();
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Stats Data — fetched from API
  const [stats, setStats] = useState([
    { label: "Patient Under Care", value: "—", path: "/nurse/inpatient-services" },
    { label: "Pending Vital Updates", value: "—", path: "/nurse/vitals" },
    { label: "Room Occupancy Percentage", value: "—", path: "/nurse/beds" },
    { label: "Urgent Tasks or Alerts", value: "—", path: "/nurse/notifications" },
  ]);
  const [nurseRole, setNurseRole] = useState("GLOBAL");

  // Appointment Data
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    fetchAppointments();
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const nurseId = session?.user?.id || session?.user?.staffId || '';

      const response = await axios.get(`${API_BASE_URL}/api/nurse/dashboard/stats?nurseId=${nurseId}`, { headers });
      const data = response.data;
      setNurseRole(data.role || "UNASSIGNED");

      setStats([
        { label: "Patient Under Care", value: String(data.patientsUnderCare || 0), path: "/nurse/inpatient-services" },
        { label: "Pending Vital Updates", value: String(data.pendingVitalUpdates || 0), path: "/nurse/vitals" },
        { label: "Room Occupancy Percentage", value: `${data.bedOccupancyPercent || 0}%`, path: "/nurse/beds" },
        { label: "Urgent Tasks or Alerts", value: String(data.urgentAlerts || 0), path: "/nurse/notifications" },
      ]);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const nurseId = session?.user?.id || session?.user?.staffId || '';

      const response = await axios.get(`${API_BASE_URL}/api/nurse/dashboard/appointments?nurseId=${nurseId}`, { headers });
      
      const mappedAppointments = response.data.map(apt => ({
        id: apt.id.toString(),
        patientId: apt.patient?.patientId || "N/A",
        name: apt.patient?.name || "Unknown",
        doctor: apt.doctor ? `Dr. ${apt.doctor.name}` : "Unknown",
        date: apt.appointmentDate || "-",
        time: apt.appointmentTime || "-"
      }));
      setAppointments(mappedAppointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
    }
  };

  const changeMonth = (direction) => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + direction, 1));
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this appointment?")) {
      setAppointments(appointments.filter(app => app.id !== id));
    }
  };

  const handleDateClick = (day) => {
    setSelectedDate(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
  };

  return (
    <NurseLayout>
      <h1 className="text-[22px] font-bold text-black">Dashboard</h1>

      <div className="mt-6 grid grid-cols-12 gap-7">
        {/* LEFT: Stats */}
        <div className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-7">
          {stats.map((s) => (
            <Link
              key={s.label}
              to={s.path}
              className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm hover:shadow-md hover:scale-[1.02] transition-all duration-200 cursor-pointer flex flex-col items-center justify-center min-h-[160px]"
            >
              <p className="text-[16px] font-bold text-gray-800">{s.label}</p>
              <p className="mt-3 text-[56px] leading-none font-extrabold text-black">
                {s.value}
              </p>
            </Link>
          ))}
        </div>

        {/* RIGHT: Calendar */}
        <div className="col-span-12 lg:col-span-4">
          <div className="rounded-2xl border border-gray-200 bg-white px-5 py-6 shadow-sm h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-1">
                <p className="text-[15px] font-bold text-gray-800">
                  {calendarMonth.toLocaleString('default', { month: 'long' })} {calendarMonth.getFullYear()}
                </p>
                <span className="text-gray-400 text-xs ml-1 cursor-pointer hover:text-blue-500">Change</span>
              </div>
              <div className="flex items-center gap-3 text-[#2aa7ff]">
                <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-blue-50 rounded-full transition">
                  <ChevronLeft size={20} />
                </button>
                <button onClick={() => changeMonth(1)} className="p-1 hover:bg-blue-50 rounded-full transition">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-bold text-gray-400 uppercase tracking-wide">
              {"SUN MON TUE WED THU FRI SAT".split(" ").map((d) => (
                <div key={d} className="py-2">{d}</div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-y-3 text-center text-[14px] text-gray-700">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => {
                const isSelected = selectedDate.getDate() === n &&
                  selectedDate.getMonth() === calendarMonth.getMonth() &&
                  selectedDate.getFullYear() === calendarMonth.getFullYear();

                return (
                  <div key={n} className="flex items-center justify-center">
                    <button
                      onClick={() => handleDateClick(n)}
                      className={[
                        "flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200",
                        isSelected
                          ? "bg-[#cfeeff] text-[#2aa7ff] font-bold shadow-sm"
                          : "hover:bg-gray-100 font-medium"
                      ].join(" ")}
                    >
                      {n}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Appointment Queue Table (Only for OPD or GLOBAL) */}
        {(nurseRole === 'OPD' || nurseRole === 'GLOBAL') && (
        <div className="col-span-12 mt-2">
          <h2 className="mb-4 text-[18px] font-bold text-gray-800 font-[Poppins]">
            Upcoming Appointment Queue - Today
          </h2>
          <div className="rounded-xl bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)] overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="bg-[#F8F9FA] px-6 py-4 border-b border-gray-100">
              <div className="grid grid-cols-[60px_130px_250px_250px_140px_120px_100px] items-center text-[16px] font-medium text-[#000000] font-[Poppins] text-left">
                <div className="text-center">No</div>
                <div>Patient ID</div>
                <div>Patient Name</div>
                <div>Doctor Name</div>
                <div>Date</div>
                <div>Time</div>
                <div className="text-center">Action</div>
              </div>
            </div>

            {/* Rows */}
            <div className="divide-y divide-gray-50">
              {appointments.length > 0 ? (
                appointments.map((apt) => (
                  <div key={apt.id} className="grid grid-cols-[60px_130px_250px_250px_140px_120px_100px] items-center px-6 py-4 text-[14px] font-normal text-[#1D242E] font-[Poppins] hover:bg-gray-50 transition-colors text-left">
                    <div>{apt.id}</div>
                    <div>{apt.patientId}</div>
                    <div>{apt.name}</div>
                    <div>{apt.doctor}</div>
                    <div>{apt.date}</div>
                    <div>{apt.time}</div>
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => navigate(`/nurse/appointments/edit/${apt.id}`)}
                        className="p-1.5 text-[#E4A812] hover:bg-yellow-50 rounded-md transition-colors"
                        title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(apt.id)}
                        className="p-1.5 text-[#C40E0E] hover:bg-red-50 rounded-md transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-6 py-10 text-center text-gray-500 italic font-[Poppins]">
                  No upcoming appointments for today.
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </NurseLayout>
  );
}

