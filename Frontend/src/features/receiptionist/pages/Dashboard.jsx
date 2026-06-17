import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { 
  Pencil, Trash2, ChevronLeft, ChevronRight, Check, X, 
  Calendar, UserPlus, LogIn, Search, Printer, HelpCircle,
  MoreVertical, Filter, ListFilter, Download, AlertTriangle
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
            return {
              id: item.id,
              initials,
              patientName: item.patientName,
              primaryComplaint: `${item.primaryComplaint || "Triage - General"} - Triage: ${item.triageCategory || "RED"}`,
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

  const handleAssignNurse = (caseItem) => {
    Swal.fire({
      title: "Assign Nurse",
      text: `Select a nurse to assign to emergency case: ${caseItem.patientName}`,
      input: "select",
      inputOptions: {
        "Nurse Sarah": "Nurse Sarah (Zone A)",
        "Nurse David": "Nurse David (Zone B)",
        "Nurse Emily": "Nurse Emily (Zone A)",
        "Nurse James": "Nurse James (ER Unit)"
      },
      inputPlaceholder: "Select a nurse",
      showCancelButton: true,
      confirmButtonColor: "#001261",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Assign",
      inputValidator: (value) => {
        return new Promise((resolve) => {
          if (value) {
            resolve();
          } else {
            resolve("You need to select a nurse!");
          }
        });
      }
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: "Assigned!",
          text: `${result.value} has been assigned to ${caseItem.patientName}.`,
          icon: "success",
          confirmButtonColor: "#001261"
        });
      }
    });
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

  const fetchDashboardData = async () => {
    const todayStr = getTodayString();
    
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
            dbId: a.id,
            no: a.appointmentNo,
            id: a.patient?.patientId || "N/A",
            name: a.patient?.name || "N/A",
            doctor: a.doctor?.name || "N/A",
            date: a.appointmentDate,
            time: a.appointmentTime,
            bookingVia: a.bookingType,
            arrived: a.arrived,
            status: a.status,
            patientNic: a.patient?.nic,
            doctorId: a.doctor?.id,
            purpose: a.purpose || "Consultation",
            department: a.doctor?.specialization || "General"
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

      // 3. Fetch Doctors
      const docsRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
      let docsCount = 0;
      if (docsRes.ok) {
        const docs = await docsRes.json();
        setAllDoctors(docs);
        docsCount = docs.length;
      }

      // 4. Fetch Billing (General Fees)
      const billingRes = await fetch("/api/generalfee", { headers: getAuthHeaders() });
      let pendingBillingCount = 0;
      if (billingRes.ok) {
        const fees = await billingRes.json();
        pendingBillingCount = fees.filter(f => f.status === "Pending").length;
      }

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
        doctorsAvailable: docsCount,
        pendingBilling: pendingBillingCount,
        visitorInquiries: visitorCount,
        consultationQueue: todayApps.filter(a => a.status === "Checked In").length,
        billingQueue: pendingBillingCount,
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
          <p className="text-[#061E8A] text-sm font-medium mb-1 font-['Inter',sans-serif]">Dashboard</p>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Receptionist Dashboard</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Manage front-desk operations and ensure a seamless patient experience.</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:bg-gray-50 transition">
          <Calendar size={18} className="text-[#061E8A]" />
          <span className="text-sm font-semibold text-gray-700">Today, 10 May 2024</span>
          <ChevronRight size={16} className="text-gray-400 rotate-90" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {[
          { label: "TOTAL PATIENTS TODAY", value: counts.patients, path: null },
          { label: "APPOINTMENTS TODAY", value: counts.appointments, path: null },
          { label: "WAITING CHECK-INS", value: counts.waitingCheckins, path: null },
          { label: "DOCTORS AVAILABLE", value: counts.doctorsAvailable, path: null },
          { label: "PENDING BILLING ISSUES", value: counts.pendingBilling, path: null },
          { label: "VISITOR INQUIRIES", value: counts.visitorInquiries, path: "visitor-inquiries" },
        ].map((stat, idx) => (
          <div
            key={idx}
            onClick={() => stat.path && navigate(stat.path)}
            className={`bg-[#D9E2FF]/40 p-5 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border-l-2 border-[#061E8A] flex flex-col justify-between h-[97px] ${
              stat.path ? "cursor-pointer hover:bg-[#c7d3fa]/50 transition" : ""
            }`}
          >
            <span className="text-[10px] font-bold text-gray-500 tracking-wider uppercase font-['Inter',sans-serif]">{stat.label}</span>
            <span className="text-3xl font-bold text-gray-900 font-['Inter',sans-serif]">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Main Content - Left Column */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Emergency Cases Section */}
          <div className="bg-white rounded-2xl shadow-[0px_1px_3px_rgba(0,0,0,0.05)] border border-[#FECDD3] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-[#93000A] px-6 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <AlertTriangle size={20} className="text-white shrink-0" />
                <h3 className="font-bold text-white text-[16px] leading-[24px] font-['Inter',sans-serif]">
                  Emergency Cases ({String(emergencies.length).padStart(2, '0')})
                </h3>
              </div>
              <button 
                onClick={() => {
                  Swal.fire({
                    title: "🚨 Emergency Protocol",
                    html: `
                      <div style="text-align:left;font-family:'Inter',sans-serif;">
                        <p style="color:#454652;font-size:13px;margin-bottom:16px;">Standard Operating Procedure for Emergency Cases</p>
                        <div style="display:flex;flex-direction:column;gap:12px;">
                          <div style="display:flex;align-items:flex-start;gap:12px;">
                            <span style="background:#BA1A1A;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">1</span>
                            <div><strong style="color:#0B1C30;font-size:13px;">Triage Assessment</strong><p style="color:#454652;font-size:12px;margin:2px 0 0;">Assess patient severity using the Emergency Severity Index (ESI). Assign triage level 1–5.</p></div>
                          </div>
                          <div style="display:flex;align-items:flex-start;gap:12px;">
                            <span style="background:#BA1A1A;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">2</span>
                            <div><strong style="color:#0B1C30;font-size:13px;">Notify Medical Team</strong><p style="color:#454652;font-size:12px;margin:2px 0 0;">Alert the on-call physician and assign an available nurse to the patient immediately.</p></div>
                          </div>
                          <div style="display:flex;align-items:flex-start;gap:12px;">
                            <span style="background:#BA1A1A;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">3</span>
                            <div><strong style="color:#0B1C30;font-size:13px;">Register & Document</strong><p style="color:#454652;font-size:12px;margin:2px 0 0;">Register the patient in the system. Record vitals, primary complaint, and insurance details.</p></div>
                          </div>
                          <div style="display:flex;align-items:flex-start;gap:12px;">
                            <span style="background:#BA1A1A;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">4</span>
                            <div><strong style="color:#0B1C30;font-size:13px;">Zone Assignment</strong><p style="color:#454652;font-size:12px;margin:2px 0 0;">Direct the patient to the appropriate emergency zone (A, B, or ICU) based on severity.</p></div>
                          </div>
                          <div style="display:flex;align-items:flex-start;gap:12px;">
                            <span style="background:#BA1A1A;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">5</span>
                            <div><strong style="color:#0B1C30;font-size:13px;">Monitor & Escalate</strong><p style="color:#454652;font-size:12px;margin:2px 0 0;">Continuously monitor patient status. Escalate to senior staff if condition deteriorates.</p></div>
                          </div>
                        </div>
                      </div>
                    `,
                    width: 520,
                    confirmButtonText: "UNDERSTOOD",
                    confirmButtonColor: "#BA1A1A",
                    showCloseButton: true,
                  });
                }}
                className="text-white text-xs font-bold tracking-[1.2px] hover:underline uppercase bg-transparent border-none cursor-pointer font-['Inter',sans-serif]"
              >
                View Protocol
              </button>
            </div>

            {/* Content List */}
            <div className="p-6 bg-[#FFF1F2] flex flex-col gap-4">
              {emergencies.length > 0 ? (
                emergencies.map((caseItem, idx) => (
                  <div 
                    key={caseItem.id || idx} 
                    className="flex items-center justify-between p-4 bg-white border-l-[4px] border-[#BA1A1A] rounded-[8px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-[#FFDAD6] text-[#BA1A1A] font-bold text-[14px] flex items-center justify-center shrink-0">
                        {caseItem.initials}
                      </div>
                      <div>
                        <h4 className="font-semibold text-[#0B1C30] text-[14px] leading-[20px] font-['Inter',sans-serif]">{caseItem.patientName}</h4>
                        <p className="text-[12px] text-[#454652] leading-[16px] font-normal font-['Inter',sans-serif] mt-0.5">
                          {caseItem.primaryComplaint} &bull; {caseItem.timeAgo}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => handleAssignNurse(caseItem)}
                        className="w-[122px] h-[38px] bg-[#BA1A1A] hover:bg-[#93000A] text-white font-bold text-[12px] leading-[16px] uppercase rounded-[8px] transition-colors cursor-pointer border-none flex items-center justify-center font-['Inter',sans-serif]"
                      >
                        Assign Nurse
                      </button>
                      <button 
                        onClick={() => {
                          Swal.fire({
                            title: `Actions for ${caseItem.patientName}`,
                            html: `<p style="color:#454652;font-size:13px;margin-bottom:4px;">${caseItem.primaryComplaint} • ${caseItem.timeAgo}</p>`,
                            showCancelButton: true,
                            showDenyButton: true,
                            confirmButtonText: "View Details",
                            denyButtonText: "Transfer Patient",
                            cancelButtonText: "Close",
                            confirmButtonColor: "#061E8A",
                            denyButtonColor: "#BA1A1A",
                            footer: '<div style="display:flex;gap:12px;justify-content:center;"><button id="swal-mark-critical" style="background:#FF7A00;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">MARK CRITICAL</button><button id="swal-discharge" style="background:#22C55E;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">DISCHARGE</button></div>',
                            didOpen: () => {
                              document.getElementById("swal-mark-critical")?.addEventListener("click", () => {
                                Swal.fire({ title: "Marked Critical!", text: `${caseItem.patientName} has been marked as critical.`, icon: "warning", confirmButtonColor: "#061E8A", timer: 2000, showConfirmButton: false });
                              });
                              document.getElementById("swal-discharge")?.addEventListener("click", () => {
                                Swal.fire({ title: "Discharged!", text: `${caseItem.patientName} has been discharged.`, icon: "success", confirmButtonColor: "#061E8A", timer: 2000, showConfirmButton: false });
                              });
                            }
                          }).then((result) => {
                            if (result.isConfirmed) {
                              navigate("/receptionist/emergency");
                            } else if (result.isDenied) {
                              Swal.fire({
                                title: "Transfer Patient",
                                text: `Select destination for ${caseItem.patientName}`,
                                input: "select",
                                inputOptions: { "Zone A": "Zone A", "Zone B": "Zone B", "ICU": "ICU", "General Ward": "General Ward" },
                                inputPlaceholder: "Select zone",
                                showCancelButton: true,
                                confirmButtonColor: "#061E8A",
                                confirmButtonText: "Transfer"
                              }).then((transferResult) => {
                                if (transferResult.isConfirmed) {
                                  Swal.fire({ title: "Transferred!", text: `${caseItem.patientName} transferred to ${transferResult.value}.`, icon: "success", confirmButtonColor: "#061E8A", timer: 2000, showConfirmButton: false });
                                }
                              });
                            }
                          });
                        }}
                        className="w-[20px] py-2 rounded-[8px] flex items-center justify-center hover:bg-gray-50 transition text-[#64748B] bg-transparent border border-[#C5C5D4] cursor-pointer"
                      >
                        <MoreVertical size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-[#BA1A1A] font-semibold text-[14px] italic bg-white rounded-[8px] border border-dashed border-[#FECDD3]">
                  No active emergency cases. Standard operations normal.
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Appointments Section */}
          <div className="bg-white rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#C5C5D4] overflow-hidden">
            {/* Header with title and buttons */}
            <div className="px-6 py-4 flex justify-between items-center bg-white">
              <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Upcoming Appointments</h2>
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
                            ${row.status === 'Checked In' || row.status === 'Confirmed'
                              ? 'bg-[#DCFCE7] text-[#15803D]' 
                              : row.status === 'Pending'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : row.status === 'Scheduled'
                              ? 'bg-[#DBEAFE] text-[#061E8A]'
                              : 'bg-[#FFF0E6] text-[#FF7A00]'}`}
                          >
                            {row.status === 'Checked In' ? 'Confirmed' : row.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => navigate("patient-checkin")}
                            className="text-[#061E8A] text-[12px] font-bold font-['Inter',sans-serif] bg-transparent border-none cursor-pointer hover:underline uppercase whitespace-nowrap"
                          >
                            CHECK-IN
                          </button>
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
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Schedule Overview - Calendar Widget */}
          <div className="bg-white rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#C5C5D4] p-6 flex flex-col gap-6">
            {/* Header */}
            <div className="flex justify-between items-center">
              <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Schedule Overview</h2>
              <div className="flex items-center gap-1.5">
                {showFullCalendar && (
                  <button 
                    onClick={() => {
                      const newD = new Date(calendarDate);
                      newD.setMonth(newD.getMonth() - 1);
                      setCalendarDate(newD);
                      setSelectedCalendarDay(1);
                    }}
                    className="p-1 hover:bg-gray-100 rounded text-gray-500 cursor-pointer flex items-center justify-center bg-transparent border-none"
                  >
                    <ChevronLeft size={16} />
                  </button>
                )}
                <span className="text-[12px] font-bold text-[#061E8A] leading-[16px] font-['Inter',sans-serif] min-w-[75px] text-center">
                  {calendarDate.toLocaleString('default', { month: 'short', year: 'numeric' })}
                </span>
                {showFullCalendar && (
                  <button 
                    onClick={() => {
                      const newD = new Date(calendarDate);
                      newD.setMonth(newD.getMonth() + 1);
                      setCalendarDate(newD);
                      setSelectedCalendarDay(1);
                    }}
                    className="p-1 hover:bg-gray-100 rounded text-gray-500 cursor-pointer flex items-center justify-center bg-transparent border-none"
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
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

              // Toggled between full month and 2-week view
              const displayCells = showFullCalendar ? cells : (() => {
                const realFirstDay = new Date(todayYear, todayMonth, 1).getDay();
                const realDaysInMonth = new Date(todayYear, todayMonth + 1, 0).getDate();
                const realStartOffset = realFirstDay === 0 ? 6 : realFirstDay - 1;
                
                const realCells = [];
                for (let i = 0; i < realStartOffset; i++) realCells.push(null);
                for (let d = 1; d <= realDaysInMonth; d++) realCells.push(d);
                while (realCells.length % 7 !== 0) realCells.push(null);

                const todayIdx = realCells.indexOf(todayVal);
                const weekStart = Math.floor(todayIdx / 7);
                const startRow = Math.max(0, weekStart);
                return realCells.slice(startRow * 7, (startRow + 2) * 7);
              })();

              return (
                <div>
                  <div className="grid grid-cols-7 gap-2 mb-2">
                    {days.map(d => (
                      <span key={d} className="text-center text-[12px] font-semibold text-[#454652] font-['Inter',sans-serif]">{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {displayCells.map((day, idx) => (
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
            {/* Today's Tasks */}
            <div className="flex flex-col gap-3 mt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-[14px] font-semibold text-[#454652] leading-[20px] font-['Inter',sans-serif]">
                  {(selectedCalendarDay === todayVal && calendarMonth === todayMonth && calendarYear === todayYear) ? "Today's Tasks" : `Day ${selectedCalendarDay} Schedule`}
                </h3>
              </div>

              {/* Divider below subheading */}
              <div className="border-t border-[#E5E7EB]"></div>

              <div className="space-y-3">
                <div className="py-4 text-center text-[#6B7280] font-medium text-[12px] italic bg-slate-50 rounded-[8px] border border-dashed border-gray-200">
                  No tasks scheduled.
                </div>
              </div>
            </div>

            {/* View Full Calendar Button */}
            <button 
              onClick={() => {
                if (showFullCalendar) {
                  setCalendarDate(new Date());
                  setSelectedCalendarDay(new Date().getDate());
                }
                setShowFullCalendar(!showFullCalendar);
              }}
              className="w-full h-[50px] rounded-[8px] border border-[#061E8A] bg-white text-[16px] font-bold text-[#061E8A] leading-[24px] font-['Inter',sans-serif] hover:bg-[#F0F4FF] transition cursor-pointer text-center"
            >
              {showFullCalendar ? "Collapse Calendar" : "View Full Calendar"}
            </button>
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
