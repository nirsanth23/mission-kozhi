import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { SHORTAGE_THRESHOLD, getInventoryMetrics } from "../utils/inventoryMetrics.js";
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

function derivePriority(item) {
  if (item?.priority && typeof item.priority === "string") return item.priority.trim().toUpperCase();
  if (!item?.queuedAt) return "ROUTINE";
  const queuedAt = new Date(item.queuedAt);
  if (Number.isNaN(queuedAt.getTime())) return "ROUTINE";
  const elapsedMinutes = (Date.now() - queuedAt.getTime()) / (1000 * 60);
  if (elapsedMinutes >= 120) return "STAT";
  if (elapsedMinutes >= 45) return "URGENT";
  return "ROUTINE";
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
  const { pendingPrescriptions, patientHistory } = usePrescription();

  const { medicinesAvailable, lowStockCount, expiredStockCount, isInventoryBad } = useMemo(
    () => getInventoryMetrics(medicines, []),
    [medicines]
  );

  const pendingCount = useMemo(() => pendingPrescriptions.length, [pendingPrescriptions]);

  const finishedTodayCount = useMemo(
    () => patientHistory.filter((entry) => isSameDay(entry.dispensedAt)).length,
    [patientHistory]
  );

  const queueRows = useMemo(
    () =>
      [...pendingPrescriptions]
        .sort((a, b) => {
          const aTime = a.queuedAt ? new Date(a.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.queuedAt ? new Date(b.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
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
            route: `/prescription/${item.pid}`,
            priority: derivePriority(item),
            status: normalizeStatus(rawStatus),
            duration: getDurationSummary(item.items),
          };
        }),
    [pendingPrescriptions]
  );

  const criticalInventoryItems = useMemo(
    () =>
      [...medicines]
        .filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD || (m.expiredStock ?? 0) > 0)
        .sort((a, b) => {
          // Sort so expired or out-of-stock items come first
          const aExpired = (a.expiredStock ?? 0) > 0;
          const bExpired = (b.expiredStock ?? 0) > 0;
          if (aExpired !== bExpired) return bExpired ? 1 : -1;

          const aStock = a.activeStock ?? 0;
          const bStock = b.activeStock ?? 0;
          return aStock - bStock;
        })
        .slice(0, 3)
        .map((medicine) => {
          const stock = medicine.activeStock ?? 0;
          const expired = medicine.expiredStock ?? 0;

          let statusMode = "low";
          let units = `${stock} UNITS`;

          if (expired > 0) {
            statusMode = "expired";
            units = `${expired} EXPIRED`;
          } else if (stock === 0) {
            statusMode = "out";
            units = "OUT OF STOCK";
          }

          return {
            name: medicine.name,
            units,
            statusMode,
          };
        }),
    [medicines]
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
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Pharmacy Intelligence</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Overview for {formatOverviewDate()} • <span className="text-slate-400 font-normal">Shift: {shiftLabel} (Inpatient)</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Download size={16} /> Export Metrics
          </button>
          <button
            onClick={() => navigate("/medicines/new")}
            className="flex items-center gap-2 bg-[#0F2E6B] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#0A1F4D] shadow-md shadow-blue-900/10 transition-colors"
          >
            <Plus size={16} /> Add Medicine
          </button>
        </div>
      </div>

      {/* TOP STAT CARDS (Standardized Look with color parameters) */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <InventoryStatCard
          label="TOTAL STOCK ITEMS"
          value={medicinesAvailable}
          trend={`${medicines.length} medicines`}
          fontColor="#0F2E6B"
          onClick={() => navigate("/inventory")}
        />
        <InventoryStatCard
          label="LOW STOCK ALERT"
          value={lowStockCount}
          trend={`${lowStockCount} low stocks`}
          fontColor={criticalFontColor}
          trendColor={criticalTrendColor}
          onClick={() => navigate("/low-stocks")}
        />
        <InventoryStatCard
          label="EXPIRED MEDICINES"
          value={expiredStockCount}
          trend={`${expiredStockCount} expired stocks`}
          fontColor={expiredFontColor}
          trendColor={expiredTrendColor}
          onClick={() => navigate("/expired-medicines")}
        />
        <InventoryStatCard
          label="TODAY'S DISPENSATIONS"
          value={finishedTodayCount}
          trend={`${finishedTodayCount} completed today`}
          isBlueBorder
          onClick={() => navigate("/prescriptions")}
        />
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-12 gap-6">
        {/* Active Prescription Queue Box */}
        <div className="col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
              <h2 className="text-sm font-extrabold text-[#0F2E6B] flex items-center gap-2">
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
                  <th className="px-4 py-4">STATUS</th>
                  <th className="px-6 py-4 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                {queueRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center font-semibold text-slate-400">
                      No pending prescriptions right now.
                    </td>
                  </tr>
                ) : (
                  queueRows.map((row, index) => {
                    const priorityColors =
                      row.priority === "STAT" ? "text-red-500" :
                        row.priority === "URGENT" ? "text-orange-500" : "text-blue-500";

                    const statusStyles =
                      row.status.includes("AWAITING") ? "bg-red-50 text-red-500 border-red-100" :
                        row.status.includes("READY") ? "bg-blue-50 text-blue-600 border-blue-100" :
                          "bg-slate-100 text-slate-500 border-slate-200";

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
                        <td className="px-4 py-4">
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wide ${statusStyles}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link to={row.route} className="inline-block p-1.5 text-slate-400 hover:text-[#0F2E6B] hover:bg-slate-50 rounded-lg transition-colors">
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

        {/* RIGHT: Hourly Throughput & Actions */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">Hourly Throughput</h3>
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{peakThroughputLabel}</p>
              </div>
              <MoreHorizontal size={16} className="text-slate-400" />
            </div>
            <div className="h-28 flex items-end justify-between gap-2 px-1 mb-2">
              {throughputBuckets.map((bucket, i) => {
                const height = `${Math.max((bucket.count / maxThroughput) * 100, bucket.count > 0 ? 25 : 10)}%`;
                return (
                  <div key={`${bucket.label}-${i}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <div className="w-full rounded-t bg-[#0F2E6B] opacity-90 hover:opacity-100 transition-opacity" style={{ height }} />
                    <span className="text-[9px] font-bold text-slate-400">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0F2E6B] p-6 rounded-2xl text-white shadow-lg shadow-blue-900/10">
            <h3 className="text-xs font-bold uppercase tracking-wider mb-4">Pharmacy Actions</h3>
            <div className="grid grid-cols-2 gap-2 text-[9px] font-black tracking-wider uppercase">
              <button onClick={() => navigate("/inventory")} className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl flex flex-col items-center gap-2 transition-all">SCAN MED</button>
              <button onClick={() => navigate("/inventory")} className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl flex flex-col items-center gap-2 transition-all">ADJUST STOCK</button>
              <button className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl flex flex-col items-center gap-2 transition-all">PRINT LABELS</button>
              <button className="bg-white/10 hover:bg-white/20 p-3.5 rounded-xl flex flex-col items-center gap-2 transition-all">CLINICAL REVIEW</button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM: Critical Inventory Items */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-sm font-extrabold text-[#0F2E6B] uppercase tracking-wider">Critical Inventory Items</h2>
          <button
            onClick={() => navigate("/inventory")}
            className="text-blue-600 font-extrabold text-xs hover:underline"
          >
            View Procurement Dashboard ↗
          </button>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {criticalInventoryItems.length === 0 ? (
            <div className="col-span-3 rounded-xl bg-white p-6 text-center text-xs font-bold text-slate-400 shadow-sm border border-slate-100">
              No critical inventory items found.
            </div>
          ) : (
            criticalInventoryItems.map((item) => (
              <InventoryItemCard
                key={item.name}
                name={item.name}
                units={item.units}
                statusMode={item.statusMode}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// Normalized StatCard profile layout subcomponent
function InventoryStatCard({ label, value, trend, isBlueBorder, fontColor, trendColor, onClick }) {
  const isFontClass = fontColor && fontColor.startsWith('text-');
  const isTrendClass = trendColor && trendColor.startsWith('text-');

  return (
    <button
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${isBlueBorder ? 'border-l-blue-900' : 'border-l-transparent'}`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ''}`}
          style={fontColor && !isFontClass ? { color: fontColor } : (!fontColor ? { color: '#0F2E6B' } : undefined)}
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

function InventoryItemCard({ name, units, statusMode }) {
  const styleMap = {
    out: { bg: "bg-red-50 text-red-600 border-red-100", labelBg: "bg-red-100 text-red-700" },
    expired: { bg: "bg-red-50 text-red-600 border-red-100", labelBg: "bg-red-100 text-red-700" },
    low: { bg: "bg-orange-50 text-orange-500 border-orange-100", labelBg: "bg-orange-100 text-orange-500" },
    ok: { bg: "bg-blue-50 text-blue-600 border-blue-100", labelBg: "bg-slate-100 text-slate-500" }
  };
  const currentStyle = styleMap[statusMode] || styleMap.ok;

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg border ${currentStyle.bg}`}>
          <AlertCircle size={16} />
        </div>
        <span className="font-extrabold text-xs text-slate-700">{name}</span>
      </div>
      <span className={`text-[9px] font-black px-2 py-0.5 rounded tracking-wide ${currentStyle.labelBg}`}>
        {units}
      </span>
    </div>
  );
}