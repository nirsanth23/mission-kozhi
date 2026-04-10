import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  X,
} from "lucide-react";

const STATUS_STYLES = {
  Completed: "bg-[#2EB67D] text-white",
  Scheduled: "bg-[#E89929] text-white",
  Cancelled: "bg-[#D73F3F] text-white",
};

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "";
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  return `HMS${match[1].padStart(2, "0")}`;
};

const normalizeRows = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map((row) => ({
    ...row,
    id: normalizePatientId(row.id),
  }));
};

const isSameAppointment = (a, b) =>
  normalizePatientId(a.id) === normalizePatientId(b.id) &&
  String(a.date) === String(b.date) &&
  String(a.time) === String(b.time);

const ALL_ROWS = [
  {
    no: 15,
    id: "HMS18",
    name: "Nirsanth",
    doctor: "Dr. Thirumaran",
    date: "2026-02-26",
    time: "09.00",
    bookingVia: "Walk-in",
    status: "Completed",
  },
  {
    no: 22,
    id: "HMS12",
    name: "Harikeshan",
    doctor: "Dr. Geetha",
    date: "2026-01-18",
    time: "14.30",
    bookingVia: "Phone Call",
    status: "Completed",
  },
  {
    no: 56,
    id: "HMS09",
    name: "Krishnamoorthy",
    doctor: "Dr. Thirumaran",
    date: "2026-03-26",
    time: "16.00",
    bookingVia: "Walk-in",
    status: "Scheduled",
  },
  {
    no: 45,
    id: "HMS08",
    name: "Raveedramoorthy",
    doctor: "Dr. Thirumaran",
    date: "2026-04-26",
    time: "10.00",
    bookingVia: "Phone Call",
    status: "Scheduled",
  },
  {
    no: 39,
    id: "HMS02",
    name: "Arulanantharasa",
    doctor: "Dr. Vijay",
    date: "2026-06-10",
    time: "09.00",
    bookingVia: "Walk-in",
    status: "Cancelled",
  },
  {
    no: 6,
    id: "HMS238",
    name: "Nirukshith",
    doctor: "Dr. Thirumaran",
    date: "2026-03-18",
    time: "11.00",
    bookingVia: "Phone Call",
    status: "Completed",
  },
  {
    no: 19,
    id: "HMS223",
    name: "Janakan",
    doctor: "Dr. Vijay",
    date: "2026-03-26",
    time: "12.30",
    bookingVia: "Walk-in",
    status: "Scheduled",
  },
  {
    no: 36,
    id: "HMS167",
    name: "Vibhushan",
    doctor: "Dr. Thirumaran",
    date: "2026-01-18",
    time: "18.00",
    bookingVia: "Phone Call",
    status: "Completed",
  },
  {
    no: 56,
    id: "HMS129",
    name: "Sharanen",
    doctor: "Dr. Rukumani",
    date: "2026-01-18",
    time: "18.30",
    bookingVia: "Walk-in",
    status: "Cancelled",
  },
  {
    no: 4,
    id: "HMS48",
    name: "Ganeshan",
    doctor: "Dr. Geetha",
    date: "2026-03-26",
    time: "17.00",
    bookingVia: "Phone Call",
    status: "Scheduled",
  },
  {
    no: 18,
    id: "HMS28",
    name: "Shanuraj",
    doctor: "Dr. Geetha",
    date: "2026-11-06",
    time: "15.00",
    bookingVia: "Walk-in",
    status: "Cancelled",
  },
];

export default function Appointments() {
  const navigate = useNavigate();

  // Load saved + default rows
  const [rows, setRows] = useState(() => normalizeRows(ALL_ROWS));

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await fetch("http://localhost:8080/api/appointments/all");
        if (!res.ok) return;
        const data = await res.json();
        
        const mapped = data.map(app => ({
          uid: app.id,
          no: app.appointmentNo,
          id: app.patient?.patientId || "N/A",
          name: app.patient?.name || "N/A",
          doctor: app.doctor?.name || "N/A",
          date: app.appointmentDate,
          time: app.appointmentTime ? app.appointmentTime.replace(":", ".") : "",
          bookingVia: app.bookingType,
          arrived: app.arrived,
          status: app.status
        }));
        
        // Reverse so newest DB entries are first
        setRows([...mapped.reverse(), ...normalizeRows(ALL_ROWS)]);
      } catch (err) {
        console.error("Error fetching appointments:", err);
      }
    };
    fetchAppointments();
  }, []);

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [showPageDropdown, setShowPageDropdown] = useState(false);

  // filters
  const [doctorFilter, setDoctorFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [timeFilter, setTimeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [bookingViaFilter, setBookingViaFilter] = useState("All");

  const [showFilters, setShowFilters] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});

  const pageSize = 10;

  // doctor list updates when rows change
  const DOCTORS = useMemo(() => {
    return ["All", ...Array.from(new Set(rows.map((r) => r.doctor)))];
  }, [rows]);

  const STATUSES = ["All", "Completed", "Scheduled", "Cancelled"];
  const BOOKING_TYPES = ["All", "Walk-in", "Phone Call"];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      const bookingVia = r.bookingVia || "Walk-in";

      const matchesSearch =
        !q ||
        [r.id, r.name, r.doctor, r.date, r.time, r.status, bookingVia].some((v) =>
          String(v).toLowerCase().includes(q)
        );

      const matchesDoctor = doctorFilter === "All" || r.doctor === doctorFilter;
      const matchesStatus = statusFilter === "All" || r.status === statusFilter;
      const matchesBookingVia =
        bookingViaFilter === "All" || bookingVia === bookingViaFilter;

      const matchesDate =
        !dateFilter || String(r.date).toLowerCase().includes(dateFilter.toLowerCase());

      const matchesTime = !timeFilter || String(r.time).includes(timeFilter);

      return (
        matchesSearch &&
        matchesDoctor &&
        matchesStatus &&
        matchesBookingVia &&
        matchesDate &&
        matchesTime
      );
    });
  }, [rows, query, doctorFilter, statusFilter, bookingViaFilter, dateFilter, timeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const onNewAppointment = () => {
    navigate("/receptionist/appointments/new");
  };

  const onEdit = (row) => {
    setEditingRow(row);
    setEditForm({
      doctor: row.doctor,
      date: row.date,
      time: row.time.replace(".", ":"),
      status: row.status,
      bookingVia: row.bookingVia || "Walk-in",
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const saveEdit = () => {
    if (!editForm.doctor || !editForm.date || !editForm.time || !editForm.status) {
      alert("Please fill all required fields.");
      return;
    }

    const updatedRow = {
      ...editingRow,
      doctor: editForm.doctor,
      date: editForm.date,
      time: editForm.time.replace(":", "."),
      status: editForm.status,
      bookingVia: editForm.bookingVia,
    };

    setRows((prev) =>
      prev.map((r) =>
        r.id === editingRow.id &&
        r.date === editingRow.date &&
        r.time === editingRow.time
          ? updatedRow
          : r
      )
    );

    setEditingRow(null);

    setEditingRow(null);
  };

  // Toggle arrived status for phone appointments
  const onToggleArrived = async (row) => {
    if (row.bookingVia === "Walk-in") return; // Walk-in always arrived

    const newArrivedStatus = !row.arrived;

    // Persist to backend if this appointment has a backend UID
    if (row.uid) {
      try {
        const res = await fetch(`http://localhost:8080/api/appointments/${row.uid}/arrived`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(newArrivedStatus),
        });
        if (!res.ok) {
          console.error("Failed to update arrived status in backend");
          return;
        }
      } catch (err) {
        console.error("Error updating arrived status:", err);
        return;
      }
    }

    setRows((prev) =>
      prev.map((r) => {
        if (
          r.id === row.id &&
          r.date === row.date &&
          r.time === row.time
        ) {
          return { ...r, arrived: newArrivedStatus };
        }
        return r;
      })
    );

    // Update general fee status based on arrival checkbox via API
    try {
      const statusPayload = newArrivedStatus ? "Paid" : "Pending";
      const normalizedPatientId = normalizePatientId(row.id);
      await fetch(`http://localhost:8080/api/generalfee/status/${normalizedPatientId}/${row.date}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(statusPayload),
      });
    } catch (err) {
      console.error("Failed to update general fee status:", err);
    }
  };

  // confirm + delete from UI + localStorage
  const onDelete = (row) => {
    const ok = window.confirm(
      `Delete this appointment?\n\nPatient: ${row.name}\nID: ${row.id}\nDoctor: ${row.doctor}\nDate: ${row.date}  Time: ${row.time}`
    );
    if (!ok) return;

    // delete from UI
    setRows((prev) =>
      prev.filter(
        (x) => !isSameAppointment(x, row)
      )
    );
  };

  const clearAll = () => {
    setDoctorFilter("All");
    setStatusFilter("All");
    setBookingViaFilter("All");
    setDateFilter("");
    setTimeFilter("");
    setQuery("");
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        <h1 className="text-2xl font-bold text-gray-900">List Appointments</h1>

        {/* Top controls */}
        <div className="mt-4 flex items-center justify-between">
          {/* Search + filter */}
          <div className="flex items-center gap-3">
            <div className="relative w-[260px]">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Patient..."
                className="w-full rounded-lg border-[0.5px] border-[#1D242E] bg-[#E3EBF3] px-3 py-2 pr-10 text-sm outline-none placeholder:text-gray-500 focus:border-gray-300"
              />
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            </div>

            <button
              className="grid h-9 w-9 place-items-center rounded-md hover:bg-gray-50 cursor-pointer"
              title="Filter"
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter className="h-5 w-5 text-gray-700" />
            </button>
          </div>

          {/* New Appointment */}
          <button
            onClick={onNewAppointment}
            className="inline-flex items-center gap-2 rounded-lg bg-[#53B4E4] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={3.5} />
            New Appointment
          </button>
        </div>

        {/* Filter row */}
        {showFilters && (
          <div className="mt-3 flex flex-wrap items-end gap-4">
            {/* Doctor */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Doctor</span>
              <select
                value={doctorFilter}
                onChange={(e) => {
                  setDoctorFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[200px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {DOCTORS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Date</span>
              <input
                 placeholder="2026-03-26"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-[190px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none placeholder:text-gray-400"
              />
            </div>

            {/* Time */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Time</span>
              <input
                placeholder="09.00"
                value={timeFilter}
                onChange={(e) => {
                  setTimeFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-[150px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none placeholder:text-gray-400"
              />
            </div>

            {/* Status */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[160px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Booked Via */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Booked Via</span>
              <select
                value={bookingViaFilter}
                onChange={(e) => {
                  setBookingViaFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[160px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {BOOKING_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* Clear */}
            <button
              onClick={clearAll}
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}


        {/* Table card */}
        <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
          {/* header row */}
          <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
            <div className="grid grid-cols-[60px_120px_1.5fr_1.5fr_1.3fr_90px_100px_90px_90px] gap-4 text-base font-semibold text-gray-800">
              <div>No</div>
              <div>Patient ID</div>
              <div>Patient Name</div>
              <div>Doctor Name</div>
              <div>Date</div>
              <div>Time</div>
              <div className="text-center">Arrived/Not</div>
              <div className="text-center">Status</div>
              <div className="text-center"></div>
            </div>
          </div>

          {/* rows */}
          <div className="px-4 pb-4">
            <div className="mt-2 space-y-2">
              {pagedRows.map((r) => (
                <div
                  key={r.uid ?? `${r.no}-${r.id}-${r.time}-${r.date}`}
                  className="grid grid-cols-[60px_120px_1.5fr_1.5fr_1.3fr_90px_100px_90px_90px] gap-4 items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <div>{r.no}</div>
                  <div>{r.id}</div>
                  <div>{r.name}</div>
                  <div>{r.doctor}</div>
                  <div>{r.date}</div>
                  <div>{r.time}</div>
                  <div className="flex justify-center">
                    <button
                      onClick={() => onToggleArrived(r)}
                      disabled={r.bookingVia === "Walk-in"}
                      className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition cursor-pointer ${
                        r.bookingVia === "Walk-in" || r.arrived
                          ? "border-[#53B4E4] bg-[#53B4E4] cursor-default"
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

                  <div>
                    <span
                      className={`inline-flex min-w-[86px] justify-center rounded-full px-3 py-1 text-[11px] font-medium ${
                        STATUS_STYLES[r.status] || "bg-gray-200 text-gray-800"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-3">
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

              {pagedRows.length === 0 && (
                <div className="py-10 text-center text-sm text-gray-500">
                  No appointments found.
                </div>
              )}
            </div>

            {/* pagination */}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                title="Previous"
                disabled={safePage === 1}
              >
                <ChevronLeft className="h-4 w-4 text-gray-600" />
              </button>

              <div className="relative">
                <button
                  className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                  onClick={() => setShowPageDropdown((prev) => !prev)}
                >
                  Page {String(safePage).padStart(2, "0")}
                  <ChevronDown className="h-4 w-4 text-gray-600" />
                </button>
                {showPageDropdown && (
                  <div className="absolute right-0 bottom-full mb-1 w-28 rounded-md border border-gray-200 bg-white py-1 shadow-lg z-10 max-h-48 overflow-y-auto">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          setPage(p);
                          setShowPageDropdown(false);
                        }}
                        className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 cursor-pointer ${
                          safePage === p ? "bg-gray-50 font-semibold text-[#53B4E4]" : "text-gray-700"
                        }`}
                      >
                        Page {String(p).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                title="Next"
                disabled={safePage === totalPages}
              >
                <ChevronRight className="h-4 w-4 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="relative w-full max-w-lg rounded-xl bg-white shadow-xl p-6">
            <button
              onClick={() => setEditingRow(null)}
              className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 cursor-pointer"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-gray-900 mb-4">Edit Appointment</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID</label>
                <input
                  value={editingRow.id}
                  disabled
                  className="w-full h-10 rounded-md border border-gray-200 bg-gray-100 px-3 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
                <input
                  value={editingRow.name}
                  disabled
                  className="w-full h-10 rounded-md border border-gray-200 bg-gray-100 px-3 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Doctor *</label>
                <select
                  value={editForm.doctor}
                  onChange={(e) => handleEditChange("doctor", e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-200 bg-white px-3"
                >
                  {DOCTORS.filter(d => d !== "All").map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={editForm.date}
                  onChange={(e) => handleEditChange("date", e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-200 bg-white px-3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Time *</label>
                <input
                  type="time"
                  value={editForm.time}
                  onChange={(e) => handleEditChange("time", e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-200 bg-white px-3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                <select
                  value={editForm.status}
                  onChange={(e) => handleEditChange("status", e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-200 bg-white px-3"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Booking Via *</label>
                <select
                  value={editForm.bookingVia}
                  onChange={(e) => handleEditChange("bookingVia", e.target.value)}
                  className="w-full h-10 rounded-md border border-gray-200 bg-white px-3"
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Phone Call">Phone Call</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingRow(null)}
                className="h-9 px-5 rounded-lg border border-gray-400 text-gray-700 font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                className="h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 cursor-pointer"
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
