import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { Pencil, Trash2, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";


export default function Dashboard() {
  // This is the main screen that shows today's overview, including collections and the appointment queue.
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({
    appointments: 0,
    patients: 0,
    inpatients: 0,
    collection: 0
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

  // Fetch all necessary data for the dashboard (counts, daily collection, and appointment queue).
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
        
        // Update table rows (SCHEDULED only)
        const tableFiltered = todayApps
          .filter(a => a.status === "Scheduled")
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
            doctorId: a.doctor?.id
          }));
        setRows(tableFiltered);
      }

      // Helper to compare backend date with todayStr (YYYY-MM-DD)
      const isDateToday = (backendDate) => {
        if (!backendDate) return false;
        // Handle array format [YYYY, M, D, ...]
        if (Array.isArray(backendDate)) {
          const y = backendDate[0];
          const m = String(backendDate[1]).padStart(2, '0');
          const d = String(backendDate[2]).padStart(2, '0');
          return `${y}-${m}-${d}` === todayStr;
        }
        // Handle ISO string format YYYY-MM-DD...
        return backendDate.toString().startsWith(todayStr);
      };

      // 2. Fetch Patients for New Registrations count
      const patientRes = await fetch("/api/patients/all", {
        headers: getAuthHeaders()
      });
      let todayPatientsCount = 0;
      if (patientRes.ok) {
        const patients = await patientRes.json();
        todayPatientsCount = patients.filter(p => isDateToday(p.createdAt)).length;
      }

      // 3. Fetch Inpatients for Admissions count
      const ipRes = await fetch("/api/inpatient", {
        headers: getAuthHeaders()
      });
      let todayIpCount = 0;
      let inpatientCollection = 0;
      if (ipRes.ok) {
        const inpatients = await ipRes.json();
        todayIpCount = inpatients.filter(i => isDateToday(i.createdAt)).length;
        
        // Sum inpatient payments marked "Paid" today
        inpatientCollection = inpatients
          .filter(i => i.paymentStatus === "Paid" && isDateToday(i.updatedAt))
          .reduce((sum, i) => sum + (Number(i.totalAmount) || 0), 0);
      }

      // 4. Fetch General Fee collection for today
      let generalFeeCollection = 0;
      try {
        const gfRes = await fetch("/api/generalfee", {
          headers: getAuthHeaders()
        });
        if (gfRes.ok) {
          const fees = await gfRes.json();
          generalFeeCollection = fees
            .filter(f => f.status === "Paid" && f.paidDate === todayStr)
            .reduce((sum, f) => sum + (Number(f.totalAmount) || 0), 0);
        }
      } catch (e) { /* ignore */ }

      // 5. Fetch Lab & Extra Services collection for today
      let labCollection = 0;
      try {
        const labRes = await fetch("/api/receptionist/payments/lab-services/outpatients", {
          headers: getAuthHeaders()
        });
        if (labRes.ok) {
          const labData = await labRes.json();
          labCollection = labData
            .filter(l => l.paidDate === todayStr)
            .reduce((sum, l) => sum + (Number(l.totalPrice) || 0), 0);
        }
      } catch (e) { /* ignore */ }

      const totalCollection = generalFeeCollection + labCollection + inpatientCollection;

      setCounts({
        appointments: todayApps.length,
        patients: todayPatientsCount,
        inpatients: todayIpCount,
        collection: totalCollection
      });

    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Refresh every minute to keep 'today' accurate if left open overnight
    const interval = setInterval(fetchDashboardData, 60000);
    
    // Fetch doctors
    const fetchDocs = async () => {
      try {
        const res = await fetch("/api/doctors", {
          headers: getAuthHeaders()
        });
        if (res.ok) setAllDoctors(await res.json());
      } catch (err) { console.error(err); }
    };
    fetchDocs();

    return () => clearInterval(interval);
  }, []);

  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date()); 

  const monthNames = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const { firstDay, daysInMonth } = getDaysInMonth(currentDate);
  const today = new Date();
  const isToday = (day) => {
    return currentDate.getMonth() === today.getMonth() &&
           currentDate.getFullYear() === today.getFullYear() &&
           day === today.getDate();
  };

  const onEdit = (row) => {
    setEditingRow(row);
    setEditForm({
      time: row.time ? row.time.replace(".", ":") : "",
      status: row.status || "Scheduled",
      bookingVia: row.bookingVia || "Walk-in"
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const saveEdit = async () => {
    if (!editForm.time || !editForm.status) {
      Swal.fire("Warning", "Please fill required fields.", "warning");
      return;
    }

    try {
      // Find the appointment in our rows to get the correct doctor/patient data if needed
      // Actually, Dashboard rows already have dbId
      // The backend expects Appointment object. We only want to change time/status/bookingVia.
      
      const res = await fetch(`/api/appointments/${editingRow.dbId}`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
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
        Swal.fire({
          title: "Updated!",
          text: "Appointment updated successfully.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });
        setEditingRow(null);
        fetchDashboardData();
      } else {
        Swal.fire("Error", "Failed to update appointment.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "An unexpected error occurred.", "error");
    }
  };

  const onDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Appointment?",
      html: `
        <div style="text-align: left; font-size: 14px; line-height: 1.6;">
          <p><strong>Patient:</strong> ${row.name}</p>
          <p><strong>ID:</strong> ${row.id}</p>
          <p><strong>Doctor:</strong> ${row.doctor}</p>
          <p><strong>Date:</strong> ${row.date}</p>
          <p><strong>Time:</strong> ${row.time}</p>
        </div>
      `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#C40E0E",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, delete it!",
      borderRadius: "15px",
    });

    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/appointments/${row.dbId}`, {
          method: "DELETE",
          headers: getAuthHeaders()
        });
        if (res.ok) {
          Swal.fire({
            title: "Deleted!",
            text: "Appointment has been removed.",
            icon: "success",
            timer: 1500,
            showConfirmButton: false,
          });
          fetchDashboardData(); // Refresh the list
        } else {
          Swal.fire("Error", "Failed to delete appointment.", "error");
        }
      } catch (err) {
        console.error("Error deleting appointment:", err);
        Swal.fire("Error", "An unexpected error occurred.", "error");
      }
    }
  };

  // Toggle a patient's arrival status. If they arrive, their fee is automatically marked as "Paid".
  const onToggleArrived = async (row) => {
    // Basic arrival toggle logic
    const newStatus = !row.arrived;
    try {
      const res = await fetch(`/api/appointments/${row.dbId}/arrived`, {
        method: "PATCH",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newStatus),
      });
      if (res.ok) {
        // Also update General Fee status
        const feeStatus = newStatus ? "Paid" : "Pending";
        try {
          await fetch(`/api/generalfee/status/${row.id}/${row.date}`, {
            method: "PATCH",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json",
            },
            body: JSON.stringify(feeStatus),
          });
        } catch (feeErr) {
          console.error("Failed to update general fee status:", feeErr);
        }
        
        fetchDashboardData();
      }
    } catch (err) {
      console.error("Error toggling arrival:", err);
    }
  };

  return (
    <div className="bg-[#F9F9F9] px-8 pt-4 pb-6 min-h-full">
      <div className="mt-2 grid grid-cols-12 gap-7">
        {/* LEFT: Stats */}
        <div className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-7">
          <div className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-gray-800">Today Appointments</p>
            <p className="mt-3 text-[56px] leading-none font-extrabold text-black">{counts.appointments}</p>
          </div>
          <div className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-gray-800">New Patients Registrations</p>
            <p className="mt-3 text-[56px] leading-none font-extrabold text-black">{counts.patients}</p>
          </div>
          <div className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-gray-800">In-Patients Admitted Today</p>
            <p className="mt-3 text-[56px] leading-none font-extrabold text-black">{counts.inpatients}</p>
          </div>
          <div className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm">
            <p className="text-[14px] font-semibold text-gray-800">Today Collection</p>
            <p className="mt-3 text-[36px] leading-none font-extrabold text-black">
                {counts.collection > 0 ? `Rs.${counts.collection.toLocaleString()}` : 0}
              </p>
          </div>
        </div>

        {/* RIGHT: Calendar */}
        <div className="col-span-12 lg:col-span-4">
          <div className="rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <p className="text-[13px] font-semibold text-gray-800">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </p>
              </div>

              <div className="flex items-center gap-3 text-[#2aa7ff]">
                <button onClick={handlePrevMonth} className="hover:text-[#0a84ff] transition cursor-pointer">
                  <ChevronLeft size={18} />
                </button>
                <button onClick={handleNextMonth} className="hover:text-[#0a84ff] transition cursor-pointer">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold text-gray-400">
              {"SUN MON TUE WED THU FRI SAT".split(" ").map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-y-2 text-center text-[13px] text-gray-700">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
                <div key={day} className="flex items-center justify-center">
                  <div
                    className={[
                      "flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer",
                      isToday(day)
                        ? "bg-[#2aa7ff] text-white font-semibold"
                        : "hover:bg-gray-100",
                    ].join(" ")}
                  >
                    {day}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

         <div className="col-span-12 mt-1 px-2 lg:px-4">
          <h2 className="mb-3 text-base font-bold text-gray-800">
            Appointment Queue - Today
          </h2>
          <div className="w-full px-4 py-3 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            {/* Header */}
            <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
              <div className="grid grid-cols-[70px_140px_1.5fr_1.3fr_1.2fr_90px_110px_100px] gap-4 text-sm font-semibold text-gray-800">
                <div>No</div>
                <div>Patient ID</div>
                <div>Patient Name</div>
                <div>Doctor Name</div>
                <div>Date</div>
                <div>Time</div>
                <div className="text-center">Arrived/Not</div>
                <div className="text-center"></div>
              </div>
            </div>

            {/* Rows (scroll) */}
            <div className="px-6 py-2 max-h-[260px] overflow-y-auto">
              {rows.map((r, idx) => (
                <div
                  key={`${r.no}-${r.id}-${r.time}-${idx}`}
                  className="grid grid-cols-[70px_140px_1.5fr_1.3fr_1.2fr_90px_110px_100px] gap-4 items-center py-4 text-sm text-gray-700"
                >
                  <div>{r.no}</div>
                  <div>{r.id}</div>
                  <div>{r.name}</div>
                  <div>{r.doctor}</div>
                  <div>{r.date}</div>
                  <div>{r.time}</div>

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => onToggleArrived(r)}
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition cursor-pointer ${
                        r.bookingVia === "Walk-in" || r.arrived
                          ? "border-[#53B4E4] bg-[#53B4E4]"
                          : "border-gray-300 bg-white hover:border-[#53B4E4]"
                      }`}
                      title={
                        r.bookingVia === "Walk-in"
                          ? "Walk-in patient (auto-arrived)"
                          : r.arrived
                          ? "Patient arrived"
                          : "Click when patient arrives"
                      }
                    >
                      {(r.bookingVia === "Walk-in" || r.arrived) && (
                        <Check size={10} className="text-white" strokeWidth={3} />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-start gap-4">
                    <button
                      onClick={() => onEdit(r)}
                      className="text-[#E4A812] hover:opacity-80 cursor-pointer"
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => onDelete(r)}
                      className="text-[#C40E0E] hover:opacity-80 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}

              {rows.length === 0 && (
                <div className="py-10 text-center text-sm text-gray-500">
                  No scheduled appointments.
                </div>
              )}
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

              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Date</label>
                <input
                  value={editingRow.date}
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
                    onChange={(e) => handleEditChange("time", e.target.value)}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] focus:ring-2 focus:ring-[#53B4E4]/10 transition outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Booking Via *</label>
                  <select
                    value={editForm.bookingVia}
                    onChange={(e) => handleEditChange("bookingVia", e.target.value)}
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
                  onChange={(e) => handleEditChange("status", e.target.value)}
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
                className="h-11 px-10 rounded-xl bg-[#53B4E4] text-sm font-bold text-white shadow-lg shadow-[#53B4E4]/20 hover:opacity-90 transition active:scale-95 cursor-pointer"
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

