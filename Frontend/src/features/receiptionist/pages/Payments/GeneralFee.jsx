import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Filter,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from "lucide-react";

const STATUS_STYLES = {
  Paid: "bg-[#53B4E4] text-white",
  Pending: "bg-[#E89929] text-white",
  Cancelled: "bg-[#D73F3F] text-white",
};

const INITIAL_ROWS = [
  {
    invoiceId: "INV18",
    patientId: "HMS18",
    patientName: "Nirsanth",
    doctorName: "Dr. Thirumaran",
    department: "General OPD",
    date: "2026-03-26",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV12",
    patientId: "HMS12",
    patientName: "Harikeshan",
    doctorName: "Dr. Geetha",
    department: "Neurology",
    date: "2026-01-18",
    totalAmount: 2000.0,
    status: "Paid",
  },
  {
    invoiceId: "INV09",
    patientId: "HMS09",
    patientName: "Krishnamoorthy",
    doctorName: "Dr. Vijay",
    department: "Cardiology",
    date: "2026-03-26",
    totalAmount: 3000.0,
    status: "Paid",
  },
  {
    invoiceId: "INV08",
    patientId: "HMS08",
    patientName: "Raveedramoorthy",
    doctorName: "Dr. Thirumaran",
    department: "General OPD",
    date: "2026-03-10",
    totalAmount: 2500.0,
    status: "Pending",
  },
  {
    invoiceId: "INV02",
    patientId: "HMS02",
    patientName: "Arulanantharasa",
    doctorName: "Dr. Vijay",
    department: "General OPD",
    date: "2026-01-18",
    totalAmount: 2750.0,
    status: "Pending",
  },
  {
    invoiceId: "INV238",
    patientId: "HMS238",
    patientName: "Nirukshith",
    doctorName: "Dr. Nirmal",
    department: "Cardiology",
    date: "2026-06-10",
    totalAmount: 2000.0,
    status: "Paid",
  },
  {
    invoiceId: "INV223",
    patientId: "HMS223",
    patientName: "Janakan",
    doctorName: "Dr. Thirumaran",
    department: "Neurology",
    date: "2026-03-26",
    totalAmount: 2500.0,
    status: "Pending",
  },
  {
    invoiceId: "INV167",
    patientId: "HMS167",
    patientName: "Vibhushan",
    doctorName: "Dr. Geetha",
    department: "Cardiology",
    date: "2026-04-19",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV129",
    patientId: "HMS129",
    patientName: "Sharanen",
    doctorName: "Dr. Thirumaran",
    department: "General OPD",
    date: "2026-02-09",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV48",
    patientId: "HMS48",
    patientName: "Ganeshan",
    doctorName: "Dr. Geetha",
    department: "General OPD",
    date: "2026-03-26",
    totalAmount: 2000.0,
    status: "Pending",
  },
];

const STORAGE_KEY = "general_fee_rows";

function normalizeDate(value) {
  if (!value) return value;
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Map patient names to patient IDs
const PATIENT_ID_MAP = {
  "Nirsanth": "HMS18",
  "Harikeshan": "HMS12",
  "Krishnamoorthy": "HMS09",
  "Raveedramoorthy": "HMS08",
  "Arulanantharasa": "HMS02",
  "Nirukshith": "HMS238",
  "Janakan": "HMS223",
  "Vibhushan": "HMS167",
  "Sharanen": "HMS129",
  "Ganeshan": "HMS48",
};

function normalizeRows(items) {
  if (!Array.isArray(items)) return [];

  return items.map((row) => ({
    ...row,
    invoiceId: String(row.invoiceId || "").replace(/^INV-/, "INV"),
    date: normalizeDate(row.date),
    patientId: row.patientId || PATIENT_ID_MAP[row.patientName] || "-",
  }));
}

export default function GeneralFee() {
  const [rows, setRows] = useState([]);

  const fetchFees = async () => {
    try {
      const response = await fetch("http://localhost:8080/api/generalfee");
      if (response.ok) {
        const data = await response.json();
        // Display newly added rows at the top
        setRows(normalizeRows(data).reverse());
      }
    } catch (err) {
      console.error("Failed to fetch general fees", err);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Filters
  const [doctorFilter, setDoctorFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showFilters, setShowFilters] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});

  const pageSize = 10;

  const DOCTORS = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.doctorName)))],
    [rows]
  );

  const DEPARTMENTS = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.department)))],
    [rows]
  );

  const STATUSES = ["All", "Paid", "Pending", "Cancelled"];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        [
          r.invoiceId,
          r.patientId,
          r.patientName,
          r.doctorName,
          r.department,
          r.date,
          r.totalAmount,
          r.status,
        ].some((v) => String(v).toLowerCase().includes(q));

      const matchesDoctor =
        doctorFilter === "All" || r.doctorName === doctorFilter;

      const matchesDepartment =
        departmentFilter === "All" || r.department === departmentFilter;

      const matchesStatus = statusFilter === "All" || r.status === statusFilter;

      const matchesDate =
        !dateFilter ||
        String(r.date).toLowerCase().includes(dateFilter.toLowerCase());

      return (
        matchesSearch &&
        matchesDoctor &&
        matchesDepartment &&
        matchesStatus &&
        matchesDate
      );
    });
  }, [rows, query, doctorFilter, departmentFilter, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const onEdit = (row) => {
    setEditingRow(row);
    setEditForm({
      status: row.status,
      totalAmount: row.totalAmount,
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const saveEdit = async () => {
    if (!editForm.status) {
      alert("Please select a status.");
      return;
    }

    const updatedRow = {
      ...editingRow,
      status: editForm.status,
      totalAmount: Number(editForm.totalAmount) || 0,
    };

    try {
      const response = await fetch(`http://localhost:8080/api/generalfee/${editingRow.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedRow),
      });

      if (response.ok) {
        const saved = await response.json();
        setRows((prev) =>
          prev.map((r) => (r.invoiceId === saved.invoiceId ? normalizeRows([saved])[0] : r))
        );
      }
    } catch (err) {
      console.error("Failed to update general fee:", err);
    }

    setEditingRow(null);
  };

  const onDelete = async (row) => {
    const ok = window.confirm(
      `Are you sure you want to delete invoice ${row.invoiceId}?`
    );
    if (!ok) return;

    try {
      const response = await fetch(`http://localhost:8080/api/generalfee/${row.invoiceId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setRows((prev) => prev.filter((r) => r.invoiceId !== row.invoiceId));
        setPage((p) => Math.max(1, p - (pagedRows.length === 1 ? 1 : 0)));
      }
    } catch (err) {
      console.error("Failed to delete general fee:", err);
    }
  };

  const clearAll = () => {
    setDoctorFilter("All");
    setDepartmentFilter("All");
    setStatusFilter("All");
    setDateFilter("");
    setQuery("");
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">List Payments</h1>

          <div className="flex items-center gap-3">
            <div className="relative w-[280px]">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search..."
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
        </div>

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

            {/* Department */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">Department</span>
              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[200px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {DEPARTMENTS.map((dep) => (
                  <option key={dep} value={dep}>
                    {dep}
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
                className="h-9 w-[220px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none placeholder:text-gray-400"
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

            {/* Clear */}
            <button
              onClick={clearAll}
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}


        <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
          <div className="overflow-x-auto">
            <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
              <div className="grid grid-cols-[120px_120px_1.2fr_1.2fr_1fr_100px_120px_110px_70px] text-base font-semibold text-gray-800">
                <div>Invoice ID</div>
                <div>Patient ID</div>
                <div>Patient Name</div>
                <div>Doctor Name</div>
                <div>Department</div>
                <div>Date</div>
                <div className="text-right">Total Amount</div>
                <div className="text-center">Status</div>
                <div className="text-center"></div>
              </div>
            </div>

            <div className="px-4 pb-4">
              <div className="mt-2 space-y-2">
                {pagedRows.map((r) => (
                  <div
                    key={`${r.invoiceId}-${r.patientName}`}
                    className="grid grid-cols-[120px_120px_1.2fr_1.2fr_1fr_100px_120px_110px_70px] items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <div>{r.invoiceId}</div>
                    <div>{r.patientId || "-"}</div>
                    <div>{r.patientName}</div>
                    <div>{r.doctorName}</div>
                    <div>{r.department}</div>
                    <div>{r.date}</div>

                    <div className="text-right">
                      {Number(r.totalAmount).toFixed(2)}
                    </div>

                    <div className="flex justify-center">
                      <span
                        className={`inline-flex min-w-[76px] justify-center rounded-full px-3 py-1 text-[11px] font-medium ${
                          STATUS_STYLES[r.status] ||
                          "bg-gray-200 text-gray-800"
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
                    No payments found.
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                  title="Previous"
                  disabled={safePage === 1}
                >
                  <ChevronLeft className="h-4 w-4 text-gray-600" />
                </button>

                <button
                  className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                  onClick={() => console.log("Page dropdown")}
                >
                  Page {String(safePage).padStart(2, "0")}
                  <ChevronDown className="h-4 w-4 text-gray-600" />
                </button>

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

        <div className="h-6" />
      </div>

      {/* Edit Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="relative w-full max-w-md rounded-xl bg-white shadow-xl p-6">
            <button
              onClick={() => setEditingRow(null)}
              className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 cursor-pointer"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-gray-900 mb-4">Edit Payment</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Invoice ID</label>
                <input
                  value={editingRow.invoiceId}
                  disabled
                  className="w-full h-10 rounded-md border border-gray-200 bg-gray-100 px-3 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
                <input
                  value={editingRow.patientName}
                  disabled
                  className="w-full h-10 rounded-md border border-gray-200 bg-gray-100 px-3 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount *</label>
                <input
                  type="number"
                  value={editForm.totalAmount}
                  onChange={(e) => handleEditChange("totalAmount", e.target.value)}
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
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Cancelled">Cancelled</option>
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
