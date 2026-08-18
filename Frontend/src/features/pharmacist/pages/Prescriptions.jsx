import React, { useMemo, useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Inbox,
  ChevronLeft,
  ChevronRight,
  Search,
  Filter,
  AlertCircle,
  TrendingUp,
  Download
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { getPrescriptionRows, derivePriority } from "../utils/prescriptionViewModels.js";
import { calculatePrescriptionBill } from "../utils/prescriptionBilling.js";
import customSwal from "../../../utils/customSwal.js";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";

function normalizeStatus(value) {
  if (!value || typeof value !== "string") return "";
  return value.trim().toUpperCase().replace(/[_-]+/g, " ");
}

function formatOverviewDate(reference = new Date()) {
  if (Number.isNaN(reference.getTime())) return "-";
  return reference.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
  });
}

function getRowDate(row) {
  const val = row.dispensedAt || row.queuedAt;
  if (val) {
    const parsed = new Date(val);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (row.date && /^\d{2}\/\d{2}\/\d{4}$/.test(row.date)) {
    const [day, month, year] = row.date.split("/").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (row.dt && row.dt !== '-') {
    const parsed = new Date(row.dt);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
}

export default function Prescriptions() {
  const { pendingPrescriptions, patientHistory, cancelPrescription } = usePrescription();
  const { medicines } = useMedicines();
  const [searchParams, setSearchParams] = useSearchParams();

  // Internal Filter & Search States
  const [searchTerm, setSearchTerm] = useState("");

  // Ensure default tab is pending on initial mount
  useEffect(() => {
    if (!searchParams.get("tab")) {
      setTab("pending");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [selectedPriority, setSelectedPriority] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [selectedPayment, setSelectedPayment] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [cancelTarget, setCancelTarget] = useState(null);

  const overduePrescriptions = useMemo(() => {
    const now = new Date();
    return pendingPrescriptions.filter(p => {
      if (!p.queuedAt) return false;
      const timeDiff = now - new Date(p.queuedAt);
      return timeDiff > 24 * 60 * 60 * 1000;
    });
  }, [pendingPrescriptions]);

  const handleCancelOverdue = (p) => {
    setCancelTarget(p);
  };

  const confirmCancelAction = async () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setCancelTarget(null);
    try {
      await cancelPrescription(target.dbId, "Cancelled due to being overdue for more than 24 hours");
      await customSwal.success("Prescription Cancelled", "Prescription has been cancelled.");
    } catch (err) {
      console.error(err);
      customSwal.error("Cancellation Failed", "Failed to cancel the prescription.");
    }
  };

  // Status Tab selection configuration
  const activeTab = searchParams.get("tab") || "pending";

  const setTab = (tab) => {
    if (tab === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
    setCurrentPage(1);
  };

  // Resolve all datasets into standard view-models
  const allPendingRows = useMemo(
    () => {
      const rows = getPrescriptionRows("pending", pendingPrescriptions, patientHistory, medicines)
        .filter((row) => !normalizeStatus(row.status).includes("CANCEL") && !Boolean(row.deleted) && !normalizeStatus(row.status).includes("DISPENSED") && !normalizeStatus(row.status).includes("FINISHED"));
      return rows.slice().sort((a, b) => {
        const priorityOrder = { CRITICAL: 1, EMERGENCY: 1, URGENT: 2, HIGH: 2, ROUTINE: 3 };
        const pA = priorityOrder[a.priority] || 3;
        const pB = priorityOrder[b.priority] || 3;
        if (pA !== pB) return pA - pB;
        // FIFO order: prescribed earliest first at the top
        return getRowDate(a) - getRowDate(b);
      });
    },
    [pendingPrescriptions, patientHistory, medicines]
  );

  const allFinishedRows = useMemo(
    () => {
      const rows = getPrescriptionRows("finished", pendingPrescriptions, patientHistory, medicines)
        .filter((row) => !normalizeStatus(row.status).includes("CANCEL") && !Boolean(row.deleted) && (normalizeStatus(row.status).includes("DISPENSED") || normalizeStatus(row.status).includes("FINISHED") || normalizeStatus(row.status).includes("COMPLETE")));
      return rows.slice().sort((a, b) => getRowDate(b) - getRowDate(a));
    },
    [pendingPrescriptions, patientHistory, medicines]
  );

  const allCancelledRows = useMemo(
    () => {
      const combined = [...pendingPrescriptions, ...patientHistory];
      const rows = combined.filter((row) => normalizeStatus(row.status).includes("CANCEL") || Boolean(row.deleted));
      const uniqueMap = new Map();
      rows.forEach((r) => {
        const key = r.dbId || r.pid;
        if (key && !uniqueMap.has(key)) uniqueMap.set(key, r);
      });
      return Array.from(uniqueMap.values())
        .map((r) => ({
          ...r,
          priority: derivePriority(r),
          bill: calculatePrescriptionBill(r.items, medicines),
        }))
        .sort((a, b) => getRowDate(b) - getRowDate(a));
    },
    [pendingPrescriptions, patientHistory, medicines]
  );

  // Combine both arrays to compute dynamic totals and handle the "All" view option
  const allCombinedRows = useMemo(() => {
    const combined = [...allPendingRows, ...allFinishedRows, ...allCancelledRows];
    return combined.sort((a, b) => getRowDate(b) - getRowDate(a));
  }, [allPendingRows, allFinishedRows, allCancelledRows]);

  // Map backend stats dynamically into the dashboard metric card logic
  const pendingCount = allPendingRows.length;
  const finishedCount = allFinishedRows.length;
  const cancelledCount = allCancelledRows.length;
  const totalCount = allCombinedRows.length;

  const onHoldCount = useMemo(
    () => allCombinedRows.filter((row) => normalizeStatus(row.status).includes("HOLD")).length,
    [allCombinedRows]
  );

  const uniquePatientsCount = useMemo(
    () => new Set(allCombinedRows.map((row) => row.pid).filter(Boolean)).size,
    [allCombinedRows]
  );

  const pendingCriticalCount = useMemo(
    () => allPendingRows.filter((row) => row.priority === "CRITICAL" || row.priority === "EMERGENCY").length,
    [allPendingRows]
  );

  const pendingUrgentCount = useMemo(
    () => allPendingRows.filter((row) => row.priority === "URGENT" || row.priority === "HIGH").length,
    [allPendingRows]
  );

  const totalBilledAmount = useMemo(
    () => allFinishedRows.reduce((sum, entry) => sum + (entry.billedAmount || 0), 0),
    [allFinishedRows]
  );

  const shiftLabel = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Morning";
    if (hour < 17) return "Afternoon";
    return "Night";
  }, []);

  // Filter Pipeline matching configuration inputs
  const filteredRows = useMemo(() => {
    let source = allCombinedRows;
    if (activeTab === "pending") source = allPendingRows;
    if (activeTab === "finished") source = allFinishedRows;
    if (activeTab === "cancelled") source = allCancelledRows;
    if (activeTab === "onhold") source = allCombinedRows.filter((row) => normalizeStatus(row.status).includes("HOLD"));

    return source.filter((row) => {
      const matchSearch =
        !searchTerm ||
        row.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(row.pid)?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.doctor?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchPriority = !selectedPriority || row.priority === selectedPriority;
      const matchDoctor = !selectedDoctor || row.doctor === selectedDoctor;
      const matchPayment = !selectedPayment || row.paymentType === selectedPayment;
      const rowDate = getRowDate(row);
      const matchStartDate = !startDate || rowDate >= new Date(startDate + "T00:00:00");
      const matchEndDate = !endDate || rowDate <= new Date(endDate + "T23:59:59.999");

      return (
        matchSearch &&
        matchPriority &&
        matchDoctor &&
        matchPayment &&
        matchStartDate &&
        matchEndDate
      );
    });
  }, [activeTab, allCombinedRows, allPendingRows, allFinishedRows, allCancelledRows, searchTerm, selectedPriority, selectedDoctor, selectedPayment, startDate, endDate]);

  // Slicing pagination windows
  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredRows.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredRows, currentPage, rowsPerPage]);

  const clearAllFilters = () => {
    setSearchTerm("");
    setSelectedPriority("");
    setSelectedDoctor("");
    setSelectedPayment("");
    setStartDate("");
    setEndDate("");
    setCurrentPage(1);
  };

  // Collect distinct doctors from array for filter dropdown generation
  const uniqueDoctors = useMemo(() => {
    const docs = allCombinedRows.map((r) => r.doctor).filter(Boolean);
    return [...new Set(docs)];
  }, [allCombinedRows]);

  const activeFilterCount = useMemo(
    () => [searchTerm, selectedPriority, selectedDoctor, selectedPayment, startDate, endDate].filter(Boolean).length,
    [searchTerm, selectedPriority, selectedDoctor, selectedPayment, startDate, endDate]
  );

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A]">Prescription list</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Overview for {formatOverviewDate()}
          </p>
        </div>
        <div>
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
            <Download size={16} /> Export Metrics
          </button>
        </div>
      </div>

      {/* OVERDUE PRESCRIPTIONS WARNING BANNERS */}
      {overduePrescriptions.map((p) => (
        <div key={p.dbId || p.pid} className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 text-red-600 rounded-lg shrink-0">
              <AlertCircle size={18} />
            </div>
            <div>
              <p className="text-xs font-black text-red-800 uppercase tracking-wide">Pending Action Required</p>
              <p className="text-sm font-semibold text-red-700 mt-0.5">
                Prescription for <span className="font-extrabold">{p.patientName || p.pid || "Unknown Patient"}</span> has been pending for over 24 hours (Received: {new Date(p.queuedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}).
              </p>
            </div>
          </div>
          <button
            onClick={() => handleCancelOverdue(p)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-md shadow-red-900/10 transition-colors shrink-0 cursor-pointer"
          >
            Cancel Prescription
          </button>
        </div>
      ))}

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <StatCard
          title="TOTAL PRESCRIPTIONS"
          value={totalCount}
          trend={`${uniquePatientsCount} unique patients`}
        />
        <StatCard
          title="PENDING"
          value={pendingCount}
          trend={
            pendingCriticalCount > 0 || pendingUrgentCount > 0 ? (
              <span className="flex items-center gap-1">
                {pendingCriticalCount > 0 && (
                  <span className="text-red-600 font-extrabold">{pendingCriticalCount} CRITICAL</span>
                )}
                {pendingCriticalCount > 0 && pendingUrgentCount > 0 && (
                  <span className="text-slate-400 font-normal mx-0.5">•</span>
                )}
                {pendingUrgentCount > 0 && (
                  <span className="text-orange-500 font-extrabold">{pendingUrgentCount} URGENT</span>
                )}
              </span>
            ) : null
          }
          textColor="#061E8A"
        />
        <StatCard
          title="DISPENSED"
          value={finishedCount}
          trend={`Total value: Rs. ${totalBilledAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
        />
        <StatCard
          title="CANCELLED"
          value={cancelledCount}
          trend={`${cancelledCount} prescription${cancelledCount === 1 ? '' : 's'} cancelled`}
        />
      </div>

      {/* SEARCH, TAB FILTER, AND SELECTION CONTROLS WINDOW */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">

        {/* ROW 1: View Selection Tabs + Search Box */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          {/* Segmented Control Pill Container for Status Tabs */}
          <div className="flex items-center bg-slate-100/80 p-1 rounded-xl self-start">
            <FilterTab label="Pending" count={pendingCount} active={activeTab === "pending"} onClick={() => setTab("pending")} />
            <FilterTab label="Dispensed" count={finishedCount} active={activeTab === "finished"} onClick={() => setTab("finished")} />
            <FilterTab label="Cancelled" count={cancelledCount} active={activeTab === "cancelled"} onClick={() => setTab("cancelled")} />
          </div>

          <div className="flex items-center gap-2 max-w-md w-full">
            <div className="relative flex-1 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
              <input
                type="text"
                placeholder="Search by patient, RX ID, doctor..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
              />
            </div>
          </div>
        </div>

        {/* ROW 2: Filter Bar */}
        <div className="bg-white border border-slate-200/60 rounded-2xl px-6 py-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">

            {/* Date Range */}
            <div className="col-span-12 md:col-span-4 flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                Date Range
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-lg h-[38px] px-3 text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                />
                <span className="text-slate-300 text-sm font-medium flex-shrink-0">—</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-lg h-[38px] px-3 text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Priority */}
            <div className="col-span-12 sm:col-span-4 md:col-span-2 flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                Priority
              </label>
              <div className="relative">
                <select
                  value={selectedPriority}
                  onChange={(e) => { setSelectedPriority(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg h-[38px] px-3 pr-9 text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white cursor-pointer transition-all appearance-none"
                >
                  <option value="">All Priorities</option>
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="URGENT">URGENT</option>
                  <option value="ROUTINE">ROUTINE</option>
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            {/* Doctor */}
            <div className="col-span-12 sm:col-span-4 md:col-span-2 flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                Doctor
              </label>
              <div className="relative">
                <select
                  value={selectedDoctor}
                  onChange={(e) => { setSelectedDoctor(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg h-[38px] px-3 pr-9 text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white cursor-pointer transition-all appearance-none"
                >
                  <option value="">All Doctors</option>
                  {uniqueDoctors.map((doc) => (
                    <option key={doc} value={doc}>{doc}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            {/* Payment Type */}
            <div className="col-span-12 sm:col-span-4 md:col-span-2 flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
                Payment Type
              </label>
              <div className="relative">
                <select
                  value={selectedPayment}
                  onChange={(e) => setSelectedPayment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg h-[38px] px-3 pr-9 text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white cursor-pointer transition-all appearance-none"
                >
                  <option value="">All Types</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Cash">Cash</option>
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            {/* Clear Button — aligned to bottom and pushed to the right */}
            <div className="col-span-12 md:col-span-2 flex flex-col gap-1.5 items-start md:items-end">
              <label className="text-[10px] invisible">Clear</label>
              <button
                type="button"
                onClick={clearAllFilters}
                className="h-[38px] px-4 bg-transparent border border-slate-200 rounded-lg text-[12px] font-medium text-slate-500 hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 transition-all flex items-center gap-1.5 whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Clear filters
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* DATA GRID SHEET TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase">
            <tr>
              <th className="px-8 py-3.5">RX ID</th>
              <th className="px-4 py-3.5">Patient Name</th>
              <th className="px-4 py-3.5">Date / Time</th>
              <th className="px-4 py-3.5">Items</th>
              <th className="px-4 py-3.5">Priority</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-8 py-3.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">All caught up!</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">No matching prescription lists found.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, index) => {
                const priorityStyles =
                  row.priority === "CRITICAL" ? "bg-red-50 text-red-600 border border-red-100" :
                    row.priority === "URGENT" ? "bg-orange-50 text-orange-600 border border-orange-100" :
                      "bg-blue-50 text-blue-600 border border-blue-100";

                const normStatus = normalizeStatus(row.status);
                const isRowPending = !normStatus.includes("DISPENSED") && !normStatus.includes("FINISHED");

                let statusLabel = "Pending";
                let statusStyles = "bg-amber-50 text-amber-600 border-amber-100'";

                if (normStatus.includes("DISPENSED") || normStatus.includes("FINISHED")) {
                  statusLabel = "Dispensed";
                  statusStyles = "bg-emerald-50 text-emerald-600";
                } else if (normStatus.includes("CANCEL")) {
                  statusLabel = "Cancelled";
                  statusStyles = "bg-red-50 text-red-600 border border-red-100";
                } else if (normStatus.includes("HOLD")) {
                  statusLabel = "On Hold";
                  statusStyles = "bg-amber-50 text-amber-600 border border-amber-100";
                }

                const isRowCancelled = normStatus.includes("CANCEL") || Boolean(row.deleted);
                const isRowDispensed = normStatus.includes("DISPENSED") || normStatus.includes("FINISHED");

                const detailRoute = isRowCancelled
                  ? `/prescription/${row.pid}?source=cancelled&id=${row.dbId}`
                  : isRowDispensed
                    ? `/prescription/${row.pid}?source=finished&id=${row.dbId}`
                    : `/prescription/${row.pid}?id=${row.dbId}`;

                const formattedDate = row.dt && row.dt !== '-'
                  ? row.dt
                  : (row.dispensedAt
                    ? new Date(row.dispensedAt).toLocaleString("en-GB", {
                      day: "2-digit", month: "short", year: "numeric",
                      hour: "2-digit", minute: "2-digit", hour12: false
                    })
                    : row.date || "-");

                return (
                  <tr key={`${row.pid}-${index}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-8 py-4 text-blue-700">
                      <Link to={detailRoute} className="hover:underline">
                        RX-{row.dbId || row.pid || "10078"}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-slate-800">{row.patientName}</td>
                    <td className="px-4 py-4 text-slate-500 font-medium">{formattedDate}</td>
                    <td className="px-4 py-4 text-slate-600 font-semibold">
                      {row.items?.length || 0}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded uppercase ${priorityStyles}`}>
                        {row.priority || "Routine"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusStyles}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <Link to={detailRoute} className="text-slate-400 hover:text-[#061E8A]">
                        <ChevronRight size={16} />
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* COMPREHENSIVE PAGINATION FOOTER CONTROL */}
        {filteredRows.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {((currentPage - 1) * rowsPerPage) + 1} to {Math.min(currentPage * rowsPerPage, filteredRows.length)} of {filteredRows.length} prescriptions
            </span>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1 text-xs">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page
                      ? "bg-[#061E8A] text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span className="whitespace-nowrap">Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDeleteModal
        open={!!cancelTarget}
        title="Cancel Overdue Prescription?"
        message={`Are you sure you want to cancel the pending prescription for ${cancelTarget?.patientName || cancelTarget?.pid || "this patient"}?`}
        confirmText="Yes, Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] text-white"
        iconType="warning"
        onConfirm={confirmCancelAction}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}



// Cleaned and horizontally leveled FilterTab subcomponent
function FilterTab({ label, count, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all border border-transparent ${active
        ? "bg-white text-[#061E8A] shadow-sm border-slate-200/40"
        : "text-slate-500 hover:text-slate-800 bg-transparent"
        }`}
    >
      <span>{label}</span>
      <span
        className={`text-[10px] px-1.5 py-0.5 rounded-md font-extrabold ${active ? "bg-blue-50 text-blue-600" : "bg-slate-200/60 text-slate-600"
          }`}
      >
        {count}
      </span>
    </button>
  );
}

function StatCard({ title, value, trend, isAlert, isBlueBorder, textColor }) {
  return (
    <div
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 transition-all ${isBlueBorder ? 'border-l-blue-900' : 'border-l-transparent'
        }`}
    >
      <p className="text-[10px] font-extrabold text-slate-400 mb-2 text-left">{title}</p>
      <p className="text-3xl font-extrabold text-left" style={{ color: textColor || (isAlert ? '#EF4444' : '#061E8A') }}>
        {value}
      </p>
      <p className="text-[11px] mt-2 font-bold text-left" style={{ color: textColor || (isAlert ? '#EF4444' : '#64748B') }}>
        {trend}
      </p>
    </div>
  );
}