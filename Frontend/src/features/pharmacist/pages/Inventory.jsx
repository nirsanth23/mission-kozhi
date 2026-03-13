import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Pill,
  Layers,
  TriangleAlert,
  ChevronRight,
} from "lucide-react";

export default function Inventory() {
  const cards = [
    {
      title: "Good",
      subtitle: "Inventory Status",
      icon: ShieldCheck,
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-[#53B4E4]",
      to: "/inventory",
    },
    {
      title: "298",
      subtitle: "Medicines Available",
      icon: Pill,
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-[#53B4E4]",
      to: "/medicines",
    },
    {
      title: "08",
      subtitle: "Medicines Groups",
      icon: Layers,
      iconBg: "bg-[#E8F6FD]",
      iconColor: "text-[#53B4E4]",
      to: "/medicine-groups",
    },
    {
      title: "01",
      subtitle: "Medicine Shortage",
      icon: TriangleAlert,
      iconBg: "bg-[#FDECEC]",
      iconColor: "text-[#E74C3C]",
      to: "/medicines",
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
