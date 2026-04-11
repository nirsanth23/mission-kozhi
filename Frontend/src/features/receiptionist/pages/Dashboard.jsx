import React, { useMemo, useState } from "react";
import { Pencil, Trash2, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";

const stats = [
  { label: "Today Appointments", value: "50" },
  { label: "New Patients Registrations", value: "36" },
  { label: "In-Patients Admitted", value: "28" },
  { label: "Today Collection", value: "64" },
];

const APPOINTMENT_STORAGE_KEY = "appointments";

const DEFAULT_APPOINTMENTS = [
  { no: 15, id: "HMS18", name: "Nirsanth", doctor: "Dr. Thirumaran", date: "2026-02-26", time: "09.00", bookingVia: "Walk-in", status: "Completed", arrived: true },
  { no: 22, id: "HMS12", name: "Harikeshan", doctor: "Dr. Geetha", date: "2026-01-18", time: "14.30", bookingVia: "Phone Call", status: "Completed", arrived: false },
  { no: 56, id: "HMS09", name: "Krishnamoorthy", doctor: "Dr. Thirumaran", date: "2026-03-26", time: "16.00", bookingVia: "Walk-in", status: "Scheduled", arrived: true },
  { no: 45, id: "HMS08", name: "Raveedramoorthy", doctor: "Dr. Thirumaran", date: "2026-04-26", time: "10.00", bookingVia: "Phone Call", status: "Scheduled", arrived: false },
  { no: 39, id: "HMS02", name: "Arulanantharasa", doctor: "Dr. Vijay", date: "2026-06-10", time: "09.00", bookingVia: "Walk-in", status: "Cancelled", arrived: true },
  { no: 6, id: "HMS238", name: "Nirukshith", doctor: "Dr. Thirumaran", date: "2026-03-18", time: "11.00", bookingVia: "Phone Call", status: "Completed", arrived: false },
  { no: 19, id: "HMS223", name: "Janakan", doctor: "Dr. Vijay", date: "2026-03-26", time: "12.30", bookingVia: "Walk-in", status: "Scheduled", arrived: true },
  { no: 36, id: "HMS167", name: "Vibhushan", doctor: "Dr. Thirumaran", date: "2026-01-18", time: "18.00", bookingVia: "Phone Call", status: "Completed", arrived: false },
  { no: 56, id: "HMS129", name: "Sharanen", doctor: "Dr. Rukumani", date: "2026-01-18", time: "18.30", bookingVia: "Walk-in", status: "Cancelled", arrived: true },
  { no: 4, id: "HMS48", name: "Ganeshan", doctor: "Dr. Geetha", date: "2026-03-26", time: "17.00", bookingVia: "Phone Call", status: "Scheduled", arrived: false },
  { no: 18, id: "HMS28", name: "Shanuraj", doctor: "Dr. Geetha", date: "2026-11-06", time: "15.00", bookingVia: "Walk-in", status: "Cancelled", arrived: true },
];

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "";
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  return `HMS${match[1].padStart(2, "0")}`;
};

const getQueueRows = () => {
  const saved = JSON.parse(localStorage.getItem(APPOINTMENT_STORAGE_KEY) || "[]");
  const merged = [...saved, ...DEFAULT_APPOINTMENTS].map((row) => ({
    ...row,
    id: normalizePatientId(row.id),
    bookingVia: row.bookingVia || "Walk-in",
    arrived: row.bookingVia === "Walk-in" ? true : Boolean(row.arrived),
  }));

  return merged.filter((row) => row.status === "Scheduled");
};

export default function Dashboard() {
  const navigate = useNavigate();
  const rows = useMemo(() => getQueueRows(), []);

  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date(2026, 2, 8)); // March 8, 2026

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
  const today = new Date(2026, 2, 8); // Current date March 8, 2026
  const isToday = (day) => {
    return currentDate.getMonth() === today.getMonth() &&
           currentDate.getFullYear() === today.getFullYear() &&
           day === today.getDate();
  };

  const onEdit = (row) => {
    // Navigate to appointments page with edit state
    navigate("/receptionist/appointments", { state: { editRow: row } });
  };

  const onDelete = (row) => {
    const ok = window.confirm(
      `Delete this appointment?\n\nPatient: ${row.name}\nID: ${row.id}\nDoctor: ${row.doctor}\nDate: ${row.date}  Time: ${row.time}`
    );
    if (!ok) return;

    const saved = JSON.parse(localStorage.getItem(APPOINTMENT_STORAGE_KEY) || "[]");
    const updated = saved.filter(
      (x) => !(x.id === row.id && x.date === row.date && x.time === row.time)
    );
    localStorage.setItem(APPOINTMENT_STORAGE_KEY, JSON.stringify(updated));
    window.location.reload();
  };

  return (
    <div className="bg-[#F9F9F9] px-8 pt-4 pb-6 min-h-full">
      <div className="mt-2 grid grid-cols-12 gap-7">
        {/* LEFT: Stats */}
        <div className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-7">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm"
            >
              <p className="text-[14px] font-semibold text-gray-800">{s.label}</p>
              <p className="mt-3 text-[56px] leading-none font-extrabold text-black">
                {s.value}
              </p>
            </div>
          ))}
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
            Upcoming Appointment Queue - Today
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
                      disabled
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition ${
                        r.bookingVia === "Walk-in" || r.arrived
                          ? "border-[#53B4E4] bg-[#53B4E4]"
                          : "border-gray-300 bg-white"
                      }`}
                      title={r.arrived ? "Arrived" : "Not Arrived"}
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
