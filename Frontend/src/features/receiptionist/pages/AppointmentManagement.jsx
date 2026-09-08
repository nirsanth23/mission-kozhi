import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Calendar, Plus, RefreshCw, Search, ChevronDown, MoreVertical,
  User, CheckCircle, Clock, AlertTriangle, Info, ArrowRight,
  Activity, ChevronLeft, ChevronRight, Wifi, WifiOff, ListFilter, TrendingUp,
  X, Loader2, UserPlus, Bed, DoorOpen, CheckCircle2, ArrowLeft, FileDown
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthHeaders } from "../services/receptionistService";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import hospitalLogo from "../../../assets/healing_nest_logo.png";
import Swal from "../../../utils/customSwal.js";
import Pagination from "../../../utils/pagination.jsx";

const getLocalDateStr = (d = new Date()) => {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const STATUS_STYLES = {
  "Scheduled": { bg: "bg-[#FFF7ED]", text: "text-[#C2410C]", border: "border-[#FED7AA]", dot: "bg-[#FB923C]", label: "SCHEDULED", pillBg: "bg-[#F97316]/10", pillText: "text-[#C2410C]" },
  "Confirmed": { bg: "bg-[#ECFDF5]", text: "text-[#065F46]", border: "border-[#6EE7B7]", dot: "bg-[#10B981]", label: "CONFIRMED", pillBg: "bg-[#22C55E]/10", pillText: "text-[#166534]" },
  "Checked In": { bg: "bg-[#EFF6FF]", text: "text-[#1D4ED8]", border: "border-[#BFDBFE]", dot: "bg-[#3B82F6]", label: "CHECKED-IN", pillBg: "bg-[#3B82F6]/10", pillText: "text-[#1E40AF]" },
  "Cancelled": { bg: "bg-[#FEF2F2]", text: "text-[#B91C1C]", border: "border-[#FECACA]", dot: "bg-[#EF4444]", label: "CANCELLED", pillBg: "bg-[#EF4444]/10", pillText: "text-[#991B1B]" },
  "Completed": { bg: "bg-[#F5F3FF]", text: "text-[#6D28D9]", border: "border-[#DDD6FE]", dot: "bg-[#8B5CF6]", label: "COMPLETED", pillBg: "bg-[#8B5CF6]/10", pillText: "text-[#5B21B6]" },
};

const getStatusStyle = (status) => {
  if (!status) return STATUS_STYLES["Scheduled"];
  const normalized = String(status).trim().toLowerCase();
  if (normalized === "completed") return STATUS_STYLES["Completed"];
  if (normalized === "checked in" || normalized === "checked-in" || normalized === "checked_in") return STATUS_STYLES["Checked In"];
  if (normalized === "confirmed") return STATUS_STYLES["Confirmed"];
  if (normalized === "cancelled" || normalized === "canceled") return STATUS_STYLES["Cancelled"];
  if (normalized === "scheduled" || normalized === "pending") return STATUS_STYLES["Scheduled"];
  return STATUS_STYLES[status] || STATUS_STYLES["Scheduled"];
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

const WeeklyCalendarView = ({ weekDateStr, appointments, appointmentsWithNo, onDateSelect, calculateExactTime }) => {
  const baseDate = new Date(weekDateStr.replace(/-/g, "/"));
  const dayOfWeek = baseDate.getDay();
  const diff = baseDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday start
  const monday = new Date(baseDate.setDate(diff));

  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9]">
        <h2 className="text-[20px] font-semibold text-[#061E8A] leading-[28px] font-['Poppins',sans-serif]">
          Weekly View - {weekDays[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} to {weekDays[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </h2>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-[#FFF7ED] border border-[#FED7AA]"></div><span className="text-[12px] font-semibold text-[#64748B]">Scheduled</span></div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-[#ECFDF5] border border-[#6EE7B7]"></div><span className="text-[12px] font-semibold text-[#64748B]">Confirmed</span></div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-[#EFF6FF] border border-[#BFDBFE]"></div><span className="text-[12px] font-semibold text-[#64748B]">Checked-In</span></div>
          <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-[#F5F3FF] border border-[#DDD6FE]"></div><span className="text-[12px] font-semibold text-[#64748B]">Completed</span></div>
        </div>
      </div>
      <div className="grid grid-cols-7 divide-x divide-[#F1F5F9] min-h-[400px]">
        {weekDays.map((date, idx) => {
          const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
          const parseTimeToMinutes = (t) => {
            if (!t) return 0;
            const clean = t.trim().toUpperCase();
            const isPM = clean.includes("PM");
            const isAM = clean.includes("AM");
            const parts = clean.replace(/[APM\s]/g, "").split(/[:.]/);
            let h = parseInt(parts[0] || 0, 10);
            const m = parseInt(parts[1] || 0, 10);
            if (isPM && h < 12) h += 12;
            if (isAM && h === 12) h = 0;
            return h * 60 + m;
          };

          const dayAppts = appointments.filter(a => a.appointmentDate === dateString).sort((a, b) => {
            const appNoA = appointmentsWithNo ? (appointmentsWithNo[a.appointmentId || a.id] || a.queueNumber || 999) : 999;
            const appNoB = appointmentsWithNo ? (appointmentsWithNo[b.appointmentId || b.id] || b.queueNumber || 999) : 999;

            const timeStrA = calculateExactTime ? calculateExactTime(a, appNoA) : a.appointmentTime;
            const timeStrB = calculateExactTime ? calculateExactTime(b, appNoB) : b.appointmentTime;

            const minsA = parseTimeToMinutes(timeStrA || a.appointmentTime);
            const minsB = parseTimeToMinutes(timeStrB || b.appointmentTime);

            if (minsA !== minsB) return minsA - minsB;
            if (appNoA !== appNoB) return appNoA - appNoB;

            const docA = (a.doctorName || a.doctor?.name || "").toLowerCase();
            const docB = (b.doctorName || b.doctor?.name || "").toLowerCase();
            if (docA !== docB) return docA.localeCompare(docB);

            return (a.id || 0) - (b.id || 0);
          });
          const isToday = dateString === getTodayString();
          
          return (
            <div key={idx} className="flex flex-col">
              <div className={`p-3 text-center border-b border-[#F1F5F9] cursor-pointer transition ${isToday ? 'bg-[#061E8A]/5' : 'hover:bg-gray-50'}`} onClick={() => onDateSelect(dateString)}>
                <p className="text-[11px] font-bold tracking-widest text-[#64748B] uppercase">{date.toLocaleDateString("en-US", { weekday: "short" })}</p>
                <p className={`text-[22px] font-bold mt-1 ${isToday ? 'text-[#061E8A]' : 'text-gray-900'}`}>{date.getDate()}</p>
                <p className="text-[10px] font-semibold text-gray-400 mt-0.5">{dayAppts.length} Appts</p>
              </div>
              <div className="p-2 flex-1 space-y-2 bg-[#FAFBFC] overflow-y-auto">
                {dayAppts.map(appt => {
                  const s = getStatusStyle(appt.status);
                  const appNo = appointmentsWithNo ? (appointmentsWithNo[appt.appointmentId || appt.id] || "") : "";
                  return (
                    <div key={appt.id || appt.appointmentId} className={`p-2 rounded-lg border shadow-sm ${s.bg} ${s.border}`}>
                      <div className="flex justify-between items-start mb-1">
                        <span className={`text-[9px] font-bold uppercase ${s.text}`}>#{appNo} - {calculateExactTime(appt, appNo)}</span>
                      </div>
                      <p className="text-[11px] font-bold text-[#0F172A] leading-tight truncate">{appt.patientName || appt.patient?.name}</p>
                      <p className="text-[9px] font-semibold text-[#64748B] truncate mt-0.5">{appt.doctorName ? (appt.doctorName.startsWith("Dr.") ? appt.doctorName : `Dr. ${appt.doctorName}`) : "—"}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MonthlyCalendarView = ({ monthDateStr, appointments, onDateSelect }) => {
  const baseDate = new Date(monthDateStr.replace(/-/g, "/"));
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startingDay = firstDay.getDay() || 7; // Monday = 1, Sunday = 7
  
  const daysInMonth = lastDay.getDate();
  const calendarDays = [];
  
  // Previous month padding
  for (let i = 1; i < startingDay; i++) {
    calendarDays.push(null);
  }
  
  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const dStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
    calendarDays.push(dStr);
  }
  
  return (
    <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-semibold text-[#061E8A] leading-[28px] font-['Poppins',sans-serif]">
          Monthly View - {firstDay.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-4 text-[11px] font-medium text-[#64748B]">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FB923C]"></span>
            <span>Scheduled</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
            <span>Confirmed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3B82F6]"></span>
            <span>Completed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#EF4444]"></span>
            <span>Cancelled</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b border-[#F1F5F9]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => (
          <div key={day} className="py-2 text-center text-[11px] font-bold tracking-widest text-[#64748B] uppercase">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 divide-x divide-y divide-[#F1F5F9] border-t border-l border-[#F1F5F9]">
        {calendarDays.map((dateStr, idx) => {
          if (!dateStr) return <div key={`empty-${idx}`} className="min-h-[118px] bg-[#F8FAFC]" />;
          
          const dayAppts = appointments.filter(a => a.appointmentDate === dateStr);
          const isToday = dateStr === getTodayString();
          const dayNum = parseInt(dateStr.split("-")[2], 10);
          
          const scheduledCount = dayAppts.filter(a => {
            const st = (a.status || "").toLowerCase();
            return st === "scheduled" || st === "pending" || (!a.status);
          }).length;
          const confirmedCount = dayAppts.filter(a => (a.status || "").toLowerCase() === "confirmed").length;
          const completedCount = dayAppts.filter(a => (a.status || "").toLowerCase() === "completed").length;
          const cancelledCount = dayAppts.filter(a => {
            const st = (a.status || "").toLowerCase();
            return st === "cancelled" || st === "canceled";
          }).length;
          
          // Exclude "checked in" from total count badge in the top right corner
          const totalExcludingCheckin = dayAppts.filter(a => (a.status || "").toLowerCase() !== "checked in").length;
          const hasAnyStatus = scheduledCount > 0 || confirmedCount > 0 || completedCount > 0 || cancelledCount > 0;
          
          return (
            <div 
              key={dateStr} 
              onClick={() => onDateSelect(dateStr)}
              className={`min-h-[118px] p-2 cursor-pointer transition flex flex-col justify-between ${isToday ? 'bg-[#061E8A]/5' : 'hover:bg-gray-50'}`}
            >
              <div className="flex justify-between items-start mb-1.5">
                <span className={`text-[14px] font-bold ${isToday ? 'text-[#061E8A]' : 'text-gray-900'}`}>{dayNum}</span>
                {totalExcludingCheckin > 0 && (
                  <span className="text-[10px] font-bold bg-[#061E8A] text-white px-1.5 py-0.5 rounded-full">{totalExcludingCheckin}</span>
                )}
              </div>
              {hasAnyStatus && (
                <div className="space-y-0.5 mt-auto">
                  {scheduledCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#FB923C] shrink-0"></div>
                      <span className="text-[10px] font-semibold text-[#64748B] leading-tight truncate">{scheduledCount} Scheduled</span>
                    </div>
                  )}
                  {confirmedCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0"></div>
                      <span className="text-[10px] font-semibold text-[#64748B] leading-tight truncate">{confirmedCount} Confirmed</span>
                    </div>
                  )}
                  {completedCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0"></div>
                      <span className="text-[10px] font-semibold text-[#64748B] leading-tight truncate">{completedCount} Completed</span>
                    </div>
                  )}
                  {cancelledCount > 0 && (
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shrink-0"></div>
                      <span className="text-[10px] font-semibold text-[#64748B] leading-tight truncate">{cancelledCount} Cancelled</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function AppointmentManagement() {
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(getTodayString);
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [viewMode, setViewMode] = useState("Daily");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [doctorFilter, setDoctorFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [appointmentTypeTab, setAppointmentTypeTab] = useState("Consultation"); // "Consultation" or "OPD"

  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [departments, setDepartments] = useState(["All Departments"]);
  const [actionMenuOpen, setActionMenuOpen] = useState(null);
  const [doctorSchedules, setDoctorSchedules] = useState([]);

  // OPD Appointments List & Creation Modal State
  const [opdListModalOpen, setOpdListModalOpen] = useState(false);
  const [opdAppointmentsList, setOpdAppointmentsList] = useState([]);
  const [opdSearchQuery, setOpdSearchQuery] = useState("");
  const [opdCurrentPage, setOpdCurrentPage] = useState(1);
  const [opdRowsPerPage, setOpdRowsPerPage] = useState(10);
  const [patientsList, setPatientsList] = useState([]);
  const [doctorsList, setDoctorsList] = useState([]);

  const [opdCreateModalOpen, setOpdCreateModalOpen] = useState(false);
  const [opdRoomModalOpen, setOpdRoomModalOpen] = useState(false);
  const [opdRoomsList, setOpdRoomsList] = useState([]);
  const [selectedOpdRoom, setSelectedOpdRoom] = useState("Room 121");
  const [isLoadingOpdRooms, setIsLoadingOpdRooms] = useState(false);
  const [isSavingOpd, setIsSavingOpd] = useState(false);
  const [opdApptSeq, setOpdApptSeq] = useState(1);
  const [opdForm, setOpdForm] = useState({
    patientId: "",
    patientName: "",
    doctorName: "",
    appointmentNo: "",
    roomNo: "Room 121",
    purpose: "",
    totalAmount: "500.00",
    paymentStatus: "Pending"
  });

  const handleOpenOpdList = async () => {
    setOpdListModalOpen(true);
    fetchOpdAppointments();
    fetchPatientsAndDoctors();
  };

  const fetchOpdAppointments = async () => {
    try {
      const res = await fetch("/api/receptionist/opd-appointments", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setOpdAppointmentsList(data);
          return;
        }
      }
    } catch (e) {}

    try {
      const res = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        const opdOnly = (data || []).filter(a =>
          a.department === "OPD" ||
          (a.consultationType && a.consultationType.toLowerCase().includes("opd")) ||
          (a.notes && a.notes.toLowerCase().includes("opd"))
        ).sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.id || 0);
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.id || 0);
          return timeB - timeA;
        });
        setOpdAppointmentsList(opdOnly);
      }
    } catch (e) {}
  };

  const fetchPatientsAndDoctors = async () => {
    try {
      const pRes = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      if (pRes.ok) setPatientsList(await pRes.json());

      const dRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
      if (dRes.ok) {
        const data = await dRes.json();
        const filteredDocs = (data || []).filter(d => {
          const spec = (d.specialization || d.department || "").toLowerCase();
          return !spec.includes("general medicine") && !spec.includes("general surgeon") && !spec.includes("general practice");
        });
        setDoctorsList(filteredDocs);
      }
    } catch (e) {}
  };

  const handleDoctorSelectInOpdCreate = (selectedDocName) => {
    setOpdForm(prev => {
      if (!selectedDocName) {
        return {
          ...prev,
          doctorName: "",
          appointmentNo: "",
          roomNo: ""
        };
      }
      return {
        ...prev,
doctorName: selectedDocName,
        appointmentNo: opdApptSeq,
        roomNo: prev.roomNo || "OPD Room 1"
      };
    });
  };

  const fetchNextOpdAppointmentNo = async () => {
    try {
      const todayStr = getLocalDateStr();
      const res = await fetch(`/api/receptionist/opd-appointments/next-number?date=${todayStr}`, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        return data.nextAppointmentNo || 1;
      }
    } catch (e) {}
    return 1;
  };

  const fetchOpdFee = async () => {
    try {
      const res = await fetch("/api/admin/service-other-pricing", { headers: getAuthHeaders() });
      if (res.ok) {
        const sections = await res.json();
        for (const sec of sections) {
          if (sec.items && Array.isArray(sec.items)) {
            const found = sec.items.find(item => item.name && item.name.toLowerCase().includes("opd appointment"));
            if (found && (found.price != null || found.charge != null)) {
              const val = found.price != null ? found.price : found.charge;
              return parseFloat(val).toFixed(2);
            }
          }
        }
      }
    } catch (e) {}
    return "2000.00";
  };

  const handleOpenCreateForPatient = async (patient) => {
    const [nextNo, feeAmount] = await Promise.all([fetchNextOpdAppointmentNo(), fetchOpdFee()]);
    setOpdForm({
      patientId: patient.patientId || patient.id || "",
      patientName: patient.patientName || patient.name || "",
      appointmentNo: String(nextNo),
      purpose: "",
      totalAmount: feeAmount,
      paymentStatus: "Pending",
      paymentMethod: "Cash"
    });
    setOpdCreateModalOpen(true);
  };

  const fetchOpdRooms = async () => {
    setIsLoadingOpdRooms(true);
    try {
      const [bedsRes, wardsRes] = await Promise.all([
        fetch("/api/admin/beds", { headers: getAuthHeaders() }),
        fetch("/api/admin/wards", { headers: getAuthHeaders() })
      ]);
      let bedsList = [];
      let wardsList = [];
      if (bedsRes.ok) bedsList = await bedsRes.json();
      if (wardsRes.ok) wardsList = await wardsRes.json();

      const opdWards = wardsList.filter(w => (w.type || "").toLowerCase().includes("opd") || (w.name || "").toLowerCase().includes("opd"));
      const opdWardIds = new Set(opdWards.map(w => String(w.id)));
      const opdWardNames = new Set(opdWards.map(w => (w.name || "").toLowerCase()));

      const availableOpdBeds = bedsList.filter(b => {
        const isOpdCategory = (b.roomCategory || "").toLowerCase() === "opd" || (b.roomCategory || "").toLowerCase() === "outpatient";
        const isOpdWard = opdWardIds.has(String(b.wardId)) || opdWardNames.has((b.wardUnit || "").toLowerCase());
        const isAvailable = (b.status || "").toLowerCase() === "available";
        return (isOpdCategory || isOpdWard) && isAvailable;
      });

      setOpdRoomsList(availableOpdBeds.length > 0 ? availableOpdBeds : bedsList.filter(b => (b.status || "").toLowerCase() === "available").slice(0, 4));
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingOpdRooms(false);
    }
  };

  const handleOpenRoomSelection = async () => {
    if (!opdForm.doctorName) {
      Swal.fire({
        title: "Doctor Selection Required",
        text: "Please select an assigned doctor before proceeding.",
        icon: "warning",
        confirmButtonColor: "#001261"
      });
      return;
    }
    await fetchOpdRooms();
    setOpdCreateModalOpen(false);
    setOpdRoomModalOpen(true);
  };

  const handleSaveOpdAppointmentInMgmt = async (e) => {
    if (e) e.preventDefault();
    setIsSavingOpd(true);
    try {
      const todayStr = getLocalDateStr();
      const assignedRoom = selectedOpdRoom || opdForm.roomNo || "Room 121";

      const payload = {
        patientId: opdForm.patientId || "HMS-PAT-001",
        patientName: opdForm.patientName,
        doctorName: opdForm.doctorName || "OPD Doctor",
        date: todayStr,
        appointmentNo: String(opdForm.appointmentNo || "1"),
        purposeOfVisit: opdForm.purpose ? opdForm.purpose.trim() : "",
        roomNo: assignedRoom,
        totalPayment: parseFloat(opdForm.totalAmount) || 2000.00,
        paymentStatus: opdForm.paymentStatus || "Paid",
        paymentMethod: opdForm.paymentMethod || "Cash"
      };

      // Save directly to opd_appointments database table
      const res = await fetch("/api/receptionist/opd-appointments", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const newRecord = await res.json();
        setOpdAppointmentsList(prev => [newRecord, ...prev]);
        setOpdApptSeq(prev => prev + 1);
        setOpdCreateModalOpen(false);
        setOpdRoomModalOpen(false);
        fetchDashboard();

        // Post transaction to Consultation Billing (billing page -> consultation -> consultation transactions)
        const billingPayload = {
          patientName: opdForm.patientName,
          doctorName: "OPD",
          appointmentId: newRecord.appointmentId || opdForm.patientId || "OPD-" + opdForm.appointmentNo,
          date: todayStr,
          amount: parseFloat(opdForm.totalAmount) || 2000.00,
          method: opdForm.paymentMethod || "Cash",
          status: opdForm.paymentStatus || "Paid"
        };

        try {
          await fetch("/api/receptionist/consultation-billing", {
            method: "POST",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json"
            },
            body: JSON.stringify(billingPayload)
          });
        } catch (bErr) {
          console.error("Error saving consultation billing transaction for OPD:", bErr);
        }

        Swal.fire({
          title: "OPD Room Assigned & Appointment Saved!",
          text: `OPD Appointment #${opdForm.appointmentNo} (${newRecord.appointmentId || ""}) assigned to ${assignedRoom} for ${opdForm.patientName}.`,
          icon: "success",
          timer: 2500,
          showConfirmButton: false
        });
      } else {
        throw new Error("Failed to save OPD appointment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Error",
        text: "Could not save OPD appointment. Please try again.",
        icon: "error",
        confirmButtonColor: "#001261"
      });
    } finally {
      setIsSavingOpd(false);
    }
  };

  const handlePrintOpdInvoice = (data) => {
    const pName = data?.patientName || "Patient";
    const pId = data?.patientId || "HMS-PAT-001";
    const apptNo = data?.appointmentNo || "1";
    const purpose = data?.purpose || "General OPD Checkup";
    const totalAmt = parseFloat(data?.totalAmount) || 2000.00;
    const pMethod = data?.paymentMethod || "Cash";
    const pStatus = data?.paymentStatus || "Paid";
    const todayStr = getLocalDateStr();

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    if (hospitalLogo) {
      try { doc.addImage(hospitalLogo, 'PNG', 14, 15, 30, 30); } catch(e){}
    }
    doc.setFontSize(22);
    doc.setTextColor(30, 58, 138);
    doc.text("Healing Nest Care", 50, 25);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("123 Health Avenue, Medical District", 50, 32);
    doc.text("Phone: +1 234 567 8900 | Email: contact@healingnest.com", 50, 38);

    // Invoice Title
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text("PAYMENT INVOICE", pageWidth - 14, 25, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Date: ${todayStr}`, pageWidth - 14, 32, { align: 'right' });

    // Large Appointment Number
    doc.setFontSize(18);
    doc.setTextColor(30, 58, 138);
    doc.text(`OPD No: #${apptNo}`, pageWidth - 14, 42, { align: 'right' });

    doc.line(14, 50, pageWidth - 14, 50);

    // Patient Details
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Billed To:", 14, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Patient Name: ${pName}`, 14, 66);
    doc.text(`Patient ID: ${pId}`, 14, 72);

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Appointment Details:", pageWidth / 2, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Department: OPD (Outpatient Department)`, pageWidth / 2, 66);
    doc.text(`Purpose of Visit: ${purpose}`, pageWidth / 2, 72);
    doc.text(`Time: ${timeStr}`, pageWidth / 2, 78);

    // Payment Details Table
    const consultationFee = (totalAmt * 0.75).toFixed(2);
    const serviceFee = (totalAmt * 0.25).toFixed(2);

    doc.autoTable({
      startY: 90,
      head: [['Description', 'Amount (LKR)']],
      body: [
        ['OPD Consultation Fee', consultationFee],
        ['Hospital Facility & Service Fee', serviceFee],
      ],
      foot: [['Total Amount', totalAmt.toFixed(2)]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] }
    });

    // Footer details
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(10);
    doc.text(`Payment Method: ${pMethod}`, 14, finalY);
    doc.text(`Payment Status: ${pStatus.toUpperCase()}`, 14, finalY + 6);

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Thank you for choosing Healing Nest Care.", pageWidth / 2, 280, { align: 'center' });

    doc.save(`OPD_Invoice_${pName.replace(/\s+/g, '_')}_#${apptNo}.pdf`);
  };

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
        const filtered = (data || []).filter(d => {
          const s = d.toLowerCase();
          return !s.includes("general medicine") && !s.includes("general surgeon") && !s.includes("general practice");
        });
        setDepartments(["All Departments", ...filtered]);
      }
    } catch { }
  };

  const fetchDoctorSchedules = async () => {
    try {
      const res = await fetch(`/api/doctor-schedules?date=${selectedDate}`, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setDoctorSchedules(data.doctors || []);
      }
    } catch { }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      const res = await fetch(`/api/appointments/${id}/status`, {
        method: "PATCH",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchDashboard();
        Swal.fire({
          title: "Status Updated",
          text: `Appointment marked as ${status}`,
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        Swal.fire("Error", "Failed to update status", "error");
      }
    } catch (e) {
      Swal.fire("Error", "Network error", "error");
    }
  };

  useEffect(() => { 
    fetchDepts(); 
    fetchOpdAppointments();
  }, []);
  useEffect(() => { 
    fetchDashboard(); 
    fetchDoctorSchedules();
  }, [selectedDate, selectedDept]);

  // Close action menu and filter dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      setActionMenuOpen(null);
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target)) {
        setIsFilterDropdownOpen(false);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  const allAppointments = dashboard?.allAppointments || [];
  const todayAppointments = dashboard?.todayAppointments || [];
  const onDutyDoctors = dashboard?.onDutyDoctors || [];
  const queueStatus = dashboard?.queueStatus || {};
  const schedulingAlerts = dashboard?.schedulingAlerts || [];

  const uniqueDoctors = useMemo(() => {
    const set = new Set();
    allAppointments.forEach(a => {
      const dName = a.doctorName || a.doctor?.name || "";
      if (dName) {
        const clean = dName.startsWith("Dr.") ? dName : `Dr. ${dName}`;
        set.add(clean);
      }
    });
    return Array.from(set).sort();
  }, [allAppointments]);

  const appointmentsWithNo = useMemo(() => {
    const normalizeSlotTime = (tStr) => {
      if (!tStr) return "";
      const clean = tStr.trim();
      const match = clean.match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/i);
      if (!match) return clean;
      let h = parseInt(match[1], 10);
      const m = match[2];
      const ampm = match[3] ? match[3].toUpperCase() : null;
      if (ampm === "PM" && h < 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      return `${String(h).padStart(2, '0')}:${m}`;
    };

    const getApptSortKey = (appt) => {
      const time = appt.scheduledAt || appt.createdAt;
      const numId = (() => {
        const idStr = appt?.appointmentId || appt?.id || "";
        if (typeof idStr === "number") return idStr;
        const match = String(idStr).match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      })();
      return {
        timeVal: time ? new Date(time).getTime() : 0,
        numId,
        qNum: appt.queueNumber || 0
      };
    };

    // Group appointments by Doctor + Date + Normalized Time Slot
    const slotGroups = {};
    allAppointments.forEach(appt => {
      if (appt.status === "Cancelled") return;
      const docName = (appt.doctorName || appt.doctor?.name || "").replace(/^Dr\.\s+/i, '').trim().toLowerCase();
      const date = (appt.appointmentDate || "").trim();
      const time = normalizeSlotTime(appt.appointmentTime);
      const key = `${docName}_${date}_${time}`;

      if (!slotGroups[key]) slotGroups[key] = [];
      slotGroups[key].push(appt);
    });

    const idToNo = {};

    Object.values(slotGroups).forEach(groupAppts => {
      groupAppts.sort((a, b) => {
        const keyA = getApptSortKey(a);
        const keyB = getApptSortKey(b);
        if (keyA.timeVal !== keyB.timeVal && keyA.timeVal > 0 && keyB.timeVal > 0) {
          return keyA.timeVal - keyB.timeVal;
        }
        return keyA.numId - keyB.numId;
      });

      groupAppts.forEach((appt, index) => {
        const apptId = appt.appointmentId || appt.id;
        idToNo[apptId] = index + 1;
      });
    });

    // Fallback for any non-cancelled ungrouped appointments
    allAppointments.forEach(appt => {
      const apptId = appt.appointmentId || appt.id;
      if (appt.status === "Cancelled") {
        idToNo[apptId] = "";
      } else if (!idToNo[apptId]) {
        idToNo[apptId] = appt.queueNumber || 1;
      }
    });

    return idToNo;
  }, [allAppointments]);

  // Helper to calculate exact time for an appointment based on its slot number spread across doctor shift
  const calculateExactTime = (appt, appNo) => {
    const defaultTime = appt.appointmentTime || "14:00";
    const queueNo = parseInt(appNo, 10) || 1;

    const parseTimeToMins = (tStr) => {
      if (!tStr) return 14 * 60;
      const clean = tStr.trim().toUpperCase();
      const isPM = clean.includes("PM");
      const isAM = clean.includes("AM");
      const parts = clean.replace(/[APM\s]/g, "").split(/[:.]/);
      let h = parseInt(parts[0] || 0, 10);
      const m = parseInt(parts[1] || 0, 10);
      if (isPM && h < 12) h += 12;
      if (isAM && h === 12) h = 0;
      return h * 60 + m;
    };

    let startMins = parseTimeToMins(defaultTime);
    let endMins = startMins + 6 * 60; // 6 hours default (e.g. 2 PM to 8 PM -> 14:00 to 20:00)
    let maxSlots = 10; // default 10 slots

    const cleanDoc = (appt.doctorName || appt.doctor?.name || "").replace(/^Dr\.\s+/i, '').trim().toLowerCase();

    if (doctorSchedules && doctorSchedules.length > 0) {
      const docSchedule = doctorSchedules.find(d => (d.name || "").replace(/^Dr\.\s+/i, '').trim().toLowerCase() === cleanDoc);
      if (docSchedule) {
        if (docSchedule.dutySlots && docSchedule.dutySlots.length > 0) {
          const matchedSlot = docSchedule.dutySlots.find(s => {
            const slotStart = s.from || s.startTime || (s.timeRange ? s.timeRange.split(/\s*(?:TO|-)\s*/i)[0] : "");
            return Math.abs(parseTimeToMins(slotStart) - startMins) <= 30;
          }) || docSchedule.dutySlots[0];

          if (matchedSlot) {
            const rangeStr = matchedSlot.timeRange || `${matchedSlot.from || matchedSlot.startTime || ""} - ${matchedSlot.to || matchedSlot.endTime || ""}`;
            const parts = rangeStr.split(/\s*(?:TO|-)\s*/i);
            if (parts.length >= 2) {
              startMins = parseTimeToMins(parts[0]);
              endMins = parseTimeToMins(parts[1]);
            }
            if (matchedSlot.maxSlots > 0) {
              maxSlots = matchedSlot.maxSlots;
            }
          }
        } else if (docSchedule.availableSlotsRange) {
          const parts = docSchedule.availableSlotsRange.split(/\s*(?:TO|-)\s*/i);
          if (parts.length >= 2) {
            startMins = parseTimeToMins(parts[0]);
            endMins = parseTimeToMins(parts[1]);
          }
        }
      }
    }

    if (endMins <= startMins) endMins = startMins + 6 * 60;
    const duration = endMins - startMins;
    const interval = maxSlots > 1 ? duration / maxSlots : 30;

    const exactMins = startMins + Math.round((queueNo - 1) * interval);
    const finalH = Math.floor(exactMins / 60) % 24;
    const finalM = exactMins % 60;

    return `${String(finalH).padStart(2, '0')}:${String(finalM).padStart(2, '0')}`;
  };

  const filteredAppointments = useMemo(() => {
    return allAppointments.filter(a => {
      const pName = (a.patientName || a.patient?.name || "").toLowerCase();
      const pId = (a.patientId || a.patient?.patientId || "").toLowerCase();
      const dName = (a.doctorName || a.doctor?.name || "").toLowerCase();
      const dDate = a.appointmentDate || "";
      const status = a.status || "Scheduled";
      
      // 1. Patient search
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || pName.includes(q) || pId.includes(q);

      // 2. Doctor filter
      let matchDoctor = true;
      if (doctorFilter && doctorFilter !== "All") {
        const cleanFilter = doctorFilter.replace(/^Dr\.\s*/i, "").toLowerCase();
        matchDoctor = dName.includes(cleanFilter);
      }

      // 3. Date filter
      const matchDate = !dateFilter || dDate === dateFilter;

      // 4. Status filter
      const matchStatus = !statusFilter || statusFilter === "All" || status.toLowerCase() === statusFilter.toLowerCase();

      return matchSearch && matchDoctor && matchDate && matchStatus;
    }).sort((a, b) => {
      // 1. Sort by Appointment Date (descending: latest dates first)
      const dateA = a.appointmentDate || "";
      const dateB = b.appointmentDate || "";
      if (dateA !== dateB) {
        return dateB.localeCompare(dateA);
      }

      // 2. Sort by Appointment Time (ascending)
      const parseTimeToMinutes = (t) => {
        if (!t) return 0;
        const clean = t.trim().toUpperCase();
        const isPM = clean.includes("PM");
        const isAM = clean.includes("AM");
        const parts = clean.replace(/[APM\s]/g, "").split(/[:.]/);
        let h = parseInt(parts[0] || 0, 10);
        const m = parseInt(parts[1] || 0, 10);
        if (isPM && h < 12) h += 12;
        if (isAM && h === 12) h = 0;
        return h * 60 + m;
      };
      const timeDiff = parseTimeToMinutes(a.appointmentTime) - parseTimeToMinutes(b.appointmentTime);
      if (timeDiff !== 0) return timeDiff;

      // 3. Sort by Appointment Queue No
      const noA = appointmentsWithNo[a.appointmentId || a.id] || a.queueNumber || 999;
      const noB = appointmentsWithNo[b.appointmentId || b.id] || b.queueNumber || 999;
      if (noA !== noB) return noA - noB;

      // 4. Stable Tie-Breaker by numeric ID / appointmentId
      const getNum = (item) => {
        const str = item?.appointmentId || item?.id || "";
        const m = String(str).match(/\d+/);
        return m ? parseInt(m[0], 10) : 0;
      };
      return getNum(a) - getNum(b);
    });
  }, [allAppointments, searchQuery, doctorFilter, dateFilter, statusFilter, appointmentsWithNo]);

  const totalPages = Math.ceil(filteredAppointments.length / itemsPerPage);
  const pagedAppointments = filteredAppointments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Timeline: group today's appointments by doctor room
  const timelineRooms = useMemo(() => {
    const rooms = {};
    todayAppointments.filter(a => a.status !== "Cancelled").forEach(a => {
      let room = null;
      if (onDutyDoctors.length > 0) {
        const docName = a.doctorName || a.doctor?.name || "";
        const cleanA = docName.replace(/^Dr\.\s+/i, '').toLowerCase();
        const foundDoc = onDutyDoctors.find(d => {
          const cleanB = d.name.replace(/^Dr\.\s+/i, '').toLowerCase();
          return cleanA === cleanB;
        });
        if (foundDoc && foundDoc.roomNumber && foundDoc.roomNumber !== "—") {
          room = foundDoc.roomNumber;
        }
      }
      if (!room) room = a.doctor?.wardNumber;
      if (!room) room = "Other";
      
      if (!rooms[room]) rooms[room] = [];
      rooms[room].push(a);
    });
    return rooms;
  }, [todayAppointments, onDutyDoctors]);

  const roomDoctorMap = useMemo(() => {
    const map = {};
    Object.keys(timelineRooms).forEach(room => {
      // 1. Check if any onDutyDoctor matches this room
      const foundOnDuty = onDutyDoctors.find(d => {
        const r = (d.roomNumber || "").trim().toLowerCase();
        const rKey = room.trim().toLowerCase();
        return r === rKey || r.replace(/^room\s*/i, '') === rKey.replace(/^room\s*/i, '');
      });
      if (foundOnDuty && foundOnDuty.name) {
        const dName = foundOnDuty.name.trim();
        map[room] = dName.startsWith("Dr.") ? dName : `Dr. ${dName}`;
        return;
      }

      // 2. Check appointments assigned to this room
      const appts = timelineRooms[room] || [];
      for (const a of appts) {
        const doc = a.doctorName || a.doctor?.name;
        if (doc && doc !== "—" && doc !== "Other") {
          const dName = doc.trim();
          map[room] = dName.startsWith("Dr.") ? dName : `Dr. ${dName}`;
          return;
        }
      }

      map[room] = "";
    });
    return map;
  }, [timelineRooms, onDutyDoctors]);

  const timelineHours = [
    "06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00",
    "20:00", "21:00", "22:00"
  ];
  const roomKeys = Object.keys(timelineRooms).slice(0, 6);

  const filteredOpdAppointments = useMemo(() => {
    if (!opdSearchQuery.trim()) return opdAppointmentsList;
    const q = opdSearchQuery.toLowerCase().trim();
    return opdAppointmentsList.filter(item => {
      const pId = (item.patientId || item.patient_id || item.patient?.patientId || "").toLowerCase();
      const pName = (item.patientName || item.patient_name || item.patient?.name || "").toLowerCase();
      const dName = (item.doctorName || item.doctor_name || "").toLowerCase();
      const date = (item.date || item.appointmentDate || "").toLowerCase();
      return pId.includes(q) || pName.includes(q) || dName.includes(q) || date.includes(q);
    });
  }, [opdAppointmentsList, opdSearchQuery]);

  const totalOpdPages = Math.ceil(filteredOpdAppointments.length / opdRowsPerPage) || 1;
  const paginatedOpdAppointments = useMemo(() => {
    const start = (opdCurrentPage - 1) * opdRowsPerPage;
    return filteredOpdAppointments.slice(start, start + opdRowsPerPage);
  }, [filteredOpdAppointments, opdCurrentPage, opdRowsPerPage]);

  const mainFilteredOpdAppointments = useMemo(() => {
    let list = opdAppointmentsList || [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(item => {
        const pId = (item.patientId || item.patient_id || item.patient?.patientId || "").toLowerCase();
        const pName = (item.patientName || item.patient_name || item.patient?.name || "").toLowerCase();
        const dName = (item.doctorName || item.doctor_name || "").toLowerCase();
        const appNo = String(item.appointmentNo || "").toLowerCase();
        return pId.includes(q) || pName.includes(q) || dName.includes(q) || appNo.includes(q);
      });
    }
    if (dateFilter) {
      list = list.filter(item => {
        const d = item.date || item.appointmentDate || (item.createdAt ? String(item.createdAt).slice(0, 10) : "");
        return d === dateFilter;
      });
    }
    return list;
  }, [opdAppointmentsList, searchQuery, dateFilter]);

  const mainTotalOpdPages = Math.ceil(mainFilteredOpdAppointments.length / itemsPerPage) || 1;
  const mainPagedOpdAppointments = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return mainFilteredOpdAppointments.slice(start, start + itemsPerPage);
  }, [mainFilteredOpdAppointments, currentPage, itemsPerPage]);

  const formatOpdTime = (item) => {
    if (item.time) return formatTime(item.time);
    if (item.appointmentTime) return formatTime(item.appointmentTime);
    if (item.createdAt) {
      try {
        const d = new Date(item.createdAt);
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
      } catch {
        return "--:--";
      }
    }
    return "--:--";
  };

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
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Poppins',sans-serif]">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Poppins',sans-serif]">Appointment Management</h1>
          <p className="text-[#6B7280] text-[14px] font-normal">Manage patient sessions, doctor availability, and facility scheduling.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/receptionist/appointments/new")}
            className="flex items-center justify-center gap-2 w-[190px] h-[42px] px-4 rounded-[8px] bg-[#061E8A] text-white hover:bg-[#04155f] transition shadow-[0_1px_2px_rgba(0,0,0,0.05)] font-['Poppins',sans-serif]"
          >
            <Plus size={16} className="text-white shrink-0" />
            <span className="text-[14px] font-bold leading-none text-center shrink-0">
              New Appointment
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
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Main Content: Timeline + Table */}
        <div className="col-span-12 space-y-6">

          {/* Views switch */}
          {viewMode === "Daily" && (
            <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9]">
                <h2 className="text-[20px] font-semibold text-[#061E8A] leading-[28px] font-['Poppins',sans-serif]">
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

              <div className="overflow-x-auto max-h-[700px] overflow-y-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                      <th className="w-20 px-4 py-3 text-[12px] font-semibold text-[#64748B] bg-[#F8FAFC]">Time</th>
                      {(roomKeys.length > 0 ? roomKeys : ["Room"]).map(room => (
                        <th key={room} className={`px-4 py-3.5 bg-[#F8FAFC] ${roomKeys.length === 0 ? 'text-center' : ''}`}>
                          <div className="flex flex-col">
                            {roomDoctorMap[room] && (
                              <span className="text-[13px] font-bold text-[#061E8A] leading-tight font-['Poppins',sans-serif]">
                                {roomDoctorMap[room]}
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-[#64748B] mt-0.5">
                              {room}
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {timelineHours.map(hour => (
                      <tr key={hour} className="border-b border-[#F1F5F9] hover:bg-[#FAFBFC] transition">
                        <td className="px-4 py-3 text-[12px] font-medium text-[#94A3B8]">{hour}</td>
                        {(roomKeys.length > 0 ? roomKeys : ["Room"]).map(room => {
                          const hourAppts = timelineRooms[room]?.filter(a => {
                            const appNo = appointmentsWithNo[a.appointmentId || a.id] || 1;
                            const exactTime = calculateExactTime(a, appNo);
                            const [h] = exactTime.split(":").map(Number);
                            const [slotH] = hour.split(":").map(Number);
                            return h === slotH;
                          }) || [];
                          const sortedHourAppts = [...hourAppts].sort((a, b) => {
                            const noA = appointmentsWithNo[a.appointmentId || a.id] || 999;
                            const noB = appointmentsWithNo[b.appointmentId || b.id] || 999;
                            return noA - noB;
                          });

                          return (
                            <td key={room} className="px-4 py-3 align-top">
                              <div className="flex flex-col gap-2">
                                {sortedHourAppts.map(appt => {
                                  const s = getStatusStyle(appt.status);
                                  const appNo = appointmentsWithNo[appt.appointmentId || appt.id] || "—";
                                  return (
                                    <div key={appt.appointmentId || appt.id} className={`rounded-lg px-2 py-1.5 border ${s.bg} ${s.border} cursor-pointer`}>
                                      <p className={`text-[10px] font-bold uppercase tracking-wide mb-0.5 ${s.text}`}>#{appNo} - {calculateExactTime(appt, appNo)} - {s.label}</p>
                                      <p className="text-[11px] font-bold text-[#0F172A] leading-tight truncate max-w-[90px]">
                                        {appt.patientName || appt.patient?.name || "Patient"}
                                      </p>
                                    </div>
                                  );
                                })}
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
          )}

          {viewMode === "Weekly" && (
            <WeeklyCalendarView 
              weekDateStr={selectedDate} 
              appointments={allAppointments.filter(a => a.status !== "Cancelled")} 
              appointmentsWithNo={appointmentsWithNo} 
              onDateSelect={(date) => { setSelectedDate(date); setViewMode("Daily"); }} 
              calculateExactTime={calculateExactTime}
            />
          )}

          {viewMode === "Monthly" && (
            <MonthlyCalendarView 
              monthDateStr={selectedDate} 
              appointments={allAppointments.filter(a => a.status !== "Cancelled")} 
              onDateSelect={(date) => { setSelectedDate(date); setViewMode("Daily"); }} 
            />
          )}

          {/* All Appointments Table */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[#F1F5F9] relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              {/* Left: Title & Count */}
              <div className="flex items-center gap-3">
                <h2 className="text-[20px] font-semibold text-[#061E8A] leading-[28px] font-['Poppins',sans-serif]">
                  {appointmentTypeTab === "Consultation" ? "Consultation Appointments" : "OPD Appointments"}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-[#061E8A]/10 text-[#061E8A]">
                  {appointmentTypeTab === "Consultation" ? filteredAppointments.length : mainFilteredOpdAppointments.length}
                </span>
              </div>

              {/* Middle: Consultation / OPD Tabs (Fixed in Center) */}
              <div className="md:absolute md:left-1/2 md:-translate-x-1/2 flex bg-white rounded-[8px] p-1 border border-[#C5C5D4] w-max shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    setAppointmentTypeTab("Consultation");
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-1.5 text-[13px] font-bold rounded-[6px] transition-all cursor-pointer ${
                    appointmentTypeTab === "Consultation"
                      ? "bg-[#061E8A] text-white shadow-sm"
                      : "text-[#64748B] hover:text-[#061E8A]"
                  }`}
                >
                  Consultation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAppointmentTypeTab("OPD");
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-1.5 text-[13px] font-bold rounded-[6px] transition-all cursor-pointer ${
                    appointmentTypeTab === "OPD"
                      ? "bg-[#061E8A] text-white shadow-sm"
                      : "text-[#64748B] hover:text-[#061E8A]"
                  }`}
                >
                  OPD
                </button>
              </div>

              {/* Right: Search & Filters */}
              <div className="flex items-center gap-3 w-full sm:w-auto">
                {/* Search Bar */}
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                  <input
                    type="text"
                    placeholder="Search by Patient Name..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-9 pr-8 h-[36px] w-full sm:w-[240px] text-[12px] font-medium border border-[#C5C5D4] rounded-[8px] outline-none focus:border-[#061E8A] transition bg-white text-[#0B1C30]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Filter Dropdown */}
                <div className="relative" ref={filterDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsFilterDropdownOpen(prev => !prev)}
                    className={`flex items-center justify-center border rounded-[8px] h-[36px] px-3 gap-2 transition cursor-pointer ${
                      (doctorFilter !== "All" || dateFilter || statusFilter !== "All")
                        ? "border-[#061E8A] bg-[#061E8A]/5 text-[#061E8A] font-semibold"
                        : "border-[#C5C5D4] bg-white text-[#0B1C30] hover:bg-gray-50 font-medium"
                    }`}
                    title="Filters"
                  >
                    <ListFilter size={15} className={(doctorFilter !== "All" || dateFilter || statusFilter !== "All") ? "text-[#061E8A]" : "text-[#0B1C30]"} />
                    <span className="text-[12px]">Filters</span>
                    {(doctorFilter !== "All" || dateFilter || statusFilter !== "All") && (
                      <span className="w-2 h-2 rounded-full bg-[#061E8A]"></span>
                    )}
                  </button>

                  {isFilterDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-[290px] bg-white border border-gray-200 rounded-[12px] shadow-xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-3.5">
                      <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                        <span className="text-[13px] font-bold text-[#0F172A]">Filter Appointments</span>
                        {(doctorFilter !== "All" || dateFilter || statusFilter !== "All") && (
                          <button
                            type="button"
                            onClick={() => {
                              setDoctorFilter("All");
                              setDateFilter("");
                              setStatusFilter("All");
                              setCurrentPage(1);
                            }}
                            className="text-[11px] font-semibold text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            Reset All
                          </button>
                        )}
                      </div>

                      {/* Doctor Filter (Only for Consultation) */}
                      {appointmentTypeTab === "Consultation" && (
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Doctor
                          </label>
                          <select
                            value={doctorFilter}
                            onChange={(e) => {
                              setDoctorFilter(e.target.value);
                              setCurrentPage(1);
                            }}
                            className="w-full h-[34px] px-2.5 border border-[#C5C5D4] rounded-[6px] text-[12px] font-medium bg-white text-[#0F172A] outline-none focus:border-[#061E8A]"
                          >
                            <option value="All">All Doctors</option>
                            {uniqueDoctors.map(doc => (
                              <option key={doc} value={doc}>{doc}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Date Filter */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-[11px] font-bold text-gray-500 uppercase">
                            Date
                          </label>
                          {dateFilter && (
                            <button
                              type="button"
                              onClick={() => {
                                setDateFilter("");
                                setCurrentPage(1);
                              }}
                              className="text-[10px] text-gray-400 hover:text-gray-600 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <input
                          type="date"
                          value={dateFilter}
                          onChange={(e) => {
                            setDateFilter(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="w-full h-[34px] px-2.5 border border-[#C5C5D4] rounded-[6px] text-[12px] font-medium bg-white text-[#0F172A] outline-none focus:border-[#061E8A]"
                        />
                      </div>

                      {/* Status Filter (Only for Consultation) */}
                      {appointmentTypeTab === "Consultation" && (
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                            Status
                          </label>
                          <select
                            value={statusFilter}
                            onChange={(e) => {
                              setStatusFilter(e.target.value);
                              setCurrentPage(1);
                            }}
                            className="w-full h-[34px] px-2.5 border border-[#C5C5D4] rounded-[6px] text-[12px] font-medium bg-white text-[#0F172A] outline-none focus:border-[#061E8A]"
                          >
                            <option value="All">All Statuses</option>
                            <option value="Scheduled">Scheduled</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Checked In">Checked In</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Table Area */}
            {appointmentTypeTab === "Consultation" ? (
              /* Consultation Appointments Table */
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-[12px] font-semibold h-[48px]">
                    <th className="px-6 py-3">Appt. No</th>
                    <th className="px-6 py-3">Appt. ID</th>
                    <th className="px-6 py-3">Patient Name</th>
                    <th className="px-6 py-3">Dr. In Charge</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Time</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-16 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#061E8A] border-t-transparent" />
                        <p className="mt-2 text-xs text-gray-400 font-medium">Loading appointments...</p>
                      </td>
                    </tr>
                  ) : pagedAppointments.length > 0 ? pagedAppointments.map((appt, index) => {
                    const s = getStatusStyle(appt.status);
                    const appNo = appointmentsWithNo[appt.appointmentId || appt.id] || "—";
                    const isCompleted = (appt.status || "").toLowerCase() === "completed";
                    const isCancelled = (appt.status || "").toLowerCase() === "cancelled";
                    const isCheckedIn = (appt.status || "").toLowerCase() === "checked in" || (appt.status || "").toLowerCase() === "checked-in";
                    const isConfirmed = (appt.status || "").toLowerCase() === "confirmed";
                    return (
                      <tr key={index} className="hover:bg-[#F8F9FD] transition">
                        {/* Appt. No */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-bold text-[#061E8A]">
                            {isCancelled || !appNo || appNo === "—" ? "—" : `#${appNo}`}
                          </p>
                        </td>
                        {/* Appt. ID */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-bold text-[#061E8A]">
                            {appt.appointmentId || appt.id || "—"}
                          </p>
                        </td>
                        {/* Patient Name */}
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-[13px] font-bold text-[#0F172A] leading-tight">{appt.patientName || appt.patient?.name || "—"}</p>
                            <p className="text-[12px] font-medium text-[#64748B] mt-0.5">ID: {appt.patientId || appt.patient?.patientId || "—"}</p>
                          </div>
                        </td>
                        {/* Doctor */}
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-[13px] font-bold text-[#0F172A] leading-tight">{appt.doctorName ? (appt.doctorName.startsWith("Dr.") ? appt.doctorName : `Dr. ${appt.doctorName}`) : "—"}</p>
                            <p className="text-[12px] font-medium text-[#64748B] mt-0.5">{appt.department || "Consultation"}</p>
                          </div>
                        </td>
                        {/* Date */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-semibold text-[#64748B]">{appt.appointmentDate || "—"}</p>
                        </td>
                        {/* Time */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-semibold text-[#061E8A]">{formatTime(appt.appointmentTime)}</p>
                        </td>
                        {/* Status */}
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center px-3 py-[4px] rounded-full text-[12px] font-bold ${s.pillBg} ${s.pillText}`}>
                            {isCheckedIn ? "Checked In" : isCompleted ? "Completed" : isConfirmed ? "Confirmed" : isCancelled ? "Cancelled" : (appt.status || "Scheduled")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right relative">
                          {!isCompleted && !isCancelled && (
                            <button
                              onClick={e => { e.stopPropagation(); setActionMenuOpen(actionMenuOpen === index ? null : index); }}
                              className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400 cursor-pointer"
                            >
                              <MoreVertical size={16} />
                            </button>
                          )}
                          {actionMenuOpen === index && !isCompleted && !isCancelled && (
                            <div className="absolute right-6 top-10 z-50 bg-white border border-gray-100 rounded-xl shadow-xl p-1 min-w-[160px]" onClick={e => e.stopPropagation()}>
                              {!isCheckedIn && (
                                <button
                                  onClick={() => navigate("/receptionist/patient-checkin", { state: { autoPatientId: appt.patientId || appt.patient?.patientId, source: "Appointment Management" } })}
                                  className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition cursor-pointer"
                                >
                                  Check-In
                                </button>
                              )}
                              {!isCheckedIn && !isConfirmed && (
                                <button
                                  onClick={(e) => {
                                     e.stopPropagation();
                                     handleStatusUpdate(appt.appointmentId || appt.id, "Confirmed");
                                     setActionMenuOpen(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition cursor-pointer"
                                >
                                  Mark as Confirmed
                                </button>
                              )}
                              {isConfirmed && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusUpdate(appt.appointmentId || appt.id, "Scheduled");
                                    setActionMenuOpen(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition cursor-pointer"
                                >
                                  Mark as Scheduled
                                </button>
                              )}
                              {isCheckedIn && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusUpdate(appt.appointmentId || appt.id, "Completed");
                                    setActionMenuOpen(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition cursor-pointer"
                                >
                                  Mark as Completed
                                </button>
                              )}
                              {!isCheckedIn && (
                                <button
                                  onClick={() => navigate(`/receptionist/appointments/reschedule-cancel/${appt.appointmentId || appt.id}`)}
                                  className="w-full text-left px-3 py-2 text-[12px] font-medium text-[#334155] hover:bg-[#F1F5F9] rounded-lg transition cursor-pointer"
                                >
                                  Reschedule / Cancel
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={8} className="px-6 py-14 text-center text-gray-400 text-sm italic">
                        No appointments match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              /* OPD Appointments Table */
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-[12px] font-semibold h-[48px]">
                    <th className="px-6 py-3">Appt. No</th>
                    <th className="px-6 py-3">Appt. ID</th>
                    <th className="px-6 py-3">Patient Name</th>
                    <th className="px-6 py-3">Patient ID</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#061E8A] border-t-transparent" />
                        <p className="mt-2 text-xs text-gray-400 font-medium">Loading OPD appointments...</p>
                      </td>
                    </tr>
                  ) : mainPagedOpdAppointments.length > 0 ? mainPagedOpdAppointments.map((item, index) => {
                    const rawNo = item.appointmentNo || `${index + 1}`;
                    const appNo = String(rawNo).startsWith("#") ? rawNo : `#${rawNo}`;
                    const apptId = item.appointmentId || (item.id ? `API${item.id}` : `API${index + 1}`);
                    const pName = item.patientName || item.patient?.name || "Patient";
                    const pId = item.patientId || item.patient?.patientId || `HMS-PAT-${item.id || index + 1}`;
                    const appDate = item.date || item.appointmentDate || (item.createdAt ? String(item.createdAt).slice(0, 10) : getTodayString());
                    const appTime = formatOpdTime(item);

                    return (
                      <tr key={item.id || item.appointmentId || index} className="hover:bg-[#F8F9FD] transition">
                        {/* Appt. No */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-bold text-[#061E8A]">{appNo}</p>
                        </td>
                        {/* Appt. ID */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-bold text-[#061E8A]">{apptId}</p>
                        </td>
                        {/* Patient Name */}
                        <td className="px-6 py-4">
                          <p className="text-[14px] font-bold text-[#0B1C30]">{pName}</p>
                        </td>
                        {/* Patient ID */}
                        <td className="px-6 py-4">
                          <p className="text-[12px] font-semibold text-[#64748B]">{pId}</p>
                        </td>
                        {/* Date */}
                        <td className="px-6 py-4 text-[13px] font-semibold text-[#454652] whitespace-nowrap">
                          {appDate}
                        </td>
                        {/* Time */}
                        <td className="px-6 py-4 text-[13px] font-bold text-[#061E8A] whitespace-nowrap">
                          {appTime}
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-14 text-center text-gray-400 text-sm italic">
                        No OPD appointments match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}

            {/* Pagination */}
            <Pagination
              currentPage={currentPage}
              totalPages={appointmentTypeTab === "Consultation" ? totalPages : mainTotalOpdPages}
              totalItems={appointmentTypeTab === "Consultation" ? filteredAppointments.length : mainFilteredOpdAppointments.length}
              rowsPerPage={itemsPerPage}
              onPageChange={(p) => setCurrentPage(p)}
              onRowsPerPageChange={(size) => { setItemsPerPage(size); setCurrentPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              itemLabel={appointmentTypeTab === "Consultation" ? "APPOINTMENTS" : "OPD APPOINTMENTS"}
            />
          </div>
        </div>
      </div>

      {/* ── OPD APPOINTMENTS LIST MODAL ── */}
      {opdListModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-5xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="text-[20px] font-bold text-slate-900">OPD Appointments</h3>
                  <p className="text-xs text-slate-500 font-medium">List of all OPD patient appointments</p>
                </div>
              </div>

              {/* Search Bar (Search by Patient Name, ID, or Date) */}
              <div className="relative min-w-[300px]">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={opdSearchQuery}
                  onChange={(e) => setOpdSearchQuery(e.target.value)}
                  placeholder="Search by Patient Name, ID, Date..."
                  className="w-full h-10 pl-9 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                />
                {opdSearchQuery && (
                  <button
                    onClick={() => setOpdSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* OPD Appointments Table (Newest First) */}
            <div className="overflow-y-auto flex-1 my-3 border border-slate-200 rounded-xl max-h-[520px]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider sticky top-0 z-10 font-['Poppins',sans-serif]">
                  <tr className="h-[44px] text-white">
                    <th className="py-2.5 px-4 font-bold text-white">Patient ID</th>
                    <th className="py-2.5 px-4 font-bold text-white">Patient Name</th>
                    <th className="py-2.5 px-4 font-bold text-white">Doctor Name</th>
                    <th className="py-2.5 px-4 font-bold text-white">Date</th>
                    <th className="py-2.5 px-4 font-bold text-white">Purpose of Visit</th>
                    <th className="py-2.5 px-4 font-bold text-white text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {paginatedOpdAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                        No matching OPD appointments found.
                      </td>
                    </tr>
                  ) : (
                    paginatedOpdAppointments.map((item, idx) => {
                      const pId = item.patientId || item.patient?.patientId || `HMS-PAT-${item.id || idx+1}`;
                      const pName = item.patientName || item.patient?.name || "Patient";
                      const dName = item.doctorName ? (item.doctorName.startsWith("Dr.") ? item.doctorName : `Dr. ${item.doctorName}`) : "—";
                      const appDate = item.appointmentDate || item.date || getTodayString();
                      
                      let purpose = item.purposeOfVisit || item.purpose || "";
                      if (!purpose && item.notes) {
                        const parts = item.notes.split("- ");
                        purpose = parts.length > 1 ? parts[1] : item.notes;
                      }

                      return (
                        <tr key={item.id || item.appointmentId || idx} className="hover:bg-blue-50/30 transition-colors h-[48px]">
                          <td className="py-2 px-4 font-bold text-[#061E8A]">{pId}</td>
                          <td className="py-2 px-4 font-semibold text-slate-900">{pName}</td>
                          <td className="py-2 px-4 font-medium text-slate-700">{dName}</td>
                          <td className="py-2 px-4 text-slate-600">{appDate}</td>
                          <td className="py-2 px-4 text-slate-600 max-w-[200px] truncate">{purpose}</td>
                          <td className="py-2 px-4 text-center">
                            <button
                              title="Create New OPD Appointment for this Patient"
                              onClick={() => handleOpenCreateForPatient({ patientId: pId, patientName: pName })}
                              className="w-8 h-8 rounded-lg bg-blue-50 text-[#061E8A] hover:bg-[#061E8A] hover:text-white transition-colors inline-flex items-center justify-center font-bold"
                            >
                              <Plus size={16} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* OPD Modal Pagination */}
            <Pagination
              currentPage={opdCurrentPage}
              totalPages={totalOpdPages}
              totalItems={filteredOpdAppointments.length}
              rowsPerPage={opdRowsPerPage}
              onPageChange={(p) => setOpdCurrentPage(p)}
              onRowsPerPageChange={(size) => { setOpdRowsPerPage(size); setOpdCurrentPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              itemLabel="OPD APPOINTMENTS"
              className="rounded-xl border border-slate-200 mb-2"
            />

            {/* Modal Footer */}
            <div className="flex items-center justify-end pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setOpdListModalOpen(false)}
                className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── OPD APPOINTMENT CREATION MODAL ── */}
      {opdCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">OPD Appointment Details</h3>
                  <p className="text-xs text-slate-500 font-medium">Create an OPD appointment for the patient</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpdCreateModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleOpenOpdRoomAssignmentInMgmt} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* 1. Patient Name */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Patient Name <span className="text-red-500">*</span>
                  </label>
                  {patientsList.length > 0 && !opdForm.patientId ? (
                    <select
                      value={opdForm.patientName}
                      onChange={(e) => {
                        const selectedP = patientsList.find(p => p.name === e.target.value);
                        setOpdForm(prev => ({
                          ...prev,
                          patientName: e.target.value,
                          patientId: selectedP?.patientId || prev.patientId
                        }));
                      }}
                      className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    >
                      <option value="">Select Patient</option>
                      {patientsList.map(p => (
                        <option key={p.id || p.patientId} value={p.name}>
                          {p.name} ({p.patientId || p.nic})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={opdForm.patientName}
                      onChange={(e) => setOpdForm(prev => ({ ...prev, patientName: e.target.value }))}
                      placeholder="Enter Patient Name"
                      className="w-full h-10 px-3.5 border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  )}
                </div>

                {/* 2. Appointment Number (Auto-generated Daily Sequence) */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Appointment Number
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdForm.appointmentNo || "1"}
                    className="w-full h-10 px-3.5 bg-blue-50/60 border border-blue-200 rounded-lg text-sm font-bold text-[#061E8A] cursor-not-allowed"
                  />
                </div>

                {/* 3. Purpose of Visit */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Purpose of Visit <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={opdForm.purpose}
                    onChange={(e) => setOpdForm(prev => ({ ...prev, purpose: e.target.value }))}
                    className="w-full h-10 px-3.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* 4. Total Amount (Read-Only) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Total Amount (LKR)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdForm.totalAmount}
                    className="w-full h-10 px-3.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 cursor-not-allowed"
                  />
                </div>

                {/* 5. Payment Method */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Payment Method
                  </label>
                  <select
                    value={opdForm.paymentMethod || "Cash"}
                    onChange={(e) => setOpdForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                {/* 6. Payment Status */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Payment Status
                  </label>
                  <select
                    value={opdForm.paymentStatus || "Pending"}
                    onChange={(e) => setOpdForm(prev => ({ ...prev, paymentStatus: e.target.value }))}
                    className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => handlePrintOpdInvoice(opdForm)}
                  disabled={opdForm.paymentStatus !== "Paid"}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#061E8A] bg-[#EFF6FF] text-[#061E8A] hover:bg-[#DBEAFE] font-bold text-sm transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <FileDown size={16} />
                  <span>Print Invoice</span>
                </button>
                <button
                  type="submit"
                  disabled={isSavingOpd || !opdForm.purpose || !opdForm.patientName || opdForm.paymentStatus !== "Paid"}
                  className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-sm font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSavingOpd ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── OPD ROOM ASSIGNMENT MODAL (MANAGEMENT) ── */}
      {opdRoomModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <DoorOpen size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">OPD Room Assignment</h3>
                  <p className="text-xs text-slate-500 font-medium">Select an OPD Service Room for this appointment</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpdRoomModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Room Selection Area */}
            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Available OPD Rooms ({opdRoomsList.length})
                </label>
                <span className="text-[11px] text-slate-500 font-medium">
                  Configured in Ward Management &bull; Service Rooms
                </span>
              </div>

              {isLoadingOpdRooms ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <Loader2 size={24} className="animate-spin text-[#061E8A]" />
                  <span className="text-xs text-slate-500 font-medium">Loading OPD Rooms...</span>
                </div>
              ) : opdRoomsList.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">No OPD Rooms found in system.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[280px] overflow-y-auto p-1 custom-scrollbar">
                  {opdRoomsList.map((room) => {
                    const isSelected = selectedOpdRoom === room.name;
                    const isAvailable = (room.status || "").toLowerCase() === "available";

                    return (
                      <div
                        key={room.id}
                        onClick={() => setSelectedOpdRoom(room.name)}
                        className={`relative p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-[105px] ${
                          isSelected
                            ? "border-[#061E8A] bg-blue-50/60 shadow-sm ring-2 ring-[#061E8A]/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`p-1.5 rounded-lg ${isSelected ? "bg-[#061E8A] text-white" : "bg-slate-100 text-slate-600"}`}>
                              <Bed size={15} />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 leading-none">{room.name}</h4>
                              <p className="text-[10px] text-slate-400 font-medium mt-1">{room.unit || "OPD Unit"}</p>
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 size={16} className="text-[#061E8A] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100/80">
                          <span className="text-[9px] font-bold text-slate-400 uppercase truncate max-w-[90px]">
                            {room.department || "OPD"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                              isAvailable
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {room.status || "AVAILABLE"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setOpdRoomModalOpen(false);
                  setOpdCreateModalOpen(true);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpdRoomModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveOpdAppointmentInMgmt}
                  disabled={isSavingOpd || !selectedOpdRoom}
                  className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingOpd ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Assigning Room...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Confirm & Assign OPD Room</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
