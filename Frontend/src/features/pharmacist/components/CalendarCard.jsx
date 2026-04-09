import React from "react";
import { ChevronLeft, ChevronRight, ChevronRight as Arrow } from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";

export default function CalendarCard() {
  const monthTitle = "April 2025";
  const dow = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const weeks = [
    ["", "", "1", "2", "3", "4", "5",],
    ["6", "7", "8", "9", "10", "11", "12"],
    ["13", "14", "15", "16", "17", "18", "19"],
    ["20", "21", "22", "23", "24", "25", "26"],
    ["27", "28", "29", "30", "", "", ""],
  ];

  const selected = "20";

  return (
    <div className="rounded-2xl bg-white shadow-card ring-1 ring-transparent">
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-sm font-extrabold text-slate-900">{monthTitle}</p>
            <Arrow size={16} className="text-slate-300" />
          </div>

          <div className="flex items-center gap-3 text-[#53B4E4]">
            <PharmacistButton variant="icon" size="iconSm" className="hover:bg-[#E8F6FD]">
              <ChevronLeft size={18} />
            </PharmacistButton>
            <PharmacistButton variant="icon" size="iconSm" className="hover:bg-[#E8F6FD]">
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
                const active = d === selected;
                return (
                  <div key={`${wi}-${di}`} className="flex items-center justify-center">
                    <div
                      className={[
                        "flex h-9 w-9 items-center justify-center rounded-full font-semibold",
                        empty ? "opacity-0" : "text-slate-700 hover:bg-slate-100",
                        active ? "bg-[#CFEFFF] text-[#53B4E4] hover:bg-[#CFEFFF]" : "",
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
