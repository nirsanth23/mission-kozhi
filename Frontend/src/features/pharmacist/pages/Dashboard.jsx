import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import customSwal from "../../../utils/customSwal.js";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import { SHORTAGE_THRESHOLD, getInventoryMetrics } from "../utils/inventoryMetrics.js";
import { derivePriority } from "../utils/prescriptionViewModels.js";
import {
  FileText,
  ChevronRight,
  Download,
  Plus,
  MoreHorizontal,
  AlertCircle
} from "lucide-react";

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// ... helper logic matches your previous stable implementation perfectly ...
function isSameDay(value, reference = new Date()) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

function getThroughputBuckets(patientHistory = []) {
  const now = new Date();
  const bucketCount = 6;
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const hourDate = new Date(now);
    hourDate.setHours(now.getHours() - (bucketCount - 1 - index), 0, 0, 0);
    return {
      label: hourDate.toLocaleTimeString("en-GB", { hour: "2-digit", hour12: false }),
      count: 0,
    };
  });

  patientHistory.forEach((entry) => {
    if (!entry.dispensedAt) return;
    const dispensedAt = new Date(entry.dispensedAt);
    if (Number.isNaN(dispensedAt.getTime())) return;

    const bucketIndex = buckets.findIndex((bucket) => {
      const bucketDate = new Date(now);
      bucketDate.setHours(Number(bucket.label.slice(0, 2)), 0, 0, 0);
      return dispensedAt.getFullYear() === bucketDate.getFullYear()
        && dispensedAt.getMonth() === bucketDate.getMonth()
        && dispensedAt.getDate() === bucketDate.getDate()
        && dispensedAt.getHours() === bucketDate.getHours();
    });

    if (bucketIndex !== -1) {
      buckets[bucketIndex].count += 1;
    }
  });

  return buckets;
}

function normalizeStatus(value) {
  if (!value || typeof value !== "string") return "AWAITING VERIFICATION";
  const status = value.trim().toUpperCase().replace(/[_-]+/g, " ");
  if (!status) return "AWAITING VERIFICATION";
  if (status.includes("DISPENSED") || status.includes("FINISHED")) return "READY FOR PICKUP";
  if (status.includes("PENDING") || status.includes("NEW")) return "AWAITING VERIFICATION";
  if (status.includes("HOLD")) return "ON HOLD";
  return status;
}



function getDurationSummary(items = []) {
  const durations = items
    .map((entry) => entry?.duration)
    .filter((duration) => typeof duration === "string" && duration.trim().length > 0);
  if (!durations.length) return "-";
  return durations.slice(0, 2).join(" | ");
}

function formatOverviewDate(reference = new Date()) {
  if (Number.isNaN(reference.getTime())) return "-";
  return reference.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
  });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { medicines } = useMedicines();
  const { pendingPrescriptions, patientHistory, cancelPrescription } = usePrescription();

  const { medicinesAvailable, lowStockCount, expiredStockCount, isInventoryBad } = useMemo(
    () => getInventoryMetrics(medicines, []),
    [medicines]
  );

  const pendingCount = useMemo(() => pendingPrescriptions.length, [pendingPrescriptions]);

  const finishedTodayCount = useMemo(
    () => patientHistory.filter((entry) => isSameDay(entry.dispensedAt)).length,
    [patientHistory]
  );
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

  const queueRows = useMemo(
    () => {
      return [...pendingPrescriptions]
        .sort((a, b) => {
          const priorityOrder = { CRITICAL: 1, EMERGENCY: 1, URGENT: 2, HIGH: 2, ROUTINE: 3 };
          const pA = priorityOrder[derivePriority(a)] || 3;
          const pB = priorityOrder[derivePriority(b)] || 3;
          if (pA !== pB) return pA - pB;

          const aTime = a.queuedAt ? new Date(a.queuedAt).getTime() : (a.dbId || Number.MAX_SAFE_INTEGER);
          const bTime = b.queuedAt ? new Date(b.queuedAt).getTime() : (b.dbId || Number.MAX_SAFE_INTEGER);
          return aTime - bTime;
        })
        .slice(0, 5)
        .map((item) => {
          const rawStatus = item.status || item.items?.[0]?.status || "";
          return {
            pid: item.pid,
            patientName: item.patientName || item.pid || "-",
            medication: item.items?.length
              ? item.items.map((entry) => entry.medicine).filter(Boolean).join(", ")
              : "-",
            dt: formatDateTime(item.queuedAt),
            doctor: item.doctorName || item.doctorId || "-",
            route: `/prescription/${item.pid}?id=${item.dbId}`,
            priority: derivePriority(item),
            status: normalizeStatus(rawStatus),
            duration: getDurationSummary(item.items),
          };
        });
    },
    [pendingPrescriptions]
  );


  const throughputBuckets = useMemo(
    () => getThroughputBuckets(patientHistory),
    [patientHistory]
  );

  const shiftLabel = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Morning";
    if (hour < 17) return "Afternoon";
    return "Night";
  }, []);

  const peakThroughputLabel = useMemo(() => {
    if (!throughputBuckets.length) return "No dispenses recorded in the last 6 hours";
    const peakBucket = throughputBuckets.reduce((maxBucket, bucket) => (
      bucket.count > maxBucket.count ? bucket : maxBucket
    ), throughputBuckets[0]);
    if (!peakBucket?.count) return "No dispenses recorded in the last 6 hours";
    return `Peak volume at ${peakBucket.label}:00 (${peakBucket.count} dispensed)`;
  }, [throughputBuckets]);

  const maxThroughput = Math.max(...throughputBuckets.map((bucket) => bucket.count), 1);

  // Colors: show severity colors only when counts > 0, otherwise use default blue styling
  const criticalFontColor = lowStockCount === 0 ? undefined : 'text-orange-500';
  const criticalTrendColor = lowStockCount === 0 ? undefined : 'text-orange-500';
  const expiredFontColor = expiredStockCount === 0 ? undefined : '#BA1A1A';
  const expiredTrendColor = expiredStockCount === 0 ? undefined : '#BA1A1A';
  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Dashboard</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Overview for {formatOverviewDate()}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/medicines/new")}
            className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-colors cursor-pointer"
          >
            <Plus size={16} /> Add Medicine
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

      {/* TOP STAT CARDS (Standardized Look with color parameters) */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <InventoryStatCard
          label="TOTAL STOCK ITEMS"
          value={medicinesAvailable}
          trend={`${medicines.length} medicines`}
          fontColor="#061E8A"
          onClick={() => navigate("/inventory")}
        />
        <InventoryStatCard
          label="LOW STOCK ALERT"
          value={lowStockCount}
          trend={`${lowStockCount} low stocks`}
          fontColor={criticalFontColor}
          trendColor={criticalTrendColor}
          isOrangeBorder={lowStockCount > 0}
          onClick={() => navigate("/inventory?tab=low-stock")}
        />
        <InventoryStatCard
          label="EXPIRED MEDICINES"
          value={expiredStockCount}
          trend={`${expiredStockCount} expired stocks`}
          fontColor={expiredFontColor}
          trendColor={expiredTrendColor}
          isRedBorder={expiredStockCount > 0}
          onClick={() => navigate("/inventory?tab=expired")}
        />
        <InventoryStatCard
          label="TODAY'S DISPENSATIONS"
          value={finishedTodayCount}
          trend={`${finishedTodayCount} completed today`}
          onClick={() => navigate("/prescriptions")}
        />
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-12 gap-6">
        {/* Active Prescription Queue Box */}
        <div className="col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
              <h2 className="text-sm font-extrabold text-[#061E8A] flex items-center gap-2">
                <FileText size={18} /> Active Prescription Queue
              </h2>
              <div className="flex gap-2">
                <span className="bg-blue-50 text-blue-700 text-[10px] font-black px-2 py-0.5 rounded border border-blue-100">{pendingCount} PENDING</span>
                <span className="bg-slate-50 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded border border-slate-100">{queueRows.length} DISPLAYED</span>
              </div>
            </div>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                <tr>
                  <th className="px-6 py-4">PRIORITY</th>
                  <th className="px-4 py-4">PATIENT / ID</th>
                  <th className="px-4 py-4">MEDICATION</th>
                  <th className="px-6 py-4 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                {queueRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-20 text-center font-semibold text-slate-400">
                      No pending prescriptions right now.
                    </td>
                  </tr>
                ) : (
                  queueRows.map((row, index) => {
                    const priorityColors =
                      row.priority === "CRITICAL" ? "text-red-500" :
                        row.priority === "URGENT" ? "text-orange-500" : "text-blue-500";

                    return (
                      <tr key={`${row.pid}-${index}`} className="hover:bg-slate-50/50 transition-colors">
                        <td className={`px-6 py-4 flex items-center gap-2 ${priorityColors}`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-currentColor" style={{ backgroundColor: "currentColor" }} /> {row.priority}
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-slate-900 font-extrabold">{row.patientName}</div>
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">#{row.pid} • {row.doctor}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-blue-700 font-extrabold truncate max-w-[200px]">{row.medication}</div>
                          <div className="text-[10px] text-slate-400 font-medium mt-0.5">{row.duration}</div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link to={row.route} className="inline-block p-1.5 text-slate-400 hover:text-[#061E8A] hover:bg-slate-50 rounded-lg transition-colors">
                            <ChevronRight size={16} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50/50 border-t border-slate-50 flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span>Showing {queueRows.length} of {pendingCount} prescriptions</span>
            <button onClick={() => navigate("/prescriptions")} className="text-blue-600 hover:underline normal-case font-extrabold">View Full Queue</button>
          </div>
        </div>

        {/* RIGHT: Hourly Throughput */}
        <div className="col-span-4 flex flex-col">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex-1 flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">Hourly Throughput</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{peakThroughputLabel}</p>
              </div>
              <MoreHorizontal size={16} className="text-slate-400" />
            </div>
            <div className="flex-1 flex items-end justify-between gap-2 px-1 mb-2 min-h-[220px]">
              {throughputBuckets.map((bucket, i) => {
                const height = bucket.count > 0
                  ? `${Math.max((bucket.count / maxThroughput) * 100, 25)}%`
                  : "0%";
                return (
                  <div key={`${bucket.label}-${i}`} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    {/* Tooltip */}
                    {bucket.count > 0 && (
                      <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center pointer-events-none z-10 transition-all duration-200">
                        <div className="bg-slate-800 text-white text-[9px] font-extrabold px-2 py-1 rounded shadow-md whitespace-nowrap">
                          {bucket.count} dispensed
                        </div>
                        <div className="w-1.5 h-1.5 bg-slate-800 rotate-45 -mt-0.5" />
                      </div>
                    )}
                    <div
                      className="w-full rounded-t bg-[#061E8A] opacity-90 hover:opacity-100 transition-opacity cursor-pointer"
                      style={{ height }}
                    />
                    <span className="text-[9px] font-bold text-slate-400 select-none">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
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

// Normalized StatCard profile layout subcomponent
function InventoryStatCard({ label, value, trend, isBlueBorder, isRedBorder, isOrangeBorder, fontColor, trendColor, onClick }) {
  const isFontClass = fontColor && fontColor.startsWith('text-');
  const isTrendClass = trendColor && trendColor.startsWith('text-');
  const borderLeftClass = isBlueBorder
    ? 'border-l-blue-900'
    : isRedBorder
      ? 'border-l-red-600'
      : isOrangeBorder
        ? 'border-l-orange-500'
        : 'border-l-transparent';

  return (
    <button
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass}`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ''}`}
          style={fontColor && !isFontClass ? { color: fontColor } : (!fontColor ? { color: '#061E8A' } : undefined)}
        >
          {value}
        </span>
      </div>
      <p
        className={`text-[10px] mt-2 font-bold leading-none ${isTrendClass ? trendColor : ''}`}
        style={trendColor && !isTrendClass ? { color: trendColor } : (!trendColor ? { color: '#64748B' } : undefined)}
      >
        {trend}
      </p>
    </button>
  );
}
