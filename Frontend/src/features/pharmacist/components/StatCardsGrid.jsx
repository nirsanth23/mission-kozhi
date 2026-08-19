import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function StatCardsGrid({ cards, className = "", gapClassName = "gap-6" }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 ${gapClassName} ${className}`.trim()}>
      {cards.map((card) => {
        // Keep card behavior flexible so one grid can power multiple pharmacist dashboards.
        const Icon = card.icon;
        const showChevron = card.showChevron !== false;

        return (
          <Link
            key={card.to || card.subtitle}
            to={card.to}
            className="rounded-2xl bg-white shadow-card p-6 transition hover:-translate-y-[1px]"
          >
            <div className="flex items-start justify-between">
              <div
                className={[
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  card.iconBg,
                ].join(" ")}
              >
                <Icon size={20} className={card.iconColor} />
              </div>

              {showChevron && <ChevronRight size={18} className="text-slate-300" />}
            </div>

            <div className="mt-5">
              <p className="text-xl font-extrabold text-slate-900">{card.title}</p>
              <p className="mt-1 text-sm font-semibold text-slate-500">{card.subtitle}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
