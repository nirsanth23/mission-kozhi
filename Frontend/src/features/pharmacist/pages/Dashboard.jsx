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
  TrendingUp,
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
        .map((item) => ({
          pid: item.pid,
          patientName: item.patientName || item.pid || "-",
          medication: item.items?.length
            ? item.items.map((entry) => entry.medicine).filter(Boolean).join(", ")
            : "-",
          dt: formatDateTime(item.queuedAt),
          doctor: item.doctorName || item.doctorId || "-",
          route: `/prescription/${item.pid}`,
        })),
    [pendingPrescriptions]
  );

  const criticalInventoryItems = useMemo(
    () =>
      [...medicines]
        .filter((medicine) => (medicine.activeStock ?? 0) < SHORTAGE_THRESHOLD || (medicine.expiredStock ?? 0) > 0)
        .sort((a, b) => (a.activeStock ?? 0) - (b.activeStock ?? 0))
        .slice(0, 3)
        .map((medicine) => ({
          name: medicine.name,
          units: `${medicine.activeStock ?? 0} ACTIVE`,
          isAlert: (medicine.expiredStock ?? 0) > 0 || (medicine.activeStock ?? 0) < SHORTAGE_THRESHOLD,
        })),
    [medicines]
  );

  const throughputBuckets = useMemo(
    () => getThroughputBuckets(patientHistory),
    [patientHistory]
  );

  const maxThroughput = Math.max(...throughputBuckets.map((bucket) => bucket.count), 1);

  const statCards = [
    {
      title: "TOTAL MEDICINES",
      value: medicinesAvailable,
      trend: `${lowStockCount} low stock, ${expiredStockCount} expired`,
      onClick: () => navigate("/medicines"),
    },
    {
      title: "CRITICAL STOCK-OUTS",
      value: lowStockCount,
      trend: isInventoryBad ? "Review inventory immediately" : "Inventory is healthy",
      isAlert: isInventoryBad,
      textColor: "#BA1A1A",
      onClick: () => navigate("/low-stocks"),
    },
    {
      title: "EXPIRING (ANY TIME)",
      value: expiredStockCount,
      trend: expiredStockCount > 0 ? "Expired batches require attention" : "No expired batches found",
      isAlert: expiredStockCount > 0,
      textColor: "#9F4200",
      onClick: () => navigate("/expired-medicines"),
    },
    {
      title: "TODAY'S DISPENSATIONS",
      value: finishedTodayCount,
      trend: `${pendingCount} prescriptions still waiting`,
      isBlueBorder: true,
      onClick: () => navigate("/prescriptions"),
    },
  ];

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B]">Pharmacy Intelligence</h1>
          <p className="text-slate-500 mt-1 font-medium">
            Live overview from the backend • <span className="text-slate-400">Shift: Morning (Inpatient)</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-[#E6E8EB] px-4 py-2 rounded-lg font-bold text-slate-700 text-sm hover:bg-slate-200 transition-colors">
            <Download size={18} /> Export Metrics
          </button>
          <button
            onClick={() => navigate("/prescriptions")}
            className="flex items-center gap-2 bg-[#0F2E6B] px-4 py-2 rounded-lg font-bold text-white text-sm hover:bg-[#0A1F4D] transition-colors"
          >
            <Plus size={18} /> New Dispensation
          </button>
        </div>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            trend={card.trend}
            isAlert={card.isAlert}
            isBlueBorder={card.isBlueBorder}
            textColor={card.textColor}
            onClick={card.onClick}
          />
        ))}
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* LEFT: Active Prescription Queue */}
        <div className="col-span-8 bg-white rounded-2xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-extrabold text-[#0F2E6B] flex items-center gap-2">
              <FileText size={20} /> Active Prescription Queue
            </h2>
            <div className="flex gap-2">
              <span className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-1 rounded">{pendingCount} NEW</span>
              <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-1 rounded">{finishedTodayCount} DISPENSED TODAY</span>
            </div>
          </div>
          
          <table className="w-full text-sm text-left">
            <thead className="text-slate-400 font-bold border-b border-slate-50">
              <tr>
                <th className="pb-4">PRIORITY</th>
                <th className="pb-4">PATIENT / ID</th>
                <th className="pb-4">MEDICATION</th>
                <th className="pb-4">STATUS</th>
                <th className="pb-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {queueRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm font-semibold text-slate-500">
                    No pending prescriptions right now.
                  </td>
                </tr>
              ) : (
                queueRows.map((row, index) => (
                  <tr key={`${row.pid}-${index}`} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 font-bold text-red-500 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-red-500" /> {index === 0 ? "NEXT" : `#${index + 1}`}
                    </td>
                    <td className="py-4">
                      <div className="font-bold text-slate-800">{row.patientName}</div>
                      <div className="text-xs text-slate-400">#{row.pid} • {row.doctor}</div>
                    </td>
                    <td className="py-4">
                      <div className="font-bold text-blue-600">{row.medication}</div>
                      <div className="text-xs text-slate-400">Queued {row.dt}</div>
                    </td>
                    <td className="py-4">
                      <span className="bg-red-50 text-red-500 text-[10px] font-bold px-2 py-1 rounded">AWAITING VERIFICATION</span>
                    </td>
                    <td className="py-4 text-right">
                      <Link to={row.route} className="inline-flex justify-end">
                        <ChevronRight size={18} className="text-blue-900" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* RIGHT: Hourly Throughput & Actions */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm">
            <div className="flex justify-between mb-4">
              <h3 className="font-bold text-slate-800">Hourly Throughput</h3>
              <MoreHorizontal size={18} className="text-slate-400" />
            </div>
            <div className="h-32 flex items-end justify-between gap-1 px-2">
              {throughputBuckets.map((bucket, i) => {
                const height = `${Math.max((bucket.count / maxThroughput) * 100, bucket.count > 0 ? 18 : 8)}%`;

                return (
                  <div key={`${bucket.label}-${i}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="w-full rounded-t-sm bg-[#0F2E6B]" style={{ height }} />
                    <span className="text-[10px] font-semibold text-slate-500">{bucket.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#0F2E6B] p-6 rounded-2xl text-white">
            <h3 className="font-bold mb-4">Pharmacy Actions</h3>
            <div className="grid grid-cols-2 gap-3 text-[10px] font-bold uppercase">
              <button
                onClick={() => navigate("/medicines")}
                className="bg-white/10 hover:bg-white/20 p-4 rounded-lg flex flex-col items-center gap-2 transition-colors"
              >
                SCAN MED
              </button>
              <button
                onClick={() => navigate("/inventory")}
                className="bg-white/10 hover:bg-white/20 p-4 rounded-lg flex flex-col items-center gap-2 transition-colors"
              >
                ADJUST STOCK
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM: Critical Inventory Items */}
      <div className="mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-extrabold text-[#0F2E6B]">Critical Inventory Items</h2>
          <button
            onClick={() => navigate("/inventory")}
            className="text-blue-600 font-bold text-xs hover:text-blue-800 transition-colors"
          >
            View Procurement Dashboard ↗
          </button>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {criticalInventoryItems.length === 0 ? (
            <div className="col-span-3 rounded-xl bg-white p-4 text-sm font-semibold text-slate-500 shadow-sm">
              No critical inventory items found.
            </div>
          ) : (
            criticalInventoryItems.map((item) => (
              <InventoryItem key={item.name} name={item.name} units={item.units} isAlert={item.isAlert} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, trend, isAlert, isBlueBorder, textColor, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border-l-4 transition-all hover:shadow-md hover:scale-105 ${isBlueBorder ? 'border-blue-900' : 'border-transparent'}`}
    >
      <p className="text-[10px] font-extrabold text-slate-400 mb-2 text-left">{title}</p>
      <p className="text-3xl font-extrabold text-left" style={{ color: textColor || (isAlert ? '#EF4444' : '#0F2E6B') }}>
        {value}
      </p>
      <p className="text-[11px] mt-2 font-bold text-left" style={{ color: textColor || (isAlert ? '#EF4444' : '#64748B') }}>
        {isAlert ? <AlertCircle size={12} className="inline mr-1" /> : <TrendingUp size={12} className="inline mr-1" />}
        {trend}
      </p>
    </button>
  );
}

function InventoryItem({ name, units, isAlert }) {
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm flex justify-between items-center">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${isAlert ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
          <AlertCircle size={18} />
        </div>
        <span className="font-bold text-sm text-slate-700">{name}</span>
      </div>
      <span className={`text-[10px] font-black px-2 py-1 rounded ${isAlert ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500'}`}>
        {units}
      </span>
    </div>
  );
}