import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import CalendarCard from "../components/CalendarCard.jsx";
import TokenCards from "../components/TokenCards.jsx";
import StatCardsGrid from "../components/StatCardsGrid.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { getInventoryMetrics } from "../utils/inventoryMetrics.js";
import {
  ShieldCheck,
  Pill,
  TriangleAlert,
  FileText,
  ChevronRight,
} from "lucide-react";

export default function Dashboard() {
  const { medicines } = useMedicines();
  const { pendingPrescriptions } = usePrescription();

  // Compute inventory health metrics only when medicines change to avoid expensive
  // calculations on every render and to give a single source of truth for inventory status.
  const { medicinesAvailable, lowStockCount, expiredStockCount, isInventoryBad } = useMemo(
    () => getInventoryMetrics(medicines, []),
    [medicines]
  );

  const pendingCount = useMemo(() => pendingPrescriptions.length, [pendingPrescriptions]);

  // Display key metrics that give a quick overview of pharmacy operations.
  // Color coding warns the pharmacist about issues (bad inventory, expired stock).
  const cards = [
    {
      title: isInventoryBad ? "Bad" : "Good",
      subtitle: "Inventory Status",
      icon: ShieldCheck,
      to: "/inventory",
      iconBg: isInventoryBad ? "bg-[#FDECEC]" : "bg-[#E8F6FD]",
      iconColor: isInventoryBad ? "text-[#E74C3C]" : "text-primary",
    },
    {
      title: medicinesAvailable,
      subtitle: "Medicines Available",
      icon: Pill,
      to: "/medicines",
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-primary",
    },
    {
      title: expiredStockCount,
      subtitle: "Expired Medicines",
      icon: TriangleAlert,
      to: "/expired-medicines",
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
    },
    {
      title: pendingCount,
      subtitle: "Pending Prescriptions",
      icon: FileText,
      to: "/prescriptions",
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-primary",
    },
  ];

  // Show the 5 oldest pending prescriptions so the pharmacist sees the work that's been
  // waiting longest first. Extract only needed fields to keep the table lightweight.
  const rows = useMemo(
    () =>
      [...pendingPrescriptions]
        .sort((a, b) => {
          // Sort by queuedAt (oldest first) so longest-waiting prescriptions appear first
          const aTime = a.queuedAt ? new Date(a.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.queuedAt ? new Date(b.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        })
        .slice(0, 5)
        .map((p) => ({
          pid: p.pid,
          dt: p.dt,
          doctor: p.doctorName || p.doctorId || "-",
        })),
    [pendingPrescriptions]
  );

  // Find the next prescription in queue (earliest queuedAt time) so the token display
  // shows which patient to call first. This helps organize the dispensing workflow.
  const currentToken = useMemo(() => {
    if (pendingPrescriptions.length === 0) return "--";

    const firstQueued = [...pendingPrescriptions].sort((a, b) => {
      const aTime = a.queuedAt ? new Date(a.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.queuedAt ? new Date(b.queuedAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    })[0];

    return firstQueued?.tokenNo ?? "--";
  }, [pendingPrescriptions]);

  const tableColumns = [
    { key: "pid",    label: "Patient ID",  className: ""           },
    { key: "dt",     label: "Date & Time", className: ""           },
    { key: "doctor", label: "Doctor",      className: ""           },
    { key: "action", label: "Action",      className: "text-right" },
  ];

  return (
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Dashboard</h1>

        {/* Display key metrics at the top so the pharmacist gets a bird's-eye view of operations at a glance. */}
        <StatCardsGrid cards={cards} className="mt-6" />

        {/* Table + Right column */}
        <div className="mt-6 grid grid-cols-12 gap-6 items-start">
          {/* Pending Prescriptions Table */}
          <section className="col-span-12 xl:col-span-8">
            <h2 className="mb-3 text-lg font-extrabold text-slate-900">
              Pending Prescriptions
            </h2>

            <div className="rounded-2xl bg-white shadow-card">
              {/* Header */}
              <div className="px-6 py-4">
                <div className="grid grid-cols-[140px_220px_1fr_170px] text-sm font-bold text-slate-700">
                  {tableColumns.map((col) => (
                      <div key={col.key} className={col.className}>
                        {col.label}
                      </div>
                  ))}
                </div>
              </div>

              <div className="h-px bg-slate-200" />

              {/* Rows: make scrollable so dashboard stays compact even with many prescriptions. */}
              <div className="max-h-[360px] overflow-y-auto px-6 py-2">
                {rows.length === 0 && (
                  <div className="py-8 text-center text-sm font-semibold text-slate-500">
                    No pending prescriptions found.
                  </div>
                )}
                {rows.map((r, idx) => (
                    <div
                        key={`${r.pid}-${idx}`}
                        className="grid grid-cols-[140px_220px_1fr_170px] items-center py-4 text-sm text-slate-700"
                    >
                      <div className="font-semibold">{r.pid}</div>
                      <div className="text-slate-600">{r.dt}</div>
                      <div>{r.doctor}</div>
                      <div className="text-right">
                        <Link
                            to={`/prescription/${r.pid}`}
                            className="inline-flex items-center gap-2 font-semibold text-primary hover:opacity-90"
                        >
                          View Full Detail <ChevronRight size={16} />
                        </Link>
                      </div>
                    </div>
                ))}
              </div>
            </div>
          </section>

          {/* Calendar + Token display: desktop-only sidebar that shows queue info and date context. */}
          <section className="col-span-12 xl:col-span-4 space-y-6 mt-10">
            <CalendarCard />
            <TokenCards currentToken={currentToken} toDispense={pendingCount} />
          </section>
        </div>
      </div>
  );
}