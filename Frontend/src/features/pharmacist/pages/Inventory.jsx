import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
  ShieldCheck,
  Pill,
  Layers,
  TriangleAlert,
  ChevronRight,
} from "lucide-react";

const SHORTAGE_THRESHOLD = 100;

export default function Inventory() {
  const { medicines, groups } = useMedicines();

  const medicinesAvailable = useMemo(() => medicines.length, [medicines]);
  const groupsCount = useMemo(() => groups.length, [groups]);
  const lowStockCount = useMemo(
    () => medicines.filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD).length,
    [medicines]
  );
  const expiredStockCount = useMemo(
    () => medicines.filter((m) => (m.expiredStock ?? 0) > 0).length,
    [medicines]
  );
  const isInventoryBad = lowStockCount > 0 || expiredStockCount > 0;

  const cards = [
    {
      title: isInventoryBad ? "Bad" : "Good",
      subtitle: "Inventory Status",
      icon: ShieldCheck,
      iconBg: isInventoryBad ? "bg-[#FDECEC]" : "bg-[#E8F6FD]",
      iconColor: isInventoryBad ? "text-[#E74C3C]" : "text-[#53B4E4]",
      to: "/inventory",
    },
    {
      title: medicinesAvailable,
      subtitle: "Medicines Available",
      icon: Pill,
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-[#53B4E4]",
      to: "/medicines",
    },
    {
      title: groupsCount,
      subtitle: "Medicines Groups",
      icon: Layers,
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-[#53B4E4]",
      to: "/medicine-groups",
    },
    {
      title: lowStockCount,
      subtitle: "Medicine Shortage",
      icon: TriangleAlert,
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
      to: "/expired-medicines",
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">Inventory</h1>

      <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-4">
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
    </div>
  );
}
