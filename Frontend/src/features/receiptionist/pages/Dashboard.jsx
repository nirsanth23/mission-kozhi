import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { 
  Pencil, Trash2, ChevronLeft, ChevronRight, Check, X, 
  Calendar, UserPlus, LogIn, Search, Printer, HelpCircle,
  MoreVertical, Filter, ListFilter, Download, AlertTriangle, ArrowRight, MoreHorizontal
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

export default function Dashboard() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({
    appointments: 0,
    patients: 0,
    waitingCheckins: 0,
    doctorsAvailable: 0,
    pendingBilling: 0,
    visitorInquiries: 0,
    consultationQueue: 0,
    billingQueue: 0,
    pharmacyQueue: 0
  });
  
  const [emergencies, setEmergencies] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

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
        fetchDashboardData();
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

  const fetchEmergencies = async () => {
    try {
      const res = await fetch("/api/receptionist/emergency/all", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const activeCases = data.filter(item => item.status === "WAITING" || item.status === "CONFIRMED");
          const mapped = activeCases.map(item => {
            const initials = item.patientName ? item.patientName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "EM";
            
            let triageStatus = "STANDARD";
            const cat = item.triageCategory ? item.triageCategory.toUpperCase() : "GREEN";
            if (cat === "RED") triageStatus = "IMMEDIATE";
            else if (cat === "ORANGE") triageStatus = "VERY URGENT";
            else if (cat === "YELLOW") triageStatus = "URGENT";
            else if (cat === "GREEN") triageStatus = "STANDARD";

            return {
              id: item.id,
              initials,
              patientName: item.patientName,
              primaryComplaint: `${item.primaryComplaint || "Triage - General"} - Triage: ${triageStatus}`,
              timeAgo: item.time ? `${item.time}` : "Just now"
            };
          });
          setEmergencies(mapped);
        } else {
          setEmergencies([]);
        }
      } else {
        setEmergencies([]);
      }
    } catch (err) {
      console.error("Failed to fetch emergencies:", err);
      setEmergencies([]);
    }
  };

  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({
    time: "",
    status: "",
    bookingVia: ""
  });
  const [allDoctors, setAllDoctors] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState({ doctor: '', department: '', status: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(new Date().getDate());
  const [calendarDate, setCalendarDate] = useState(new Date());

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const todayVal = now.getDate();

  const calendarYear = calendarDate.getFullYear();
  const calendarMonth = calendarDate.getMonth();

  // Get today's date in YYYY-MM-DD format based on local time
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper to compare backend date with todayStr
  const isDateToday = (backendDate) => {
    const todayStr = getTodayString();
    if (!backendDate) return false;
    if (Array.isArray(backendDate)) {
      const y = backendDate[0];
      const m = String(backendDate[1]).padStart(2, '0');
      const d = String(backendDate[2]).padStart(2, '0');
      return `${y}-${m}-${d}` === todayStr;
    }
    return backendDate.toString().startsWith(todayStr);
  };

  const [doctorAvailability, setDoctorAvailability] = useState({
    total: 0,
    consultation: 0,
    opd: 0,
    consultationDoctors: [],
    opdDoctors: []
  });

  const [billingPendingDetails, setBillingPendingDetails] = useState({
    total: 0,
    consultation: 0,
    labExtra: 0,
    inpatient: 0
  });

  // Helper to parse time strings like "11:00 AM", "06:00 PM", "11:00" to minutes from midnight
  const parseTimeToMinutes = (tStr) => {
    if (!tStr) return null;
    const clean = tStr.trim().toUpperCase().replace(".", ":");
    const match = clean.match(/(\d+)(?::(\d+))?\s*(AM|PM)?/);
    if (!match) return null;
    let hours = parseInt(match[1], 10);
    const minutes = match[2] ? parseInt(match[2], 10) : 0;
    const period = match[3];
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  // Helper to check if current time is within a slot [from, to]
  const isCurrentTimeInRange = (fromStr, toStr, date = new Date()) => {
    const fromMin = parseTimeToMinutes(fromStr);
    const toMin = parseTimeToMinutes(toStr);
    if (fromMin === null || toMin === null) return true;
    const currentMin = date.getHours() * 60 + date.getMinutes();
    if (fromMin <= toMin) {
      return currentMin >= fromMin && currentMin <= toMin;
    } else {
      // Crosses midnight (e.g. 10:00 PM to 06:00 AM)
      return currentMin >= fromMin || currentMin <= toMin;
    }
  };

  const fetchDashboardData = async () => {
    const todayStr = getTodayString();
    const currentNow = new Date();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const currentDayName = dayNames[currentNow.getDay()];
    
    try {
      // 1. Fetch Appointments
      const appRes = await fetch("/api/appointments/all", {
        headers: getAuthHeaders()
      });
      let todayApps = [];
      let tableFiltered = [];
      if (appRes.ok) {
        const data = await appRes.json();
        todayApps = data.filter(a => a.appointmentDate === todayStr);
        
        tableFiltered = todayApps
          .map(a => ({
            dbId: a.appointmentId || a.id,
            no: a.appointmentNo,
            id: a.patientId || a.patient?.patientId || "N/A",
            name: a.patientName || a.patient?.name || "N/A",
            doctor: a.doctorName || a.doctor?.name || "N/A",
            date: a.appointmentDate,
            time: a.appointmentTime,
            bookingVia: a.bookingType,
            arrived: a.arrived,
            status: a.status,
            patientNic: a.patient?.nic,
            doctorId: a.doctor?.id,
            purpose: a.purpose || "Consultation",
            department: a.department || a.doctor?.specialization || "General"
          }));
      }

      tableFiltered.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
      setRows(tableFiltered);

      // 2. Fetch Patients
      const patientRes = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      let todayPatientsCount = 0;
      if (patientRes.ok) {
        const patients = await patientRes.json();
        todayPatientsCount = patients.filter(p => isDateToday(p.createdAt)).length;
      }

      // 3. Fetch Doctors and calculate Live On-Duty (Consultation + OPD)
      const docsRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
      if (docsRes.ok) {
        const docs = await docsRes.json();
        setAllDoctors(docs || []);
      }

      let activeConsultationDocs = [];
      let activeOpdDocs = [];

      try {
        const [consRes, opdRes] = await Promise.all([
          fetch("/api/admin/doctor-duty-fee/all-configs", { headers: getAuthHeaders() }),
          fetch("/api/admin/doctor-duty/opd", { headers: getAuthHeaders() })
        ]);

        if (consRes.ok) {
          const consConfigs = await consRes.json();
          (Array.isArray(consConfigs) ? consConfigs : []).forEach(cfg => {
            const docName = cfg.doctorName || cfg.doctor?.name;
            if (!docName) return;
            const sched = Array.isArray(cfg.schedule) ? cfg.schedule : [];
            const todayEntry = sched.find(s => 
              s && s.day && s.day.toLowerCase() === currentDayName.toLowerCase()
            );

            if (todayEntry && !todayEntry.isOff && !todayEntry.offDuty) {
              let isDutyNow = false;
              if (todayEntry.timeRange && todayEntry.timeRange.includes(" TO ")) {
                const [fPart, tPart] = todayEntry.timeRange.split(" TO ");
                isDutyNow = isCurrentTimeInRange(fPart, tPart, currentNow);
              } else if (Array.isArray(todayEntry.slots) && todayEntry.slots.length > 0) {
                isDutyNow = todayEntry.slots.some(slot => 
                  slot.active !== false && isCurrentTimeInRange(slot.from, slot.to, currentNow)
                );
              } else {
                isDutyNow = true;
              }

              if (isDutyNow) {
                activeConsultationDocs.push({
                  name: docName.startsWith("Dr.") ? docName : `Dr. ${docName}`,
                  specialization: cfg.specialization || "Consultant"
                });
              }
            }
          });
        }

        let opdRows = [];
        if (opdRes.ok) {
          opdRows = await opdRes.json();
        }

        // Also check localStorage assignments as supplement
        try {
          const stored = localStorage.getItem("hms_ward_doctor_assignments");
          if (stored) {
            const parsed = JSON.parse(stored);
            Object.entries(parsed || {}).forEach(([uKey, sObj]) => {
              if (uKey.toLowerCase().includes("opd") || uKey.toLowerCase().includes("room")) {
                Object.entries(sObj || {}).forEach(([sName, dObj]) => {
                  Object.entries(dObj || {}).forEach(([dateKey, docList]) => {
                    (Array.isArray(docList) ? docList : []).forEach(dItem => {
                      const dName = typeof dItem === "string" ? dItem : (dItem.doctorName || dItem.doctorId);
                      if (dName) {
                        opdRows.push({
                          unitName: uKey,
                          shiftName: sName,
                          dutyDate: dateKey,
                          day: currentDayName,
                          doctorName: dName,
                          startTime: sName.toLowerCase().includes("night") ? "12:00 PM" : "12:00 AM",
                          endTime: sName.toLowerCase().includes("night") ? "12:00 AM" : "12:00 PM"
                        });
                      }
                    });
                  });
                });
              }
            });
          }
        } catch (lsErr) {}

        const seenOpd = new Set();
        (Array.isArray(opdRows) ? opdRows : []).forEach(row => {
          const rawName = row.doctorName || row.name;
          if (!rawName) return;
          // Normalize doctor name (e.g. "Jathuja (HMS-DOC-001)" -> "Jathuja")
          const cleanDocName = rawName.split("(")[0].trim();
          if (seenOpd.has(cleanDocName)) return;

          const shortDay = currentDayName.slice(0, 3).toUpperCase();
          const dayVal = String(currentNow.getDate());
          const matchesDay = row.day && (
            row.day.toLowerCase() === currentDayName.toLowerCase() ||
            row.day.toUpperCase().includes(shortDay)
          );
          const matchesDate = row.dutyDate && (
            row.dutyDate === todayStr ||
            row.dutyDate === dayVal ||
            row.dutyDate.endsWith(`-${dayVal.padStart(2, '0')}`) ||
            row.dutyDate.includes(dayVal)
          );

          if (matchesDay || matchesDate || (!row.day && !row.dutyDate)) {
            let isDutyNow = false;
            const hour = currentNow.getHours();
            if (row.startTime && row.endTime) {
              isDutyNow = isCurrentTimeInRange(row.startTime, row.endTime, currentNow);
            } else if (row.shiftName) {
              if (row.shiftName.toLowerCase().includes("night")) {
                isDutyNow = hour >= 12; // 12:00 PM to 12:00 AM
              } else {
                isDutyNow = hour < 12; // 12:00 AM to 12:00 PM
              }
            } else {
              isDutyNow = true;
            }

            if (isDutyNow) {
              seenOpd.add(cleanDocName);
              activeOpdDocs.push({
                name: cleanDocName.startsWith("Dr.") ? cleanDocName : `Dr. ${cleanDocName}`,
                specialization: row.specialization || "OPD Doctor"
              });
            }
          }
        });
      } catch (docDutyErr) {
        console.error("Error fetching doctor duty schedules:", docDutyErr);
      }

      const totalDoctorsAvailable = activeConsultationDocs.length + activeOpdDocs.length;
      setDoctorAvailability({
        total: totalDoctorsAvailable,
        consultation: activeConsultationDocs.length,
        opd: activeOpdDocs.length,
        consultationDoctors: activeConsultationDocs,
        opdDoctors: activeOpdDocs
      });

      // 4. Fetch Whole Billing Page Pending Billings (Consultation + Lab/Extra + Inpatient)
      let consPending = 0;
      let labPending = 0;
      let inpatPending = 0;

      try {
        const [consBillRes, labBillRes, inpatBillRes] = await Promise.all([
          fetch("/api/receptionist/consultation-billing", { headers: getAuthHeaders() }),
          fetch("/api/receptionist/lab-billing", { headers: getAuthHeaders() }),
          fetch("/api/receptionist/inpatient-billing", { headers: getAuthHeaders() })
        ]);

        if (consBillRes.ok) {
          const consData = await consBillRes.json();
          consPending = (Array.isArray(consData) ? consData : []).filter(item => 
            (item.status || "").toLowerCase() === "pending"
          ).length;
        }

        if (labBillRes.ok) {
          const labData = await labBillRes.json();
          labPending = (Array.isArray(labData) ? labData : []).filter(item => 
            (item.status || "").toLowerCase() === "pending"
          ).length;
        }

        if (inpatBillRes.ok) {
          const inpatData = await inpatBillRes.json();
          inpatPending = (Array.isArray(inpatData) ? inpatData : []).filter(item => 
            (item.status || "").toLowerCase() === "pending"
          ).length;
        }
      } catch (billingErr) {
        console.error("Error fetching billing transactions:", billingErr);
      }

      const totalPendingBillings = consPending + labPending + inpatPending;
      setBillingPendingDetails({
        total: totalPendingBillings,
        consultation: consPending,
        labExtra: labPending,
        inpatient: inpatPending
      });

      // 5. Fetch Pharmacy Queue
      const pharmacyRes = await fetch("/api/pharmacist/prescriptions/pending", { headers: getAuthHeaders() });
      let pharmacyQueueCount = 0;
      if (pharmacyRes.ok) {
        const prescriptions = await pharmacyRes.json();
        pharmacyQueueCount = prescriptions.length;
      }

      // 6. Fetch Visitor Inquiries count
      const visitorRes = await fetch("/api/visitor-inquiries/count", { headers: getAuthHeaders() });
      let visitorCount = 0;
      if (visitorRes.ok) {
        visitorCount = await visitorRes.json();
      }

      setCounts({
        appointments: todayApps.length,
        patients: todayPatientsCount,
        waitingCheckins: todayApps.filter(a => a.status === "Waiting").length,
        doctorsAvailable: totalDoctorsAvailable,
        pendingBilling: totalPendingBillings,
        visitorInquiries: visitorCount,
        consultationQueue: todayApps.filter(a => a.status === "Checked In").length,
        billingQueue: totalPendingBillings,
        pharmacyQueue: pharmacyQueueCount
      });

    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchEmergencies();
    const interval = setInterval(() => {
      fetchDashboardData();
      fetchEmergencies();
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const onEdit = (row) => {
    setEditingRow(row);
    setEditForm({
      time: row.time ? row.time.replace(".", ":") : "",
      status: row.status || "Scheduled",
      bookingVia: row.bookingVia || "Walk-in"
    });
  };

  const saveEdit = async () => {
    try {
      const res = await fetch(`/api/appointments/${editingRow.dbId}`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingRow.dbId,
          appointmentNo: editingRow.no,
          appointmentDate: editingRow.date,
          appointmentTime: editForm.time.replace(":", "."),
          status: editForm.status,
          bookingType: editForm.bookingVia,
          doctor: { id: editingRow.doctorId }, 
          patient: { nic: editingRow.patientNic }
        })
      });

      if (res.ok) {
        Swal.fire({ title: "Updated!", icon: "success", timer: 1500, showConfirmButton: false });
        setEditingRow(null);
        fetchDashboardData();
      }
    } catch (err) { console.error(err); }
  };

  const onDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Appointment?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#C40E0E"
    });

    if (result.isConfirmed) {
      const res = await fetch(`/api/appointments/${row.dbId}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        Swal.fire({ title: "Deleted!", icon: "success", timer: 1500, showConfirmButton: false });
        fetchDashboardData();
      }
    }
  };

  const onToggleArrived = async (row) => {
    const newStatus = !row.arrived;
    try {
      const res = await fetch(`/api/appointments/${row.dbId}/arrived`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(newStatus),
      });
      if (res.ok) fetchDashboardData();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-sans">
      {/* Header Section */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Receptionist Dashboard</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Manage front-desk operations and ensure a seamless patient experience.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* 1. Total Patients Today */}
        <div className="bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px]">
          <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">TOTAL PATIENTS TODAY</span>
          <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">{counts.patients}</span>
        </div>

        {/* 2. Appointments Today */}
        <div className="bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px]">
          <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">APPOINTMENTS TODAY</span>
          <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">{counts.appointments}</span>
        </div>

        {/* 3. Doctors Available (Live On-Duty with Hover Breakdown) */}
        <div className="relative group bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px] transition-all hover:bg-[#c7d3fa]/50">
          <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">
            DOCTORS AVAILABLE
          </span>
          <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">
            {doctorAvailability.total}
          </span>

          {/* Hover Popup Breakdown */}
          <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 p-3.5 z-40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 transform translate-y-1 group-hover:translate-y-0">
            <div className="text-[11px] font-bold text-slate-800 pb-2 mb-2 border-b border-slate-100">
              <span>On-Duty Doctors</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded-lg">
                <span className="font-semibold text-slate-700">Consultation:</span>
                <span className="font-bold text-[#061E8A] bg-blue-50 px-2 py-0.5 rounded-md">
                  {doctorAvailability.consultation} {doctorAvailability.consultation === 1 ? "doctor" : "doctors"}
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded-lg">
                <span className="font-semibold text-slate-700">OPD:</span>
                <span className="font-bold text-[#061E8A] bg-blue-50 px-2 py-0.5 rounded-md">
                  {doctorAvailability.opd} {doctorAvailability.opd === 1 ? "doctor" : "doctors"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Pending Billings (Whole Billing Page with Hover Breakdown) */}
        <div className="relative group bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px] transition-all hover:bg-[#c7d3fa]/50">
          <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">
            PENDING BILLINGS
          </span>
          <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">
            {billingPendingDetails.total}
          </span>

          {/* Hover Popup Breakdown */}
          <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3.5 z-40 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200 transform translate-y-1 group-hover:translate-y-0">
            <div className="text-[11px] font-bold text-slate-800 pb-2 mb-2 border-b border-slate-100">
              <span>Pending Billings Breakdown</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded-lg">
                <span className="font-semibold text-slate-700">Consultation:</span>
                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                  {billingPendingDetails.consultation} {billingPendingDetails.consultation === 1 ? "pending" : "pendings"}
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded-lg">
                <span className="font-semibold text-slate-700">Lab & Extra Services:</span>
                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                  {billingPendingDetails.labExtra} {billingPendingDetails.labExtra === 1 ? "pending" : "pendings"}
                </span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 px-2.5 py-1.5 rounded-lg">
                <span className="font-semibold text-slate-700">Inpatient:</span>
                <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                  {billingPendingDetails.inpatient} {billingPendingDetails.inpatient === 1 ? "pending" : "pendings"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Visitor Inquiries */}
        <div className="bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px]">
          <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">VISITOR INQUIRIES</span>
          <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">{counts.visitorInquiries}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Main Content - Left Column */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-6">

          {/* Today's Appointments Section */}
          <div className="bg-white rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#C5C5D4] overflow-hidden">
            {/* Header with title and buttons */}
            <div className="px-6 py-4 flex justify-between items-center bg-white">
              <h2 className="text-[18px] font-bold text-[#0B1C30] font-['Inter',sans-serif]">Today's Appointments</h2>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowFilter(!showFilter)}
                  className={`h-[38px] px-4 rounded-[8px] border bg-white text-[13px] font-semibold text-[#0B1C30] leading-[20px] font-['Inter',sans-serif] hover:bg-[#F0F4FF] transition cursor-pointer flex items-center gap-2 ${showFilter ? 'border-[#061E8A] bg-[#F0F4FF]' : 'border-[#C5C5D4]'}`}
                >
                  <ListFilter size={14} className="text-[#454652]" />
                  Filter
                </button>
                <button 
                  onClick={() => navigate("/receptionist/appointments/new")}
                  className="h-[38px] px-4 rounded-[8px] bg-[#061E8A] text-[13px] font-bold text-white leading-[20px] font-['Inter',sans-serif] hover:bg-[#041566] transition cursor-pointer border-none flex items-center gap-2"
                >
                  <span className="text-[16px] font-light">+</span>
                  New Appointment
                </button>
              </div>
            </div>

            {/* Filter Panel */}
            {showFilter && (
              <div className="px-6 py-4 bg-[#F8FAFC] border-t border-b border-[#E5E7EB] flex items-end gap-4 flex-wrap">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-[#454652] uppercase tracking-wider font-['Inter',sans-serif]">Doctor</label>
                  <select
                    value={filters.doctor}
                    onChange={(e) => setFilters({ ...filters, doctor: e.target.value })}
                    className="h-[36px] px-3 rounded-[8px] border border-[#C5C5D4] bg-white text-[13px] font-medium text-[#0B1C30] font-['Inter',sans-serif] outline-none focus:border-[#061E8A] transition min-w-[160px] cursor-pointer"
                  >
                    <option value="">All Doctors</option>
                    {[...new Set(rows.map(r => r.doctor))].map(doc => (
                      <option key={doc} value={doc}>{doc}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-[#454652] uppercase tracking-wider font-['Inter',sans-serif]">Department</label>
                  <select
                    value={filters.department}
                    onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                    className="h-[36px] px-3 rounded-[8px] border border-[#C5C5D4] bg-white text-[13px] font-medium text-[#0B1C30] font-['Inter',sans-serif] outline-none focus:border-[#061E8A] transition min-w-[160px] cursor-pointer"
                  >
                    <option value="">All Departments</option>
                    {[...new Set(rows.map(r => r.department))].map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-bold text-[#454652] uppercase tracking-wider font-['Inter',sans-serif]">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="h-[36px] px-3 rounded-[8px] border border-[#C5C5D4] bg-white text-[13px] font-medium text-[#0B1C30] font-['Inter',sans-serif] outline-none focus:border-[#061E8A] transition min-w-[140px] cursor-pointer"
                  >
                    <option value="">All Statuses</option>
                    {[...new Set(rows.map(r => r.status))].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => setFilters({ doctor: '', department: '', status: '' })}
                  className="h-[36px] px-4 rounded-[8px] bg-transparent border border-[#BA1A1A] text-[#BA1A1A] text-[12px] font-bold font-['Inter',sans-serif] hover:bg-[#FFF1F2] transition cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Table */}
            {(() => {
              const filteredRows = rows.filter(r => {
                if (filters.doctor && r.doctor !== filters.doctor) return false;
                if (filters.department && r.department !== filters.department) return false;
                if (filters.status && r.status !== filters.status) return false;
                return true;
              });
              const itemsPerPage = 5;
              const totalPages = Math.ceil(filteredRows.length / itemsPerPage) || 1;
              const displayRows = filteredRows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
              return (
                <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF4FF]">
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Patient Name</th>
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Doctor</th>
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Department</th>
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Time</th>
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Status</th>
                    <th className="px-6 py-4 text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {displayRows.length > 0 ? displayRows.map((row, idx) => {
                    return (
                      <tr key={idx} className="hover:bg-[#F8F9FD] transition">
                        <td className="px-6 py-4">
                          <span className="text-[14px] font-normal text-[#0B1C30] font-['Inter',sans-serif]">{row.name}</span>
                        </td>
                        <td className="px-6 py-4 text-[14px] font-normal text-[#0B1C30] font-['Inter',sans-serif]">Dr. {row.doctor}</td>
                        <td className="px-6 py-4 text-[14px] font-normal text-[#0B1C30] font-['Inter',sans-serif]">{row.department}</td>
                        <td className="px-6 py-4 text-[12px] font-bold text-[#0B1C30] font-['Inter',sans-serif] whitespace-nowrap">{row.time}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-3 py-[3.5px] rounded-full text-[12px] font-bold font-['Inter',sans-serif]
                            ${row.status === 'Checked In'
                              ? 'bg-[#3B82F6]/10 text-[#1E40AF]' 
                              : row.status === 'Confirmed'
                              ? 'bg-[#22C55E]/10 text-[#166534]'
                              : row.status === 'Scheduled'
                              ? 'bg-[#F97316]/10 text-[#C2410C]'
                              : row.status === 'Cancelled'
                              ? 'bg-[#EF4444]/10 text-[#991B1B]'
                              : 'bg-[#FFF0E6] text-[#FF7A00]'}`}
                          >
                            {row.status === 'Checked In' ? 'Checked In' : row.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 relative" onClick={(e) => e.stopPropagation()}>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveDropdown(activeDropdown === row.dbId ? null : row.dbId);
                            }}
                            className="text-[#6B7280] hover:text-[#374151] bg-transparent border-none cursor-pointer flex items-center justify-center p-2 rounded-full hover:bg-gray-100"
                          >
                            <MoreVertical size={18} />
                          </button>
                          {activeDropdown === row.dbId && (
                            <div className="absolute right-6 top-10 w-44 bg-white border border-[#E5E7EB] rounded-[8px] shadow-lg z-10 py-1">
                              {row.status !== 'Checked In' && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate("patient-checkin", { state: { autoPatientId: row.id, source: "Dashboard" } });
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full text-left px-4 py-2 text-[13px] text-[#374151] hover:bg-[#F3F4F6] font-['Inter',sans-serif] bg-transparent border-none cursor-pointer"
                                >
                                  Check in
                                </button>
                              )}
                              {row.status !== 'Checked In' && row.status !== 'Confirmed' && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusUpdate(row.dbId, 'Confirmed');
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full text-left px-4 py-2 text-[13px] text-[#374151] hover:bg-[#F3F4F6] font-['Inter',sans-serif] bg-transparent border-none cursor-pointer"
                                >
                                  Mark as Confirmed
                                </button>
                              )}
                              {row.status === 'Confirmed' && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleStatusUpdate(row.dbId, 'Scheduled');
                                    setActiveDropdown(null);
                                  }}
                                  className="w-full text-left px-4 py-2 text-[13px] text-[#374151] hover:bg-[#F3F4F6] font-['Inter',sans-serif] bg-transparent border-none cursor-pointer"
                                >
                                  Mark as Scheduled
                                </button>
                              )}
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`appointments/reschedule-cancel/${row.dbId}`);
                                  setActiveDropdown(null);
                                }}
                                className="w-full text-left px-4 py-2 text-[13px] text-[#374151] hover:bg-[#F3F4F6] font-['Inter',sans-serif] bg-transparent border-none cursor-pointer"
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
                      <td colSpan="6" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                        No appointments found for today.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-[#C5C5D4] flex justify-between items-center bg-[#EFF4FF]">
              <span className="text-[12px] text-[#454652] font-normal font-['Inter',sans-serif]">
                Showing {filteredRows.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredRows.length)} of {filteredRows.length} results
              </span>
              <div className="flex gap-1">
                <button 
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 rounded-[6px] border border-[#C5C5D4] flex items-center justify-center text-[#454652] hover:bg-white transition cursor-pointer bg-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-[6px] border flex items-center justify-center text-[13px] font-bold cursor-pointer font-['Inter',sans-serif] transition
                      ${page === currentPage ? 'bg-[#061E8A] text-white border-[#061E8A]' : 'bg-white text-[#454652] border-[#C5C5D4] hover:bg-gray-50'}`}
                  >
                    {page}
                  </button>
                ))}
                <button 
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 rounded-[6px] border border-[#C5C5D4] flex items-center justify-center text-[#454652] hover:bg-white transition cursor-pointer bg-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        );
      })()}
          </div>
        </div>

        {/* Sidebar - Right Column */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          {/* Calendar Card */}
          <div className="bg-white rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#C5C5D4] p-6 flex flex-col gap-6">
            {/* Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-[20px] font-bold text-[#061E8A] leading-[28px] font-['Inter',sans-serif]">
                {calendarDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </h2>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => {
                    const newD = new Date(calendarDate);
                    newD.setMonth(newD.getMonth() - 1);
                    setCalendarDate(newD);
                    setSelectedCalendarDay(1);
                  }}
                  className="p-1 hover:bg-gray-100 rounded text-gray-500 cursor-pointer flex items-center justify-center bg-transparent border-none"
                >
                  <ChevronLeft size={18} />
                </button>
                <button 
                  onClick={() => {
                    const newD = new Date(calendarDate);
                    newD.setMonth(newD.getMonth() + 1);
                    setCalendarDate(newD);
                    setSelectedCalendarDay(1);
                  }}
                  className="p-1 hover:bg-gray-100 rounded text-gray-500 cursor-pointer flex items-center justify-center bg-transparent border-none"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            {(() => {
              const now = new Date();
              const todayYear = now.getFullYear();
              const todayMonth = now.getMonth();
              const todayVal = now.getDate();

              const year = calendarDate.getFullYear();
              const month = calendarDate.getMonth();

              const firstDay = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const startOffset = firstDay === 0 ? 6 : firstDay - 1; // Monday start
              const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

              const cells = [];
              for (let i = 0; i < startOffset; i++) cells.push(null);
              for (let d = 1; d <= daysInMonth; d++) cells.push(d);
              while (cells.length % 7 !== 0) cells.push(null);

              return (
                <div>
                  <div className="grid grid-cols-7 gap-2 mb-2">
                    {days.map(d => (
                      <span key={d} className="text-center text-[12px] font-semibold text-[#454652] font-['Inter',sans-serif]">{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {cells.map((day, idx) => (
                      <div
                        key={idx}
                        onClick={() => day && setSelectedCalendarDay(day)}
                        className={`py-2 flex items-center justify-center rounded-[8px] text-[12px] font-medium leading-[16px] font-['Inter',sans-serif] transition
                          ${day === todayVal && month === todayMonth && year === todayYear
                            ? 'bg-[#061E8A] text-white font-bold shadow-[0_1px_2px_rgba(0,0,0,0.05)]' 
                            : day === selectedCalendarDay
                            ? 'bg-[#E0E7FF] text-[#061E8A] font-bold ring-1 ring-[#061E8A]/50'
                            : day 
                              ? 'text-[#0B1C30] hover:bg-[#F0F4FF] cursor-pointer' 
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

      {/* Edit Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl p-8 transform transition-all scale-100">
            <button
              onClick={() => setEditingRow(null)}
              className="absolute right-6 top-6 text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
              <X size={24} />
            </button>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">Edit Appointment</h2>
            
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Patient ID</label>
                  <input
                    value={editingRow.id}
                    disabled
                    readOnly
                    className="w-full h-11 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-500 cursor-not-allowed font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Patient Name</label>
                  <input
                    value={editingRow.name}
                    disabled
                    readOnly
                    className="w-full h-11 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-500 cursor-not-allowed font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Doctor</label>
                <input
                  value={editingRow.doctor}
                  disabled
                  readOnly
                  className="w-full h-11 rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-500 cursor-not-allowed font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Time *</label>
                  <input
                    type="time"
                    value={editForm.time}
                    onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] focus:ring-2 focus:ring-[#53B4E4]/10 transition outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Booking Via *</label>
                  <select
                    value={editForm.bookingVia}
                    onChange={(e) => setEditForm({ ...editForm, bookingVia: e.target.value })}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] transition outline-none font-semibold"
                  >
                    <option value="Walk-in">Walk-in</option>
                    <option value="Phone Call">Phone Call</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Status *</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] transition outline-none font-semibold"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-end gap-4">
              <button
                onClick={() => setEditingRow(null)}
                className="h-11 px-8 rounded-xl border border-gray-300 text-sm font-bold text-gray-600 hover:bg-gray-50 transition active:scale-95 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="h-11 px-10 rounded-xl bg-[#061E8A] text-sm font-bold text-white shadow-lg shadow-[#061E8A]/20 hover:opacity-90 transition active:scale-95 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
