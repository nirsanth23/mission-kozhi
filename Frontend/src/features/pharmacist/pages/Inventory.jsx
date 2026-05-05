import React, { useMemo } from "react";
import { useMedicines } from "../context/MedicineContext.jsx";
import StatCardsGrid from "../components/StatCardsGrid.jsx";
import { getInventoryMetrics } from "../utils/inventoryMetrics.js";
import {
  ShieldCheck,
  Pill,
  Layers,
  TriangleAlert,
} from "lucide-react";

export default function Inventory() {
  const { medicines, groups } = useMedicines();

  const { medicinesAvailable, groupsCount, lowStockCount, expiredStockCount, isInventoryBad } = useMemo(
    () => getInventoryMetrics(medicines, groups),
    [medicines, groups]
  );

  const cards = [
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
      subtitle: "Low Stocks",
      icon: TriangleAlert,
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
      to: "/low-stocks",
    },
    {
      title: expiredStockCount,
      subtitle: "Expired Medicines",
      icon: TriangleAlert,
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
      to: "/expired-medicines",
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">Inventory</h1>

      <StatCardsGrid cards={cards} className="mt-8" gapClassName="gap-8" />
    </div>
  );
}
