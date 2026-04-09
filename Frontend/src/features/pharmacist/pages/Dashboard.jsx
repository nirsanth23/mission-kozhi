import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import CalendarCard from "../components/CalendarCard.jsx";
import TokenCards from "../components/TokenCards.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
  ShieldCheck,
  Pill,
  TriangleAlert,
  FileText,
  ChevronRight,
} from "lucide-react";

// Threshold below which a medicine is considered "shortage"
const SHORTAGE_THRESHOLD = 100;

export default function Dashboard() {
  const { medicines } = useMedicines();

  const medicinesAvailable = useMemo(() => medicines.length, [medicines]);

  const medicineShortage = useMemo(
      () => medicines.filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD).length,
      [medicines]
  );

  const cards = [
    {
      title: "Good",
      subtitle: "Inventory Status",
      icon: ShieldCheck,
      to: "/inventory",
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-primary",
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
      title: medicineShortage,
      subtitle: "Medicine Shortage",
      icon: TriangleAlert,
      to: "/expired-medicines",
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
    },
    {
      title: "67",
      subtitle: "Pending Prescriptions",
      icon: FileText,
      to: "/pending-prescriptions",
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-primary",
    },
  ];

  // Table data
  const rows = [
    { pid: "HMS01", dt: "01 Dec 2021 10:25", doctor: "Sundar" },
    { pid: "HMS02", dt: "02 Dec 2021 18:25", doctor: "Jegan" },
    { pid: "HMS03", dt: "03 Dec 2021 18:25", doctor: "Francis" },
    { pid: "HMS04", dt: "05 Dec 2021 18:25", doctor: "George" },
    { pid: "HMS05", dt: "09 Dec 2021 18:25", doctor: "Davidson" },
  ];

  const tableColumns = [
    { key: "pid",    label: "Patient ID",  className: ""           },
    { key: "dt",     label: "Date & Time", className: ""           },
    { key: "doctor", label: "Doctor",      className: ""           },
    { key: "action", label: "Action",      className: "text-right" },
  ];

  return (
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Dashboard</h1>

        {/* Stat Cards */}
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
                <Link
                    key={c.subtitle}
                    to={c.to}
                    className="rounded-2xl bg-white shadow-card p-6 transition hover:-translate-y-[1px]"
                >
                  <div className="flex items-start justify-between">
                    <div
                        className={[
                          "flex h-10 w-10 items-center justify-center rounded-xl",
                          c.iconBg,
                        ].join(" ")}
                    >
                      <Icon size={20} className={c.iconColor} />
                    </div>
                    <ChevronRight size={18} className="text-slate-300" />
                  </div>

                  <div className="mt-5">
                    <p className="text-xl font-extrabold text-slate-900">{c.title}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      {c.subtitle}
                    </p>
                  </div>
                </Link>
            );
          })}
        </div>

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

              {/* Rows */}
              <div className="max-h-[360px] overflow-y-auto px-6 py-2">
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

          {/* Calendar + Tokens */}
          <section className="col-span-12 xl:col-span-4 space-y-6 mt-10">
            <CalendarCard />
            <TokenCards />
          </section>
        </div>
      </div>
  );
}