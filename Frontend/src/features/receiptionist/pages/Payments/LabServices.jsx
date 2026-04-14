import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Filter,
  Eye,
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
    } catch {
      // Ignore storage errors (e.g., quota exceeded)
    }
  }, [rows]);

  // Optional filters
  const [serviceFilter, setServiceFilter] = useState("All");
  const [labFilter, setLabFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [selectedDetail, setSelectedDetail] = useState(null);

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

  const saveEdit = () => {
    if (!editForm.status) {
      alert("Please select a status.");
      return;
    }

    const updatedRow = {
      ...editingRow,
      status: editForm.status,
      totalAmount: Number(editForm.totalAmount) || 0,
    };

    setRows((prev) =>
      prev.map((r) => (r.invoiceId === editingRow.invoiceId ? updatedRow : r))
    );

    setEditingRow(null);
  };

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
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}


        <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
          <div className="overflow-x-auto">
            <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
              <div className="grid grid-cols-[110px_120px_1.2fr_1.4fr_1.2fr_90px_120px_110px_100px] text-base font-semibold text-gray-800">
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
                    className="grid grid-cols-[110px_120px_1.2fr_1.4fr_1.2fr_90px_120px_110px_100px] items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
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

                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setSelectedDetail(r)}
                        className="text-[#3D56A9] hover:opacity-80 cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>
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

      {/* Details Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="relative w-full max-w-md max-h-[85vh] overflow-y-auto rounded-xl bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                Payment Details
              </h2>
              <button
                onClick={() => setSelectedDetail(null)}
                className="text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-4">
              {/* Invoice Info */}
              <div className="mb-4 rounded-lg bg-gray-50 p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-600">Invoice ID</p>
                    <p className="font-semibold text-gray-900">{selectedDetail.invoiceId}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Date</p>
                    <p className="font-semibold text-gray-900">{selectedDetail.date}</p>
                  </div>
                </div>
              </div>

              {/* Patient Info */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Patient Information</h3>
                <div className="rounded-lg bg-gray-50 px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Patient ID</span>
                    <span className="text-sm font-semibold text-gray-900">{selectedDetail.patientId || "-"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Patient Name</span>
                    <span className="text-sm font-semibold text-gray-900">{selectedDetail.patientName}</span>
                  </div>
                </div>
              </div>

              {/* Service Details */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Service Details</h3>
                <div className="space-y-3">
                  {(() => {
                    // Parse services from serviceType (split by /)
                    const services = selectedDetail.serviceType.split('/').map(s => s.trim());
                    const amountPerService = selectedDetail.totalAmount / services.length;
                    
                    // Mock data for doctors and personnel based on service type
                    const getServiceDetails = (service) => {
                      // Determine if it's a lab test (by lab technician) or service (by nurse)
                      const labTestKeywords = ['test', 'Test', 'scan', 'Scan', 'X-Ray', 'x-ray'];
                      const isLabTest = labTestKeywords.some(keyword => service.includes(keyword));
                      
                      const department = isLabTest 
                        ? (service.toLowerCase().includes('x-ray') || service.toLowerCase().includes('scan') ? 'Radiology' : 'Clinical Lab')
                        : 'OPD';
                      
                      const doctors = ['Dr. Thirumaran', 'Dr. Geetha', 'Dr. Vijay', 'Dr. Rukumani'];
                      const labTechs = ['Ramesh', 'Priya', 'Kumar'];
                      const nurses = ['Anjali', 'Meena', 'Kavya', 'Radha'];
                      
                      return {
                        service,
                        department,
                        doctor: doctors[Math.floor(Math.random() * doctors.length)],
                        personnel: isLabTest 
                          ? labTechs[Math.floor(Math.random() * labTechs.length)]
                          : nurses[Math.floor(Math.random() * nurses.length)],
                        isLabTest
                      };
                    };
                    
                    return services.map((service, idx) => {
                      const details = getServiceDetails(service);
                      return (
                        <div key={idx} className="rounded-lg bg-gray-50 px-4 py-3 space-y-2.5">
                          <div>
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Service {idx + 1}</p>
                            <p className="text-sm font-bold text-gray-900">{details.service}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <p className="text-gray-500">Lab/Department</p>
                              <p className="font-semibold text-gray-800">{details.department}</p>
                            </div>
                            <div>
                              <p className="text-gray-500">Doctor</p>
                              <p className="font-semibold text-gray-800">{details.doctor}</p>
                            </div>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">
                              {details.isLabTest ? 'Lab Technician' : 'Nurse'}
                            </p>
                            <p className="text-sm font-semibold text-gray-800">{details.personnel}</p>
                          </div>
                          <div className="pt-2 mt-2 border-t border-gray-200">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-gray-600">Amount</span>
                              <span className="text-sm font-bold text-red-600">
                                Rs. {Number(amountPerService).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Payment Details */}
              <div className="mb-4">
                <h3 className="mb-3 font-semibold text-gray-900">Payment Information</h3>
                <div className="rounded-lg bg-gray-50 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">Total Amount</span>
                    <span className="text-xl font-bold text-red-600">
                      Rs. {Number(selectedDetail.totalAmount).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

            <h2 className="text-xl font-bold text-gray-900 mb-4">Edit Lab Service Payment</h2>
            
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                <input
                  value={editingRow.serviceType}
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
