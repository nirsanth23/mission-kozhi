import React, { useMemo, useState, useEffect } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { useNavigate, useLocation } from "react-router-dom";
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
  Calendar,
} from "lucide-react";
import Swal from "sweetalert2";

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
  // Use the number as-is to match backend's non-padded sequential ID
  return `HMS${match[1]}`;
};

// Removed normalizeRows helper as it was only used for mock data

const isSameAppointment = (a, b) =>
  normalizePatientId(a.id) === normalizePatientId(b.id) &&
  String(a.date) === String(b.date) &&
  String(a.time) === String(b.time);

// Mock data removed

export default function Appointments() {
  // This page lists all booked appointments and allows managing their arrival and status.
  const navigate = useNavigate();

  // Load saved + default rows
  // Load rows from database
  const [rows, setRows] = useState([]);

  // Fetch all appointments from the database when the page loads.
  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await fetch("/api/appointments/all", {
          headers: getAuthHeaders()
        });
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
          status: app.status,
          patientNic: app.patient?.nic // Ensure we have NIC for updates
        }));
        
        // Reverse so newest DB entries are first
        setRows(mapped.reverse());
      } catch (err) {
        console.error("Error fetching appointments:", err);
      }
    };
    fetchAppointments();

    const fetchDoctors = async () => {
      try {
        const res = await fetch("/api/doctors", {
          headers: getAuthHeaders()
        });
        if (res.ok) {
          const data = await res.json();
          setAllDoctors(data);
        }
      } catch (err) {
        console.error("Error fetching doctors:", err);
      }
    };
    fetchDoctors();
  }, []);

  const location = useLocation();

  // Pick up edit request from Dashboard
  useEffect(() => {
    if (location.state?.editRow && rows.length > 0) {
      // Find the actual row in our current loaded rows to ensure consistency
      const rowToEdit = rows.find(r => r.uid === location.state.editRow.dbId);
      if (rowToEdit) {
        onEdit(rowToEdit);
        // Clear state so it doesn't reopen on refresh
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, rows]);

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
  const [allDoctors, setAllDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [showDoctorFilter, setShowDoctorFilter] = useState(false);
  const [editDoctorSearch, setEditDoctorSearch] = useState("");
  const [showEditDocs, setShowEditDocs] = useState(false);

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
    setEditDoctorSearch(row.doctor);
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  // Save edits (like changing date/time) to an existing appointment.
  const saveEdit = async () => {
    if (!editForm.doctor || !editForm.date || !editForm.time || !editForm.status) {
      alert("Please fill all required fields.");
      return;
    }

    // Find the doctor object to send to backend
    const selectedDoctor = allDoctors.find(d => d.name === editForm.doctor);

    const payload = {
      id: editingRow.uid,
      appointmentNo: editingRow.no,
      appointmentDate: editForm.date,
      appointmentTime: editForm.time.replace(":", "."),
      status: editForm.status,
      bookingType: editForm.bookingVia,
      doctor: selectedDoctor ? { id: selectedDoctor.id } : null,
      // patient is retrieved by NIC on backend from the existing record's patient.nic
      patient: { nic: editingRow.patientNic || rows.find(r => r.uid === editingRow.uid)?.patientNic } 
    };
    
    // In case patientNic is missing in the row object, we might need a fallback.
    // Let's ensure our row mapping includes patientNic.

    try {
      const res = await fetch(`/api/appointments/${editingRow.uid}`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updatedApp = await res.json();
        setRows((prev) =>
          prev.map((r) =>
            r.uid === editingRow.uid
              ? {
                  ...r,
                  doctor: updatedApp.doctor?.name || editForm.doctor,
                  date: updatedApp.appointmentDate,
                  time: updatedApp.appointmentTime ? updatedApp.appointmentTime.replace(":", ".") : "",
                  status: updatedApp.status,
                  bookingVia: updatedApp.bookingType,
                  arrived: editForm.bookingVia === "Walk-in" ? true : r.arrived,
                }
              : r
          )
        );

        // Sync General Fee status based on bookingVia
        const newStatus = editForm.bookingVia === "Walk-in" ? "Paid" : "Pending";
        try {
          const normalizedId = normalizePatientId(editingRow.id);
          await fetch(`/api/generalfee/status/${normalizedId}/${editForm.date}`, {
            method: "PATCH",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json",
            },
            body: JSON.stringify(newStatus),
          });
        } catch (e) {
          console.error("Failed to sync general fee status:", e);
        }

        setEditingRow(null);
      } else {
        alert("Failed to update appointment in database.");
      }
    } catch (err) {
      console.error("Error updating appointment:", err);
      alert("An error occurred.");
    }
  };

  // Toggle arrived status for phone appointments
  // Toggle if a patient has arrived at the hospital. 
  // Phone bookings automatically become "Walk-in" and bill becomes "Paid" when checked.
  const onToggleArrived = async (row) => {
    if (row.bookingVia === "Walk-in") return; // Walk-in always arrived

    const newArrivedStatus = !row.arrived;

    // Persist to backend if this appointment has a backend UID
    if (row.uid) {
      try {
        const res = await fetch(`/api/appointments/${row.uid}/arrived`, {
          method: "PATCH",
          headers: {
            ...getAuthHeaders(),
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
          return { 
            ...r, 
            arrived: newArrivedStatus,
            bookingVia: newArrivedStatus ? "Walk-in" : r.bookingVia 
          };
        }
        return r;
      })
    );

    // Update general fee status based on arrival checkbox via API
    try {
      const statusPayload = newArrivedStatus ? "Paid" : "Pending";
      const normalizedPatientId = normalizePatientId(row.id);
      await fetch(`/api/generalfee/status/${normalizedPatientId}/${row.date}`, {
        method: "PATCH",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(statusPayload),
      });
    } catch (err) {
      console.error("Failed to update general fee status:", err);
    }
  };

  // confirm + delete from UI + database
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
      if (row.uid) {
        try {
          const res = await fetch(`/api/appointments/${row.uid}`, {
            method: "DELETE",
            headers: getAuthHeaders()
          });
          
          if (res.ok) {
            // Also delete the corresponding General Fee entry
            try {
              const normalizedId = normalizePatientId(row.id);
              await fetch(`/api/generalfee/by-patient/${normalizedId}/${row.date}`, {
                method: "DELETE",
                headers: getAuthHeaders()
              });
            } catch (e) {
              console.error("Failed to delete general fee:", e);
            }

            Swal.fire({
              title: "Deleted!",
              text: "Appointment has been removed.",
              icon: "success",
              timer: 1500,
              showConfirmButton: false,
            });
            setRows((prev) => prev.filter((x) => x.uid !== row.uid));
          } else {
            Swal.fire("Error", "Failed to delete appointment from database.", "error");
          }
        } catch (err) {
          console.error("Error deleting appointment:", err);
          Swal.fire("Error", "An unexpected error occurred.", "error");
        }
      } else {
        // Just remove from UI if no UID
        setRows((prev) => prev.filter((x) => x.no !== row.no || x.id !== row.id));
      }
    }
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
            <div className="flex flex-col gap-1 relative">
              <span className="text-[12px] font-medium text-gray-700">Doctor</span>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search doctor"
                  value={doctorFilter === "All" ? doctorSearch : doctorFilter}
                  onFocus={() => {
                    if (doctorSearch) setShowDoctorFilter(true);
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDoctorSearch(val);
                    setDoctorFilter("All");
                    setShowDoctorFilter(val.length > 0);
                    setPage(1);
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowDoctorFilter(false), 200);
                  }}
                  className="h-9 min-w-[200px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
                />
                
                {showDoctorFilter && doctorSearch && (
                  <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto rounded-md border border-gray-100 bg-white shadow-lg">
                    <div
                      onMouseDown={() => {
                        setDoctorFilter("All");
                        setDoctorSearch("");
                        setShowDoctorFilter(false);
                      }}
                      className="cursor-pointer px-3 py-2 text-sm text-gray-700 hover:bg-blue-50"
                    >
                      All
                    </div>
                    {allDoctors
                      .filter(d => d.name.toLowerCase().includes(doctorSearch.toLowerCase()))
                      .map((d) => (
                        <div
                          key={d.id}
                          onMouseDown={() => {
                            setDoctorFilter(d.name);
                            setDoctorSearch(""); // Clear search
                            setShowDoctorFilter(false);
                          }}
                          className="cursor-pointer px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 border-b border-gray-50 last:border-0"
                        >
                          <div className="font-semibold">{d.name}</div>
                          <div className="text-xs text-gray-500">{d.specialization || "General OPD"}</div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Date */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Date</span>
              <div className="relative">
                <input
                  type="date"
                  id="dateFilterInput"
                  placeholder="2026-03-26"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(1);
                  }}
                  className="no-native-picker h-9 w-[190px] rounded-lg border border-gray-200 bg-white px-3 pr-10 text-sm text-gray-700 outline-none placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => document.getElementById("dateFilterInput")?.showPicker?.()}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                  title="Pick date"
                >
                  <Calendar size={18} />
                </button>
              </div>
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
                <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Date *</label>
                <input
                  type="date"
                  value={editForm.date}
                  onChange={(e) => handleEditChange("date", e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] focus:ring-2 focus:ring-[#53B4E4]/10 transition outline-none font-semibold text-gray-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Time *</label>
                  <input
                    type="time"
                    value={editForm.time}
                    onChange={(e) => handleEditChange("time", e.target.value)}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] focus:ring-2 focus:ring-[#53B4E4]/10 transition outline-none font-semibold text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-800 uppercase tracking-wider mb-1.5 ml-1">Booking Via *</label>
                  <select
                    value={editForm.bookingVia}
                    onChange={(e) => handleEditChange("bookingVia", e.target.value)}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] transition outline-none font-semibold text-gray-700"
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
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-[#53B4E4] transition outline-none font-semibold text-gray-700"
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


