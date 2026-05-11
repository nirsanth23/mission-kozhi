import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronRight as Arrow } from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";

export default function CalendarCard() {
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = useMemo(() => new Date(), []);
  const monthTitle = viewDate.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const dow = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  const weeks = useMemo(() => {
    // Build fixed week rows so calendar layout stays stable month to month.
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [
      ...Array(firstDayIndex).fill(""),
      ...Array.from({ length: daysInMonth }, (_, i) => String(i + 1)),
    ];

    while (cells.length % 7 !== 0) {
      cells.push("");
    }

    const builtWeeks = [];
    for (let i = 0; i < cells.length; i += 7) {
      builtWeeks.push(cells.slice(i, i + 7));
    }
    return builtWeeks;
  }, [viewDate]);

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  return (
    <div className="rounded-2xl bg-white shadow-card ring-1 ring-transparent">
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-sm font-extrabold text-slate-900">{monthTitle}</p>
            <Arrow size={16} className="text-slate-300" />
          </div>

          <div className="flex items-center gap-3 text-[#0F2E6B]">
            <PharmacistButton
              variant="icon"
              size="iconSm"
              className="hover:bg-[#e6eeff]"
              onClick={handlePrevMonth}
            >
              <ChevronLeft size={18} />
            </PharmacistButton>
            <PharmacistButton
              variant="icon"
              size="iconSm"
              className="hover:bg-[#e6eeff]"
              onClick={handleNextMonth}
            >
              <ChevronRight size={18} />
            </PharmacistButton>
          </div>
        </div>

        <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-300">
          {dow.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="space-y-2 pb-2">
          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 text-center text-[13px]">
              {week.map((d, di) => {
                const empty = d === "";
                const active =
                  !empty &&
                  Number(d) === today.getDate() &&
                  viewDate.getMonth() === today.getMonth() &&
                  viewDate.getFullYear() === today.getFullYear();
                return (
                  <div key={`${wi}-${di}`} className="flex items-center justify-center">
                    <div
                      className={[
                        "flex h-9 w-9 items-center justify-center rounded-full font-semibold",
                        empty ? "opacity-0" : "text-slate-700 hover:bg-slate-100",
                        active ? "bg-[#e6eeff] text-[#0F2E6B] hover:bg-[#e6eeff]" : "",
                      ].join(" ")}
                    >
                      {d}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
