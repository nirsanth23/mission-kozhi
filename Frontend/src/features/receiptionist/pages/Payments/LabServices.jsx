import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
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



export default function LabExtraServices() {
  // This page lists charges for Lab tests and other services (from nurses).
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // rows in state
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load all payment data for lab tests and miscellaneous nursing services.
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL || ''}/api/receptionist/payments/lab-services/outpatients`, {
        headers: {
          'Authorization': `Bearer ${JSON.parse(localStorage.getItem('hms_session') || '{}').token}`
        }
      });
      const data = response.data;
      
      const mappedData = data.map((item, index) => ({
        invoiceId: `INS${data.length - index}`,
        patientId: item.patientId || "-",
        patientName: item.patientName || "-",
        staffName: item.staffName || "-",
        serviceType: item.serviceType || "-",
        type: item.type, // NURSE or LAB
        date: item.serviceDate ? item.serviceDate.split('T')[0] : "-",
        totalAmount: item.totalPrice || 0,
        status: item.status === "Completed" || item.status === "PENDING" ? "Pending" : (item.status || "Pending"),
        doctorName: item.doctorName,
        labCategory: item.labCategory,
        details: item.details,
        quantity: item.quantity,
        id: item.id // Backend database ID
      }));
      
      setRows(mappedData);
    } catch (error) {
      console.error("Error fetching lab services:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // persist removed as we fetch from backend now

  // Optional filters
  const [serviceFilter, setServiceFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showFilters, setShowFilters] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [showPageDropdown, setShowPageDropdown] = useState(false);

  const pageSize = 10;

  const SERVICES = useMemo(
    () => ["All", ...Array.from(new Set(rows.map((r) => r.serviceType)))],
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
          r.date,
          r.totalAmount,
          r.status,
        ].some((v) => String(v).toLowerCase().includes(q));

      const matchesService =
        serviceFilter === "All" || r.serviceType === serviceFilter;



      const matchesStatus = statusFilter === "All" || r.status === statusFilter;

      return matchesSearch && matchesService && matchesStatus;
    });
  }, [rows, query, serviceFilter, statusFilter]);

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

  // Update a payment's status or amount in the database.
  const saveEdit = async () => {
    if (!editForm.status) {
      alert("Please select a status.");
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL || ''}/api/receptionist/payments/lab-services/update`, {
        id: editingRow.id,
        type: editingRow.type,
        amount: Number(editForm.totalAmount) || 0,
        status: editForm.status
      }, {
        headers: {
          'Authorization': `Bearer ${JSON.parse(localStorage.getItem('hms_session') || '{}').token}`
        }
      });

      await fetchData();
      setEditingRow(null);
      alert("Changes saved successfully!");
    } catch (error) {
      console.error("Error saving changes:", error);
      alert("Failed to save changes. Please try again.");
    }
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
                Service/Test Type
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
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#53B4E4] border-t-transparent"></div>
              <p className="mt-4 text-sm text-gray-500 font-medium">Fetching payment records...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
            <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
              <div className="grid grid-cols-[110px_120px_1.5fr_2fr_100px_140px_130px_80px] text-base font-semibold text-gray-800">
                <div>Invoice ID</div>
                <div>Patient ID</div>
                <div>Patient Name</div>
                <div className="pr-8">Service/Test Type</div>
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
                    className="grid grid-cols-[110px_120px_1.5fr_2fr_100px_140px_130px_80px] items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <div>{r.invoiceId}</div>
                    <div>{r.patientId || "-"}</div>
                    <div>{r.patientName}</div>
                    <div className="truncate pr-8" title={r.serviceType.replace(/\s?\(\d+(\.\d+)?\)/g, '')}>
                      {r.serviceType.replace(/\s?\(\d+(\.\d+)?\)/g, '')}
                    </div>
                    <div>{r.date}</div>

                    <div className="text-right">
                      {Number(r.totalAmount).toFixed(2)}
                    </div>

                    <div className="flex justify-center">
                      <span
                        className={`inline-flex min-w-[76px] justify-center rounded-full px-3 py-1 text-[11px] font-medium ${
                          STATUS_STYLES[r.status] ||
                          "bg-[#E89929] text-white"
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
          )}
        </div>

        <div className="h-6" />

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
                    // Split by " | " or legacy " / "
                    const services = selectedDetail.serviceType.split(/ [|/] /).filter(Boolean).map(s => s.trim());
                    
                    return services.map((serviceStr, idx) => {
                      // Try to parse name and price from: "Name (Price)"
                      const match = serviceStr.match(/(.*?)\s?\((\d+(\.\d+)?)\)$/);
                      const serviceName = match ? match[1] : serviceStr;
                      const unitPrice = match ? parseFloat(match[2]) : (selectedDetail.totalAmount / (services.length || 1));
                      
                      // Calculate quantity multiplier
                      const sumOfUnitPrices = services.reduce((acc, s) => {
                        const m = s.match(/(.*?)\s?\((\d+(\.\d+)?)\)$/);
                        return acc + (m ? parseFloat(m[2]) : 0);
                      }, 0);
                      const qtyMultiplier = sumOfUnitPrices > 0 ? (selectedDetail.totalAmount / sumOfUnitPrices) : 1;
                      const displayPrice = unitPrice * qtyMultiplier;

                      return (
                        <div key={idx} className="rounded-lg bg-gray-50 px-4 py-3 space-y-2.5">
                          <div>
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                              {selectedDetail.type === "LAB" ? "Test Details" : `Service ${idx + 1}`}
                            </p>
                            <p className="text-sm font-bold text-gray-900">{serviceName}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <p className="text-gray-500">Department</p>
                              <p className="font-semibold text-gray-800">
                                {selectedDetail.type === "LAB" ? "Laboratory" : "Nursing Service"}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500">
                                {selectedDetail.type === "LAB" ? "Technician" : "Nurse"}
                              </p>
                              <p className="font-semibold text-gray-800">{selectedDetail.staffName}</p>
                            </div>
                            {selectedDetail.type === "LAB" && (
                              <>
                                <div>
                                  <p className="text-gray-500">Lab Category</p>
                                  <p className="font-semibold text-gray-800">{selectedDetail.labCategory || "-"}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500">Requesting Doctor</p>
                                  <p className="font-semibold text-gray-800">{selectedDetail.doctorName || "-"}</p>
                                </div>
                              </>
                            )}
                          </div>
                          <div className="pt-2 mt-2 border-t border-gray-200">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-gray-600">Amount</span>
                              <span className="text-sm font-bold text-red-600">
                                Rs. {displayPrice.toFixed(2)}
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Service/Test Type</label>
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
    </div>
  );
}
