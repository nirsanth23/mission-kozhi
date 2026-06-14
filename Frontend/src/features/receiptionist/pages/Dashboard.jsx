import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { 
  Pencil, Trash2, ChevronLeft, ChevronRight, Check, X, 
  Calendar, UserPlus, LogIn, Search, Printer, HelpCircle,
  MoreVertical, Filter, Download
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

  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({
    time: "",
    status: "",
    bookingVia: ""
  });
  const [allDoctors, setAllDoctors] = useState([]);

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
      if (appRes.ok) {
        const data = await appRes.json();
        todayApps = data.filter(a => a.appointmentDate === todayStr);
        
        const tableFiltered = todayApps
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
        setRows(tableFiltered);
      }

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
    const interval = setInterval(fetchDashboardData, 60000);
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
        <div className="col-span-12 lg:col-span-8">
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 flex justify-between items-center bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#F0F4FF] rounded-xl flex items-center justify-center">
                  <Calendar size={20} className="text-[#061E8A]" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 font-['Inter',sans-serif]">Today's Appointments</h2>
              </div>
              <button className="text-[#061E8A] text-sm font-semibold hover:underline bg-transparent border-none cursor-pointer">
                View all appointments
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white">
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Time</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Patient Name</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Doctor</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Department</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Purpose</th>
                    <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.length > 0 ? rows.slice(0, 5).map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F8F9FD] transition">
                      <td className="px-6 py-5 text-sm font-medium text-gray-600 font-['Inter',sans-serif]">{row.time}</td>
                      <td className="px-6 py-5 text-sm font-bold text-gray-900 font-['Inter',sans-serif]">{row.name}</td>
                      <td className="px-6 py-5 text-sm font-medium text-gray-500 font-['Inter',sans-serif]">Dr. {row.doctor}</td>
                      <td className="px-6 py-5 text-sm text-gray-500 font-['Inter',sans-serif]">{row.department}</td>
                      <td className="px-6 py-5 text-sm text-gray-500 font-['Inter',sans-serif]">{row.purpose}</td>
                      <td className="px-6 py-5">
                        <span style={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 700,
                            fontSize: '10px',
                            lineHeight: '20px',
                            letterSpacing: '0px',
                            padding: '0px 8px',
                            borderRadius: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            height: '20px',
                            ...(row.status === 'Checked In'
                              ? { background: '#E1F7ED', color: '#22C55E' }
                              : row.status === 'Scheduled'
                              ? { background: '#DBEAFE', color: '#061E8A' }
                              : { background: '#FFF0E6', color: '#FF7A00' })
                          }}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="6" className="px-6 py-10 text-center text-gray-400 text-sm italic">
                        No appointments found for today.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-100 flex justify-between items-center bg-white">
              <span className="text-xs text-gray-400 font-['Inter',sans-serif]">Showing 1 to {Math.min(5, rows.length)} of {rows.length} appointments</span>
              <div className="flex gap-1">
                <button className="w-8 h-8 rounded-[6px] border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-gray-50 hover:text-[#061E8A] transition cursor-pointer bg-white">
                  <ChevronLeft size={16} />
                </button>
                {[1, 2, 3, 4, 5].map((page) => (
                  <button
                    key={page}
                    className={`w-8 h-8 rounded-[6px] border flex items-center justify-center text-sm font-bold cursor-pointer font-['Inter',sans-serif] transition
                      ${page === 1 ? 'bg-[#061E8A] text-white border-[#061E8A]' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                  >
                    {page}
                  </button>
                ))}
                <button className="w-8 h-8 rounded-[6px] border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-gray-50 hover:text-[#061E8A] transition cursor-pointer bg-white">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar - Right Column */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Queue Overview */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-bold text-[#061E8A] uppercase tracking-wider">Queue Overview</h2>
              <button className="text-[10px] font-bold text-gray-400 hover:text-[#061E8A] uppercase bg-transparent border-none cursor-pointer">View All</button>
            </div>
            <div className="space-y-4">
              {[
                { label: "Check-In Queue", value: counts.waitingCheckins },
                { label: "Consultation Queue", value: counts.consultationQueue },
                { label: "Billing Queue", value: counts.billingQueue },
                { label: "Pharmacy Queue", value: counts.pharmacyQueue }
              ].map((item, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600 font-['Inter',sans-serif]">{item.label}</span>
                  <span className="text-lg font-bold text-[#061E8A] font-['Inter',sans-serif]">{item.value}</span>
                </div>
              ))}
              <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                <span className="text-xs text-gray-400">Avg. waiting time</span>
                <span className="text-xs font-bold text-gray-700">22 min</span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex flex-col gap-1">
                <div className="w-5 h-0.5 bg-[#061E8A] rounded-full"></div>
                <div className="w-3.5 h-0.5 bg-[#061E8A] rounded-full"></div>
                <div className="w-2.5 h-0.5 bg-[#061E8A] rounded-full"></div>
              </div>
              <h2 className="text-base font-bold text-[#061E8A] uppercase tracking-wider font-['Inter',sans-serif]">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: "New Registration", icon: <UserPlus size={24} />, path: "registration" },
                { label: "Schedule Appointment", icon: <Calendar size={24} />, path: null },
                { label: "Check-In Patient", icon: <LogIn size={24} />, path: "patient-checkin" },
                { label: "Find Patient", icon: <Search size={24} />, path: null },
                { label: "Print Token", icon: <Printer size={24} />, path: null },
                { label: "Billing Support", icon: <HelpCircle size={24} />, path: null }
              ].map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => action.path && navigate(action.path)}
                  className="flex flex-col items-center justify-center p-4 rounded-2xl transition gap-3 border-none cursor-pointer bg-[#F9FAFB] text-[#061E8A] hover:bg-[#F0F4FF]"
                >
                  <div className="text-[#061E8A]">
                    {action.icon}
                  </div>
                  <span className="text-[11px] font-bold text-center leading-tight font-['Inter',sans-serif] text-gray-700">{action.label}</span>
                </button>
              ))}
            </div>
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
