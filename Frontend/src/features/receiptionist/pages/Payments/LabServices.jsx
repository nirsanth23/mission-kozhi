import React, { useEffect, useMemo, useState } from "react";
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
    serviceType: "Blood test",
    labDepartment: "Clinical Lab",
    date: "2025-12-26",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV12",
    patientId: "HMS12",
    patientName: "Harikeshan",
    serviceType: "Injection/X-Ray Scan",
    labDepartment: "OPD/Radiology",
    date: "2025-12-26",
    totalAmount: 5500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV09",
    patientId: "HMS09",
    patientName: "Krishnamoorthy",
    serviceType: "Dressing",
    labDepartment: "OPD",
    date: "2025-12-26",
    totalAmount: 3000.0,
    status: "Paid",
  },
  {
    invoiceId: "INV08",
    patientId: "HMS08",
    patientName: "Raveedramoorthy",
    serviceType: "Blood test",
    labDepartment: "Clinical Lab",
    date: "2025-12-26",
    totalAmount: 2500.0,
    status: "Pending",
  },
  {
    invoiceId: "INV02",
    patientId: "HMS02",
    patientName: "Arulanantharasa",
    serviceType: "Urine test",
    labDepartment: "Clinical Lab",
    date: "2025-12-26",
    totalAmount: 2750.0,
    status: "Pending",
  },
  {
    invoiceId: "INV238",
    patientId: "HMS238",
    patientName: "Nirukshith",
    serviceType: "X-Ray Scan",
    labDepartment: "Radiology",
    date: "2025-12-26",
    totalAmount: 2000.0,
    status: "Paid",
  },
  {
    invoiceId: "INV223",
    patientId: "HMS223",
    patientName: "Janakan",
    serviceType: "Injection",
    labDepartment: "OPD",
    date: "2025-12-26",
    totalAmount: 2500.0,
    status: "Pending",
  },
  {
    invoiceId: "INV167",
    patientId: "HMS167",
    patientName: "Vibhushan",
    serviceType: "Blood test",
    labDepartment: "Clinical Lab",
    date: "2025-12-26",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV129",
    patientId: "HMS129",
    patientName: "Sharanen",
    serviceType: "X-Ray Scan",
    labDepartment: "Radiology",
    date: "2025-12-26",
    totalAmount: 2500.0,
    status: "Paid",
  },
  {
    invoiceId: "INV48",
    patientId: "HMS48",
    patientName: "Ganeshan",
    serviceType: "Injection",
    labDepartment: "OPD",
    date: "2025-12-26",
    totalAmount: 2000.0,
    status: "Pending",
  },
];

const STORAGE_KEY = "lab_extra_services_rows";

const normalizeDate = (value) => {
  if (!value) return value;
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const dotMatch = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (dotMatch) {
    const [, d, m, y] = dotMatch;
    return `${y}-${m}-${d}`;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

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

const normalizeRows = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map((row) => ({
    ...row,
    invoiceId: String(row.invoiceId || "").replace(/^INV-/, "INV"),
    date: normalizeDate(row.date),
    patientId: row.patientId || PATIENT_ID_MAP[row.patientName] || "-",
  }));
};

export default function LabExtraServices() {
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // rows in state (loaded from localStorage)
  const [rows, setRows] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? normalizeRows(JSON.parse(saved)) : normalizeRows(INITIAL_ROWS);
    } catch {
      return normalizeRows(INITIAL_ROWS);
    }
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setRows((prev) => normalizeRows(prev));
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // persist rows
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch {}
  }, [rows]);

  // receive new row from AddLabServices.jsx
  useEffect(() => {
    const newPayment = location.state?.newPayment;
    if (!newPayment) return;

    const normalized = {
      invoiceId: newPayment.invoiceId,
      patientName: newPayment.patientName,
      serviceType: newPayment.serviceType || "Others",
      labDepartment: newPayment.labDepartment || "-",
      date: normalizeDate(newPayment.date),
      totalAmount: Number(newPayment.totalAmount || 0),
      status: newPayment.status || "Pending",
    };

    setRows((prev) => {
      const exists = prev.some((r) => r.invoiceId === normalized.invoiceId);
      if (exists) return prev;
      return [normalized, ...prev];
    });

    setPage(1);

    // clear state so refresh/back won't re-add again
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  // Optional filters
  const [serviceFilter, setServiceFilter] = useState("All");
  const [labFilter, setLabFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const pageSize = 10;

  const SERVICES = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.serviceType)))],
    [rows]
  );
  const LABS = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.labDepartment)))],
    [rows]
  );
  const STATUSES = ["All", "Paid", "Pending"];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        [
          r.invoiceId,
          r.patientId,
          r.patientName,
          r.serviceType,
          r.labDepartment,
          r.date,
          r.totalAmount,
          r.status,
        ].some((v) => String(v).toLowerCase().includes(q));

      const matchesService =
        serviceFilter === "All" || r.serviceType === serviceFilter;

      const matchesLab = labFilter === "All" || r.labDepartment === labFilter;

      const matchesStatus = statusFilter === "All" || r.status === statusFilter;

      return matchesSearch && matchesService && matchesLab && matchesStatus;
    });
  }, [rows, query, serviceFilter, labFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const onAddPayment = () => navigate("/payments/lab-services/add");
  const onEdit = (row) => console.log("Edit", row);

  const onDelete = (row) => {
    const ok = window.confirm(
      `Delete this payment?\n\nInvoice: ${row.invoiceId}\nPatient: ${row.patientName}`
    );
    if (!ok) return;

    setRows((prev) => prev.filter((x) => x.invoiceId !== row.invoiceId));
    setPage((p) => Math.max(1, p - (pagedRows.length === 1 ? 1 : 0)));
  };

  const clearAll = () => {
    setQuery("");
    setServiceFilter("All");
    setLabFilter("All");
    setStatusFilter("All");
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        <h1 className="text-2xl font-bold text-gray-900">List Payments</h1>

        <div className="mt-4 flex items-center justify-between">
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
              className="grid h-9 w-9 place-items-center rounded-md hover:bg-gray-50"
              title="Filter"
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter className="h-5 w-5 text-gray-700" />
            </button>
          </div>

          <button
            onClick={onAddPayment}
            className="inline-flex items-center gap-2 rounded-lg bg-[#53B4E4] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95"
          >
            <Plus className="h-4 w-4" strokeWidth={3.5} />
            Add Payment
          </button>
        </div>

        {showFilters && (
          <div className="mt-3 flex flex-wrap items-end gap-4">
            {/* Service Type */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">
                Service Type
              </span>
              <select
                value={serviceFilter}
                onChange={(e) => {
                  setServiceFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[200px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {SERVICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Lab/Department */}
            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-gray-700">
                Lab/Department
              </span>
              <select
                value={labFilter}
                onChange={(e) => {
                  setLabFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 min-w-[200px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
              >
                {LABS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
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
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Clear */}
            <button
              onClick={clearAll}
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50"
            >
              Clear
            </button>
          </div>
        )}


        <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
          <div className="overflow-x-auto">
            <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
              <div className="grid grid-cols-[110px_120px_1.2fr_1.4fr_1.2fr_90px_120px_110px_70px] text-base font-semibold text-gray-800">
                <div>Invoice ID</div>
                <div>Patient ID</div>
                <div>Patient Name</div>
                <div>Service Type</div>
                <div>Lab/Department</div>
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
                    className="grid grid-cols-[110px_120px_1.2fr_1.4fr_1.2fr_90px_120px_110px_70px] items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <div>{r.invoiceId}</div>
                    <div>{r.patientId || "-"}</div>
                    <div>{r.patientName}</div>
                    <div>{r.serviceType}</div>
                    <div>{r.labDepartment}</div>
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
                        className="text-[#E4A812] hover:opacity-80"
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => onDelete(r)}
                        className="text-[#C40E0E] hover:opacity-80"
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
                  className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50"
                  title="Previous"
                  disabled={safePage === 1}
                >
                  <ChevronLeft className="h-4 w-4 text-gray-600" />
                </button>

                <button
                  className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => console.log("Page dropdown")}
                >
                  Page {String(safePage).padStart(2, "0")}
                  <ChevronDown className="h-4 w-4 text-gray-600" />
                </button>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50"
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
    </div>
  );
}
