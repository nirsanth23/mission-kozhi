import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar, Plus, RefreshCw, Search, ChevronDown, MoreVertical,
  User, CheckCircle, Clock, AlertTriangle, Info, ArrowRight,
  Activity, ChevronLeft, ChevronRight, Wifi, WifiOff, ListFilter, TrendingUp
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthHeaders } from "../services/receptionistService";
import Swal from "sweetalert2";

const STATUS_STYLES = {
  "Scheduled": { bg: "bg-[#FFF7ED]", text: "text-[#C2410C]", border: "border-[#FED7AA]", dot: "bg-[#FB923C]", label: "PENDING", pillBg: "bg-[#F97316]/10", pillText: "text-[#C2410C]" },
  "Confirmed": { bg: "bg-[#ECFDF5]", text: "text-[#065F46]", border: "border-[#6EE7B7]", dot: "bg-[#10B981]", label: "CONFIRMED", pillBg: "bg-[#22C55E]/10", pillText: "text-[#166534]" },
  "Checked In": { bg: "bg-[#EFF6FF]", text: "text-[#1D4ED8]", border: "border-[#BFDBFE]", dot: "bg-[#3B82F6]", label: "CHECKED-IN", pillBg: "bg-[#3B82F6]/10", pillText: "text-[#1E40AF]" },
  "Cancelled": { bg: "bg-[#FEF2F2]", text: "text-[#B91C1C]", border: "border-[#FECACA]", dot: "bg-[#EF4444]", label: "CANCELLED", pillBg: "bg-[#EF4444]/10", pillText: "text-[#991B1B]" },
};

const DOCTOR_STATUS = {
  "Available": { bg: "bg-[#ECFDF5]", text: "text-[#065F46]", dot: "bg-[#10B981]" },
  "Busy": { bg: "bg-[#FFF7ED]", text: "text-[#C2410C]", dot: "bg-[#FB923C]" },
  "Offline": { bg: "bg-[#F1F5F9]", text: "text-[#64748B]", dot: "bg-[#CBD5E1]" },
};

function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
}

function formatTime(timeStr) {
  if (!timeStr) return "--:--";
  try {
    const t = timeStr.replace(".", ":");
    const [h, m] = t.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const display = ((h % 12) || 12);
    return `${display}:${String(m || 0).padStart(2, "0")} ${suffix}`;
  } catch { return timeStr; }
}

function getTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function AppointmentManagement() {
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(getTodayString);
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [viewMode, setViewMode] = useState("Daily");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [departments, setDepartments] = useState(["All Departments"]);
  const [actionMenuOpen, setActionMenuOpen] = useState(null);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("date", selectedDate);
      if (selectedDept !== "All Departments") params.append("dept", selectedDept);

      const res = await fetch(`/api/appointment-management/dashboard?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setDashboard(data);
      }
    } catch (err) {
      console.error("Error fetching dashboard:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDepts = async () => {
    try {
      const res = await fetch("/api/doctors/specializations", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setDepartments(["All Departments", ...data]);
      }
    } catch { }
  };

  useEffect(() => { fetchDepts(); }, []);
  useEffect(() => { fetchDashboard(); }, [selectedDate, selectedDept]);

  // Close action menu on outside click
  useEffect(() => {
    const handler = () => setActionMenuOpen(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  const allAppointments = dashboard?.allAppointments || [];
  const todayAppointments = dashboard?.todayAppointments || [];
  const onDutyDoctors = dashboard?.onDutyDoctors || [];
  const queueStatus = dashboard?.queueStatus || {};
  const schedulingAlerts = dashboard?.schedulingAlerts || [];

  const appointmentsWithNo = useMemo(() => {
    // Sort all appointments by id/createdAt to preserve booking order
    const sorted = [...allAppointments].sort((a, b) => (a.appointmentId || a.id || 0) - (b.appointmentId || b.id || 0));
    
    // Keep track of counts per doctorName + appointmentDate + appointmentTime
    const counts = {};
    
    // Map each appointment to its sequence number
    const idToNo = {};
    sorted.forEach(appt => {
      const docName = appt.doctorName || appt.doctor?.name || "";
      const cleanDoc = docName.replace(/^Dr\.\s+/i, '').trim();
      const date = appt.appointmentDate || "";
      let time = appt.appointmentTime || "";
      if (time.includes(".")) {
        time = time.replace(".", ":");
      }
      
      const key = `${cleanDoc}_${date}_${time}`;
      if (!counts[key]) {
        counts[key] = 0;
      }
      counts[key] += 1;
      idToNo[appt.appointmentId || appt.id] = counts[key];
    });
    
    return idToNo;
  }, [allAppointments]);

  const filteredAppointments = useMemo(() => {
    return allAppointments.filter(a => {
      const pName = a.patientName || a.patient?.name || "";
      const pId = a.patientId || a.patient?.patientId || "";
      const dName = a.doctorName || a.doctor?.name || "";
      
      const matchSearch = !searchQuery ||
        pName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "All" || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [allAppointments, searchQuery, statusFilter]);

  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const pagedAppointments = filteredAppointments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Timeline: group today's appointments by doctor room
  const timelineRooms = useMemo(() => {
    const rooms = {};
    todayAppointments.forEach(a => {
      let room = a.doctor?.wardNumber;
      if (!room && onDutyDoctors.length > 0) {
        const docName = a.doctorName || a.doctor?.name || "";
        const cleanA = docName.replace(/^Dr\.\s+/i, '').toLowerCase();
        const foundDoc = onDutyDoctors.find(d => {
          const cleanB = d.name.replace(/^Dr\.\s+/i, '').toLowerCase();
          return cleanA === cleanB;
        });
        if (foundDoc) {
          room = foundDoc.roomNumber;
        }
      }
      if (!room) room = "Other";
      
      if (!rooms[room]) rooms[room] = [];
      rooms[room].push(a);
    });
    return rooms;
  }, [todayAppointments, onDutyDoctors]);

  const timelineHours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];
  const roomKeys = Object.keys(timelineRooms).slice(0, 6);

  const formatDisplayDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr.replace(/-/g, "/"));
    return d.toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });
  };

  const handleStatusChange = async (id, newStatus) => {
    if (id === -100) {
      Swal.fire({
        title: "Status Updated!",
        text: `Mock appointment status updated to ${newStatus}.`,
        icon: "success",
        timer: 1200,
        showConfirmButton: false
      });
      setActionMenuOpen(null);
      return;
    }
    try {
      const res = await fetch(`/api/appointments/${id}/status`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchDashboard();
        setActionMenuOpen(null);
      }
    } catch (err) {
      console.error("Status update failed:", err);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Cancel Appointment?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#6B7280",
      confirmButtonText: "Yes, Cancel it",
    });
    if (result.isConfirmed) {
      if (id === -100) {
        Swal.fire({ title: "Cancelled", icon: "success", timer: 1200, showConfirmButton: false });
        return;
      }
      try {
        const res = await fetch(`/api/appointments/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
        });
        if (res.ok) {
          fetchDashboard();
          Swal.fire({ title: "Cancelled", icon: "success", timer: 1200, showConfirmButton: false });
        }
      } catch { }
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Appointment Management</h1>
          <p className="text-[#6B7280] text-[14px] font-normal">Manage patient sessions, doctor availability, and facility scheduling.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => Swal.fire("Schedule Session", "Session scheduling coming soon.", "info")}
            className="flex items-center justify-center gap-3 w-[220px] h-[50px] px-4 rounded-[8px] border border-[#001261] bg-white text-[#001261] hover:bg-gray-50 transition shadow-sm font-['Inter',sans-serif]"
          >
            <Calendar size={20} className="text-[#001261] shrink-0" />
            <span className="text-[16px] font-bold leading-[1.2] text-center shrink-0">
              Schedule<br />Session
            </span>
          </button>
          <button
            onClick={() => navigate("/receptionist/appointments/new")}
            className="flex items-center justify-center gap-3 w-[280px] h-[50px] px-4 rounded-[8px] bg-[#001261] text-white hover:opacity-90 transition shadow-[0_1px_2px_rgba(0,0,0,0.05)] font-['Inter',sans-serif]"
          >
            <Plus size={18} className="text-white shrink-0" />
            <span className="text-[16px] font-bold leading-[1.2] text-center shrink-0">
              Create New<br />Appointment
            </span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-4 mb-6 flex items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-1 bg-[#F1F5F9] rounded-xl p-1">
          {["Daily", "Weekly", "Monthly"].map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold transition ${viewMode === mode
                  ? "bg-white text-[#0F172A] shadow-sm"
                  : "text-[#64748B] hover:text-[#0F172A]"
                }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-1 justify-end">
          <div className="flex items-center gap-2 border border-[#E2E8F0] rounded-[8px] bg-[#F8FAFC] px-3 h-[40px] relative">
            <Calendar size={16} className="text-[#64748B] pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={e => { setSelectedDate(e.target.value); setCurrentPage(1); }}
              className="relative w-[110px] text-[13px] font-medium text-[#0F172A] bg-transparent outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:left-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
            />
          </div>

          <div className="relative">
            <select
              value={selectedDept}
              onChange={e => { setSelectedDept(e.target.value); setCurrentPage(1); }}
              className="appearance-none border border-[#E2E8F0] rounded-[8px] bg-[#F8FAFC] pl-3 pr-8 h-[40px] text-[13px] font-medium text-[#0F172A] outline-none cursor-pointer"
            >
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          </div>

          <button
            onClick={fetchDashboard}
            className="flex items-center justify-center border border-[#E2E8F0] rounded-[8px] bg-white w-[54px] h-[40px] text-[#0F172A] hover:bg-gray-50 transition shadow-sm flex-shrink-0"
          >
            <ListFilter size={20} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: Timeline + Table */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Daily Timeline */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9]">
              <h2 className="text-[20px] font-semibold text-[#001261] leading-[28px] font-['Inter',sans-serif]">
                Daily Timeline - {new Date(selectedDate.replace(/-/g, "/")).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </h2>
              <div className="flex items-center gap-2">
                <button onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() - 1);
                  setSelectedDate(d.toISOString().split("T")[0]);
                }} className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400">
                  <ChevronLeft size={16} />
                </button>
                <button onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() + 1);
                  setSelectedDate(d.toISOString().split("T")[0]);
                }} className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                    <th className="w-20 px-4 py-3 text-[12px] font-semibold text-[#64748B]">Time</th>
                    {(roomKeys.length > 0 ? roomKeys : ["Room 101", "Room 102", "Room 103"]).map(room => (
                      <th key={room} className="px-4 py-3 text-[12px] font-semibold text-[#64748B]">{room}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timelineHours.map(hour => (
                    <tr key={hour} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFC] transition">
                      <td className="px-4 py-3 text-[12px] font-medium text-[#94A3B8]">{hour}</td>
                      {(roomKeys.length > 0 ? roomKeys : ["Room 101", "Room 102", "Room 103"]).map(room => {
                        const appt = timelineRooms[room]?.find(a => {
                          const t = (a.appointmentTime || "").replace(".", ":");
                          const [h] = t.split(":").map(Number);
                          const [slotH] = hour.split(":").map(Number);
                          return h === slotH;
                        });
                        if (!appt) return <td key={room} className="px-4 py-3" />;
                        const s = STATUS_STYLES[appt.status] || STATUS_STYLES["Scheduled"];
                        return (
                          <td key={room} className="px-4 py-3">
                            <div className={`rounded-lg px-2 py-1.5 border ${s.bg} ${s.border} cursor-pointer`}>
                              <p className={`text-[10px] font-bold uppercase tracking-wide mb-0.5 ${s.text}`}>{s.label}</p>
                              <p className="text-[11px] font-bold text-[#0F172A] leading-tight truncate max-w-[90px]">
                                {appt.patientName || appt.patient?.name || "Patient"}
                              </p>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {isLoading && (
              <div className="px-6 py-4 text-center text-sm text-gray-400">Loading timeline...</div>
            )}
            {!isLoading && todayAppointments.length === 0 && (
              <div className="px-6 py-6 text-center text-sm text-gray-400 italic">No appointments scheduled for this date.</div>
            )}
          </div>

          {/* All Appointments Table */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
            <div className="px-6 pt-6 pb-4 border-b border-[#F1F5F9]">
              <h2 className="text-[20px] font-semibold text-[#001261] leading-[28px] font-['Inter',sans-serif]">All Appointments</h2>
            </div>

             <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[12px] font-semibold h-[48px]">
                  <th className="px-6 py-3">Appointment No</th>
                  <th className="px-6 py-3">Patient Name</th>
                  <th className="px-6 py-3">Dr. In Charge</th>
                  <th className="px-6 py-3">Date & Time</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#061E8A] border-t-transparent" />
                      <p className="mt-2 text-xs text-gray-400 font-medium">Loading appointments...</p>
                    </td>
                  </tr>
                ) : pagedAppointments.length > 0 ? pagedAppointments.map(appt => {
                  const s = STATUS_STYLES[appt.status] || STATUS_STYLES["Scheduled"];
                  const appNo = appointmentsWithNo[appt.appointmentId || appt.id] || "—";
                  return (
                    <tr key={appt.id} className="hover:bg-[#F8F9FD] transition">
                      {/* Appointment No */}
                      <td className="px-6 py-4">
                        <p className="text-[12px] font-bold text-[#061E8A]">#{appNo}</p>
                      </td>
                      {/* Patient Name */}
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-[13px] font-bold text-[#0F172A] leading-tight">{appt.patientName || appt.patient?.name || "—"}</p>
                          <p className="text-[10px] text-[#94A3B8]">ID: {appt.patientId || appt.patient?.patientId || "—"}</p>
                        </div>
                      </td>
                      {/* Doctor */}
                      <td className="px-6 py-4">
                        <p className="text-[12px] font-bold text-[#334155]">
                          {appt.doctorName ? (appt.doctorName.startsWith("Dr.") ? appt.doctorName : `Dr. ${appt.doctorName}`) : (appt.doctor?.name ? (appt.doctor.name.startsWith("Dr.") ? appt.doctor.name : `Dr. ${appt.doctor.name}`) : "—")}
                        </p>
                        {(appt.department || appt.doctor?.specialization) && (
                          <p className="text-[10px] text-[#94A3B8] font-normal mt-0.5">
                            {appt.department || appt.doctor?.specialization}
                          </p>
                        )}
                      </td>
                      {/* Date & Time */}
                      <td className="px-6 py-4">
                        <p className="text-[12px] font-medium text-[#334155]">{appt.appointmentDate || "—"}</p>
                        <p className="text-[10px] text-[#94A3B8]">{formatTime(appt.appointmentTime)}</p>
                      </td>
                      {/* Status */}
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-3 py-[4px] rounded-full text-[12px] font-bold ${s.pillBg} ${s.pillText}`}>
                          {appt.status === "Checked In" ? "Checked-in" : (appt.status || "Unknown")}
                        </span>
                      </td>
                      {/* Actions */}
                      <td className="px-6 py-4 text-right relative">
                        <button
                          onClick={e => { e.stopPropagation(); setActionMenuOpen(actionMenuOpen === appt.id ? null : appt.id); }}
                          className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400"
                        >
                          <MoreVertical size={16} />
                        </button>
                        {actionMenuOpen === appt.id && (
                          <div className="absolute right-6 top-10 z-50 bg-white border border-gray-100 rounded-xl shadow-xl p-1 min-w-[160px]" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={() => handleStatusChange(appt.id, "Confirmed")}
                              className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition"
                            >
                              Mark as Confirmed
                            </button>
                            <button
                              onClick={() => navigate("/receptionist/patient-checkin")}
                              className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition"
                            >
                              Mark as Checked In
                            </button>
                            <button
                              onClick={() => navigate(`/receptionist/appointments/reschedule-cancel/${appt.id}`)}
                              className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition"
                            >
                              Reschedule / Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center text-gray-400 text-sm italic">
                      No appointments match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {filteredAppointments.length > 0 && (
              <div className="px-6 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC] flex items-center justify-between">
                <span className="text-[12px] text-[#64748B]">
                  Showing <span className="font-bold text-[#0F172A]">{(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, filteredAppointments.length)}</span> of {filteredAppointments.length} entries
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:bg-white disabled:opacity-40 transition"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }).map((_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg border text-[12px] font-semibold transition ${currentPage === page
                            ? "bg-[#061E8A] text-white border-[#061E8A]"
                            : "bg-white border-[#E2E8F0] text-[#64748B] hover:bg-gray-50"
                          }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:bg-white disabled:opacity-40 transition"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="col-span-12 lg:col-span-4 space-y-5">

          {/* On-Duty Doctors */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] overflow-hidden w-full font-['Inter',sans-serif]">
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <h2 className="text-[20px] font-semibold text-[#001261] leading-[28px] font-['Inter',sans-serif]">On-Duty Doctors</h2>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                <span className="text-[11px] font-bold text-[#10B981] uppercase tracking-wide">Live</span>
              </div>
            </div>
            <div className="divide-y divide-[#F8FAFC] max-h-[320px] overflow-y-auto">
              {onDutyDoctors.length > 0 ? onDutyDoctors.slice(0, 6).map(doc => {
                const ds = DOCTOR_STATUS[doc.status] || DOCTOR_STATUS["Offline"];
                return (
                  <div key={doc.id} className="flex items-center gap-3 px-6 py-4 hover:bg-[#F8FAFC] transition">
                    <div className="w-10 h-10 rounded-full bg-[#E0E7FF] flex items-center justify-center font-bold text-[#061E8A] text-[13px] flex-shrink-0 overflow-hidden">
                      {doc.profilePic
                        ? <img src={doc.profilePic} alt={doc.name} className="w-full h-full object-cover" />
                        : getInitials(doc.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-[#0F172A] truncate">
                        {doc.name?.startsWith("Dr.") ? doc.name : `Dr. ${doc.name}`}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {doc.specialization} • {doc.roomNumber}
                      </p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${ds.bg} ${ds.text}`}>
                      {doc.status}
                    </span>
                  </div>
                );
              }) : (
                <div className="px-6 py-8 text-center text-sm text-gray-400 italic">No doctors on duty today.</div>
              )}
            </div>
            <div className="px-6 pb-6 pt-2">
              <button
                onClick={() => navigate("/receptionist/doctors-schedule")}
                className="w-full flex items-start gap-3.5 p-4 rounded-[8px] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-left transition"
              >
                <div className="flex-shrink-0 mt-0.5">
                  <Calendar size={20} className="text-[#3B82F6]" />
                </div>
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A] leading-tight">View Full Staff Schedule</p>
                  <p className="text-[13px] text-[#475569] mt-1 leading-normal">Check availability and shift times for all doctors.</p>
                </div>
              </button>
            </div>
          </div>

          {/* Queue Status */}
          <div className="bg-[#0D258C] rounded-[12px] p-[24px] shadow-[0_4px_6px_-4px_rgba(0,0,0,0.1),0_10px_15px_-3px_rgba(0,0,0,0.1)] relative overflow-hidden text-white w-full font-['Inter',sans-serif]">
            <p className="text-[10px] font-bold text-white/60 uppercase tracking-[1px] mb-3">Queue Status</p>
            <div className="flex items-end gap-2 mb-1 z-10 relative">
              <span className="text-[48px] font-bold leading-none">{queueStatus.waitingCount ?? 0}</span>
              <span className="text-[20px] font-semibold text-white/80 mb-1.5">Waiting</span>
            </div>
            <div className="flex items-center gap-1.5 mb-4 z-10 relative">
              <TrendingUp size={14} className="text-[#10B981]" />
              <span className="text-[11px] text-[#10B981] font-semibold">
                +{queueStatus.checkedInCount ?? 0} from last hour
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mb-2 z-10 relative">
              <div
                className="bg-[#3B82F6] h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, queueStatus.efficiencyPct || 0)}%` }}
              />
            </div>
            <p className="text-[11px] text-white/50 italic z-10 relative">
              Current efficiency: {queueStatus.efficiencyPct ?? 0}% based on session turnover.
            </p>
          </div>

          {/* Scheduling Alerts */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] overflow-hidden font-['Inter',sans-serif]">
            <div className="px-6 pt-6 pb-4">
              <h2 className="text-[20px] font-semibold text-[#001261] leading-[28px]">Scheduling Alerts</h2>
            </div>
            <div className="px-6 pb-6 space-y-3 max-h-[300px] overflow-y-auto">
              {schedulingAlerts.length > 0 ? schedulingAlerts.map((alert, idx) => {
                const isConflict = alert.type === "conflict";
                const isCancelled = alert.type === "cancelled";
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-3.5 p-4 rounded-[8px] ${isConflict ? "bg-[#FFF5F5]" : isCancelled ? "bg-[#EFF6FF]" : "bg-[#F0FDF4]"
                      }`}
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {isConflict ? (
                        <AlertTriangle size={20} className="text-[#EF4444]" />
                      ) : isCancelled ? (
                        <Info size={20} className="text-[#3B82F6]" />
                      ) : (
                        <CheckCircle size={20} className="text-[#22C55E]" />
                      )}
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0F172A] leading-tight">{alert.title}</p>
                      <p className="text-[13px] text-[#475569] mt-1 leading-normal">{alert.message}</p>
                    </div>
                  </div>
                );
              }) : (
                <div className="py-8 text-center text-sm text-gray-400 italic">No alerts for today.</div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
