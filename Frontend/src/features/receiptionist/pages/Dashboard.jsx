import React, { useMemo, useState, useEffect } from "react";
import { Pencil, Trash2, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";


export default function Dashboard() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({
    appointments: 0,
    patients: 0,
    inpatients: 0,
    collection: 0
  });

  // Get today's date in YYYY-MM-DD format based on local time
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const fetchDashboardData = async () => {
    const todayStr = getTodayString();
    
    try {
      // 1. Fetch Appointments
      const appRes = await fetch("http://localhost:8080/api/appointments/all");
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
            status: a.status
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
      const patientRes = await fetch("http://localhost:8080/api/patients/all");
      let todayPatientsCount = 0;
      if (patientRes.ok) {
        const patients = await patientRes.json();
        todayPatientsCount = patients.filter(p => isDateToday(p.createdAt)).length;
      }

      // 3. Fetch Inpatients for Admissions count
      const ipRes = await fetch("http://localhost:8080/api/inpatient");
      let todayIpCount = 0;
      if (ipRes.ok) {
        const inpatients = await ipRes.json();
        todayIpCount = inpatients.filter(i => isDateToday(i.createdAt)).length;
      }

      setCounts({
        appointments: todayApps.length,
        patients: todayPatientsCount,
        inpatients: todayIpCount,
        collection: 0 // Will implement collection logic later if needed
      });

    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    // Refresh every minute to keep 'today' accurate if left open overnight
    const interval = setInterval(fetchDashboardData, 60000);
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
    // Navigate to appointments page with edit state
    // The Appointments page will need to pick this up and open the modal
    navigate("/receptionist/appointments", { state: { editRow: row } });
  };

  const onDelete = async (row) => {
    const ok = window.confirm(
      `Delete this appointment?\n\nPatient: ${row.name}\nID: ${row.id}\nDoctor: ${row.doctor}\nDate: ${row.date}  Time: ${row.time}`
    );
    if (!ok) return;

    try {
      const res = await fetch(`http://localhost:8080/api/appointments/${row.dbId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchAppointments(); // Refresh the list
      } else {
        alert("Failed to delete appointment.");
      }
    } catch (err) {
      console.error("Error deleting appointment:", err);
    }
  };

  const onToggleArrived = async (row) => {
    // Basic arrival toggle logic
    const newStatus = !row.arrived;
    try {
      const res = await fetch(`http://localhost:8080/api/appointments/${row.dbId}/arrived`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStatus),
      });
      if (res.ok) {
        // Also update General Fee status
        const feeStatus = newStatus ? "Paid" : "Pending";
        try {
          await fetch(`http://localhost:8080/api/generalfee/status/${row.id}/${row.date}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(feeStatus),
          });
        } catch (feeErr) {
          console.error("Failed to update general fee status:", feeErr);
        }
        
        fetchAppointments();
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
            <p className="mt-3 text-[56px] leading-none font-extrabold text-black">{counts.collection || 0}</p>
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
    </div>
  );
}
