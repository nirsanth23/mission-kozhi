import React, { useCallback, useEffect, useMemo, useState } from "react";
import { X, Mail, User, GraduationCap, FileText, ClipboardList, BedDouble, MapPin, CalendarCheck, Clock } from "lucide-react";
import { getAuthHeaders } from "../services/receptionistService";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const monthLabels = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dayKeyOrder  = ["mon","tue","wed","thu","fri","sat","sun"];
const dayLabelOrder = ["MON","TUE","WED","THU","FRI","SAT","SUN"];

// ─── date helpers ────────────────────────────────────────────────────────────

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function toLocalDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getCurrentWeekState() {
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  return {
    weekStart: addDays(now, -mondayOffset),
    activeDayIndex: Math.min(mondayOffset, 6),
  };
}

function formatDateRange(startDate, mode, activeDayIndex) {
  if (mode === "daily") {
    const d = addDays(startDate, activeDayIndex);
    return `${monthLabels[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  const end = addDays(startDate, 6);
  return `${monthLabels[startDate.getMonth()]} ${startDate.getDate()} – ${monthLabels[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
}

// ─── small icon components ────────────────────────────────────────────────────

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 opacity-60">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
function ChevronLeft() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path d="M7.5 15L12.5 10L7.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ─── status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    Available:     { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500", pulse: true },
    "Fully Booked":{ bg: "bg-amber-50",   text: "text-amber-700",   dot: "bg-amber-500",  pulse: false },
    "On Leave":    { bg: "bg-blue-50",    text: "text-blue-600",    dot: "bg-blue-400",   pulse: false },
    Unavailable:   { bg: "bg-gray-100",   text: "text-gray-500",    dot: "bg-gray-400",   pulse: false },
  };
  const s = map[status] || map.Unavailable;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${s.bg} ${s.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${s.pulse ? "animate-pulse" : ""}`} />
      {status}
    </span>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

export default function DoctorSchedule() {
  const initial = useMemo(() => getCurrentWeekState(), []);

  // ── view state
  const [viewMode, setViewMode]         = useState("weekly");
  const [weekStart, setWeekStart]       = useState(initial.weekStart);
  const [activeDayIdx, setActiveDayIdx] = useState(initial.activeDayIndex);
  const [activeSlotIndices, setActiveSlotIndices] = useState({});

  // ── filter state
  const [departments, setDepartments]             = useState(["ALL DEPARTMENTS"]);
  const [selectedDept, setSelectedDept]           = useState("ALL DEPARTMENTS");
  const [statusFilter, setStatusFilter]           = useState("ALL");
  const [isDeptOpen, setIsDeptOpen]               = useState(false);
  const [isStatusOpen, setIsStatusOpen]           = useState(false);

  // ── data state (one entry per day when weekly, single array when daily)
  // We cache data per day key to avoid re-fetching when switching days
  const [cache, setCache]           = useState({});   // { "YYYY-MM-DD": { doctors, stats } }
  const [isLoading, setIsLoading]   = useState(false);

  // ── modal state
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [isModalOpen, setIsModalOpen]       = useState(false);

  // ── summary stats (from today's date or active day)
  const [stats, setStats] = useState(null);

  // ── fetch departments once
  useEffect(() => {
    fetch(`${API_HOST}/api/doctors/specializations`, { headers: getAuthHeaders() })
      .then(r => r.ok ? r.json() : [])
      .then(data => setDepartments(["ALL DEPARTMENTS", ...data]))
      .catch(() => {});
  }, []);

  // ── build list of dates to fetch based on viewMode
  const datesToFetch = useMemo(() => {
    if (viewMode === "daily") {
      return [toLocalDateString(addDays(weekStart, activeDayIdx))];
    }
    return dayKeyOrder.map((_, i) => toLocalDateString(addDays(weekStart, i)));
  }, [viewMode, weekStart, activeDayIdx]);

  // ── fetch missing dates
  useEffect(() => {
    const missing = datesToFetch.filter(d => !cache[d]);
    if (missing.length === 0) return;

    setIsLoading(true);
    const dept = selectedDept === "ALL DEPARTMENTS" ? "" : selectedDept;

    Promise.all(
      missing.map(dateStr =>
        fetch(`${API_HOST}/api/doctor-schedules?date=${dateStr}${dept ? `&department=${encodeURIComponent(dept)}` : ""}`, { headers: getAuthHeaders() })
          .then(r => r.ok ? r.json() : { doctors: [], stats: null })
          .then(data => ({ dateStr, data }))
          .catch(() => ({ dateStr, data: { doctors: [], stats: null } }))
      )
    ).then(results => {
      setCache(prev => {
        const next = { ...prev };
        results.forEach(({ dateStr, data }) => { next[dateStr] = data; });
        return next;
      });
      setIsLoading(false);
    });
  }, [datesToFetch, selectedDept]);

  // ── when dept changes, clear cache so data is re-fetched with new filter
  useEffect(() => {
    setCache({});
  }, [selectedDept]);

  // ── derive active day string
  const activeDateStr = useMemo(
    () => toLocalDateString(addDays(weekStart, activeDayIdx)),
    [weekStart, activeDayIdx]
  );

  // ── stats always from active day (or first cached day in weekly)
  useEffect(() => {
    const entry = cache[activeDateStr];
    if (entry?.stats) setStats(entry.stats);
  }, [cache, activeDateStr]);

  // ── compute doctors to show per day
  const doctorsByDay = useMemo(() => {
    const STATUS_FILTERS = ["ALL", "Available", "Fully Booked", "On Leave", "Unavailable"];
    const apply = (doctors = []) => {
      if (statusFilter === "ALL") return doctors;
      return doctors.filter(d => d.status === statusFilter);
    };

    if (viewMode === "daily") {
      return { [activeDateStr]: apply(cache[activeDateStr]?.doctors) };
    }
    const result = {};
    datesToFetch.forEach(dateStr => {
      result[dateStr] = apply(cache[dateStr]?.doctors);
    });
    return result;
  }, [cache, datesToFetch, viewMode, activeDateStr, statusFilter]);

  // ── day header meta
  const dayHeaders = useMemo(
    () => dayKeyOrder.map((key, idx) => {
      const d = addDays(weekStart, idx);
      return {
        key,
        label: dayLabelOrder[idx],
        date: String(d.getDate()),
        dateStr: toLocalDateString(d),
        active: idx === activeDayIdx,
        weekend: key === "sat" || key === "sun",
      };
    }),
    [weekStart, activeDayIdx]
  );

  const visibleDayHeaders = viewMode === "daily" ? [dayHeaders[activeDayIdx]] : dayHeaders;

  // ── collect all unique doctors across the week (for weekly grid rows)
  const allDoctorNames = useMemo(() => {
    const set = new Set();
    Object.values(doctorsByDay).forEach(arr => (arr || []).forEach(d => set.add(d.name)));
    return Array.from(set).sort();
  }, [doctorsByDay]);

  // ── nav handlers
  function handlePrev() {
    if (viewMode === "daily") {
      if (activeDayIdx > 0) { setActiveDayIdx(p => p - 1); return; }
      setWeekStart(p => addDays(p, -7));
      setActiveDayIdx(6);
    } else {
      setWeekStart(p => addDays(p, -7));
    }
  }
  function handleNext() {
    if (viewMode === "daily") {
      if (activeDayIdx < 6) { setActiveDayIdx(p => p + 1); return; }
      setWeekStart(p => addDays(p, 7));
      setActiveDayIdx(0);
    } else {
      setWeekStart(p => addDays(p, 7));
    }
  }

  const dateDisplayText = formatDateRange(weekStart, viewMode, activeDayIdx);

  const STATUS_OPTIONS = ["ALL", "Available", "Fully Booked", "On Leave", "Unavailable"];

  // ── helper: lookup a doctor's data for a given date
  function getDoctorForDay(name, dateStr) {
    return (doctorsByDay[dateStr] || []).find(d => d.name === name) || null;
  }

  // ── slot range pill
  function SlotRangePill({ doc }) {
    if (!doc) return <div className="h-[54px]" />;
    const { status, availableSlots, availableSlotsRange, dutySlots } = doc;
    if (status === "On Leave") {
      return (
        <div className="flex flex-col items-center gap-1">
          <span className="text-[11px] font-bold text-blue-500 bg-blue-50 rounded-full px-2 py-0.5">On Leave</span>
        </div>
      );
    }
    if (status === "Unavailable") {
      return <div className="flex items-center justify-center"><span className="text-[11px] text-gray-400">—</span></div>;
    }

    if (dutySlots && dutySlots.length > 1) {
      const activeIdx = activeSlotIndices[`${doc.doctorId || doc.name}_${doc.date}`] || 0;
      const currentSlot = dutySlots[activeIdx];
      const slotAvail = currentSlot.availableSlots;
      const slotMax = currentSlot.maxSlots;
      const slotRange = currentSlot.timeRange;
      const slotStatus = currentSlot.status;

      let slotsLeftColor = "text-emerald-700";
      let countText = `${slotAvail} / ${slotMax}`;

      if (slotStatus === "Fully Booked") {
        slotsLeftColor = "text-red-600";
        countText = "Full";
      } else if (slotStatus === "Unavailable") {
        slotsLeftColor = "text-gray-500";
        countText = "Unavailable";
      }

      return (
        <div className="flex flex-col items-center w-full px-1">
          <div className="flex flex-col items-center gap-0.5">
            <p className={`text-[13px] font-bold ${slotsLeftColor}`}>{countText}</p>
            <p className="text-[9px] font-bold text-slate-500 tracking-tight">slots left</p>
            {slotRange && (
              <p className="text-[10px] text-gray-400 text-center leading-tight whitespace-nowrap">{slotRange}</p>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 mt-1.5 pt-1 w-full border-t border-slate-100">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlotIndices(prev => ({
                  ...prev,
                  [`${doc.doctorId || doc.name}_${doc.date}`]: (activeIdx - 1 + dutySlots.length) % dutySlots.length
                }));
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition cursor-pointer"
              title="Previous shift"
            >
              <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5 stroke-[2.5px] stroke-current">
                <path d="M12.5 15L7.5 10L12.5 5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <span className="text-[10px] font-extrabold text-slate-500 select-none">
              {activeIdx + 1}/{dutySlots.length}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlotIndices(prev => ({
                  ...prev,
                  [`${doc.doctorId || doc.name}_${doc.date}`]: (activeIdx + 1) % dutySlots.length
                }));
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition cursor-pointer"
              title="Next shift"
            >
              <svg viewBox="0 0 20 20" fill="none" className="h-3.5 w-3.5 stroke-[2.5px] stroke-current">
                <path d="M7.5 15L12.5 10L7.5 5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      );
    }

    if (status === "Fully Booked") {
      return (
        <div className="flex flex-col items-center gap-1">
          <span className="text-[11px] font-bold text-red-500 bg-red-50 rounded-full px-2 py-0.5">Full</span>
          {availableSlotsRange && availableSlotsRange !== "No active slots" && (
            <span className="text-[10px] text-gray-400 text-center leading-tight">{availableSlotsRange}</span>
          )}
        </div>
      );
    }
    // Available
    return (
      <div className="flex flex-col items-center gap-1">
        <p className="text-[15px] font-bold text-emerald-700">{availableSlots}</p>
        <p className="text-[10px] font-bold text-emerald-600 tracking-tight">slots left</p>
        {availableSlotsRange && availableSlotsRange !== "No active slots" && (
          <p className="text-[10px] text-gray-400 text-center leading-tight whitespace-nowrap">{availableSlotsRange}</p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div className="py-6">
        {/* ── Header row ── */}
        <div className="px-8 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <h1 className="text-2xl font-bold text-gray-900">Doctor Schedule</h1>

          <div className="flex flex-wrap items-center gap-4">

            {/* Department filter */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setIsDeptOpen(p => !p); setIsStatusOpen(false); }}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-gray-700 shadow-sm transition-all hover:border-[#53B4E4]/30 hover:bg-gray-50"
              >
                {selectedDept === "ALL DEPARTMENTS" ? "All Departments" : selectedDept}
                <ChevronDown />
              </button>
              {isDeptOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsDeptOpen(false)} />
                  <div className="absolute left-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-xl">
                    {departments.map(dept => (
                      <button key={dept} type="button"
                        onClick={() => { setSelectedDept(dept); setIsDeptOpen(false); }}
                        className={`w-full px-4 py-2 text-left text-xs font-semibold transition-colors hover:bg-gray-50 ${selectedDept === dept ? "bg-[#53B4E4]/5 text-[#53B4E4]" : "text-gray-600"}`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Status filter */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setIsStatusOpen(p => !p); setIsDeptOpen(false); }}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-gray-700 shadow-sm transition-all hover:border-[#53B4E4]/30 hover:bg-gray-50"
              >
                {statusFilter === "ALL" ? "All Statuses" : statusFilter}
                <ChevronDown />
              </button>
              {isStatusOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsStatusOpen(false)} />
                  <div className="absolute left-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-xl">
                    {STATUS_OPTIONS.map(s => (
                      <button key={s} type="button"
                        onClick={() => { setStatusFilter(s); setIsStatusOpen(false); }}
                        className={`w-full px-4 py-2 text-left text-xs font-semibold transition-colors hover:bg-gray-50 ${statusFilter === s ? "bg-[#53B4E4]/5 text-[#53B4E4]" : "text-gray-600"}`}
                      >
                        {s === "ALL" ? "All Statuses" : s}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Date nav */}
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-1.5 shadow-sm">
              <button type="button" onClick={handlePrev} className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"><ChevronLeft /></button>
              <span className="min-w-[150px] text-center text-xs font-semibold tracking-wide text-gray-700">{dateDisplayText}</span>
              <button type="button" onClick={handleNext} className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"><ChevronRight /></button>
            </div>

            {/* Weekly / Daily toggle */}
            <div className="flex rounded-xl bg-gray-100 p-1 shadow-inner">
              {["weekly","daily"].map(m => (
                <button key={m} type="button" onClick={() => setViewMode(m)}
                  className={`rounded-lg px-5 py-1.5 text-[10px] font-bold tracking-widest transition-all ${viewMode === m ? "bg-white text-[#53B4E4] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Stats row (active day) ── */}
        {stats && (
          <div className="mt-5 px-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Available",     value: stats.availableDoctors,  color: "text-emerald-600", bg: "bg-emerald-50"  },
              { label: "Fully Booked",  value: stats.fullyBooked,       color: "text-amber-600",   bg: "bg-amber-50"    },
              { label: "On Leave",      value: stats.onLeave,           color: "text-blue-600",    bg: "bg-blue-50"     },
              { label: "Open Slots",    value: stats.openSlots,         color: "text-[#53B4E4]",   bg: "bg-[#53B4E4]/5" },
            ].map(s => (
              <div key={s.label} className={`rounded-2xl ${s.bg} px-5 py-4 flex flex-col gap-1`}>
                <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-[11px] font-bold text-gray-500 tracking-wide">{s.label.toUpperCase()}</p>
              </div>
            ))}
          </div>
        )}

        {/* ── Table ── */}
        <div className="mt-5 px-2">
          {isLoading ? (
            <div className="mt-8 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#53B4E4] border-t-transparent" />
            </div>
          ) : (
            <div className="rounded-xl bg-white pt-4 shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
              <div className="overflow-x-auto px-2 pb-4 no-scrollbar">
                <div className={`overflow-hidden rounded-2xl border border-gray-200 bg-white ${viewMode === "daily" ? "mx-auto w-full max-w-[560px]" : "w-full min-w-[980px]"}`}>

                  {/* header row */}
                  <div className={`grid border-b border-gray-200 bg-[#F1F1F1] ${viewMode === "daily" ? "grid-cols-[1.8fr_minmax(0,1fr)]" : "grid-cols-[1.8fr_repeat(7,minmax(0,1fr))]"}`}>
                    <div className="border-r border-gray-200 px-6 py-4 text-[11px] font-semibold tracking-[0.22em] text-gray-500">SPECIALIST</div>
                    {visibleDayHeaders.map(day => (
                      <div key={day.key} className={`border-r border-gray-200 px-2 py-3 text-center last:border-r-0 ${day.weekend ? "bg-gray-50/60" : ""}`}>
                        <p className="text-[11px] font-semibold tracking-[0.18em] text-gray-500">{day.label}</p>
                        <p className={`mt-1 text-[28px] font-bold leading-none ${day.active ? "text-[#53B4E4]" : "text-gray-900"}`}>{day.date}</p>
                      </div>
                    ))}
                  </div>

                  {/* doctor rows */}
                  {allDoctorNames.length === 0 ? (
                    <div className="px-6 py-14 text-center text-sm font-medium text-gray-500">
                      No doctors match the current filters.
                    </div>
                  ) : (
                    allDoctorNames.map(name => {
                      // Get any one entry to get static doctor info
                      const anyDoc = Object.values(doctorsByDay).flat().find(d => d?.name === name);

                      return (
                        <div key={name} className={`grid border-b border-gray-200 last:border-b-0 ${viewMode === "daily" ? "grid-cols-[1.8fr_minmax(0,1fr)]" : "grid-cols-[1.8fr_repeat(7,minmax(0,1fr))]"}`}>
                          {/* specialist cell */}
                          <div className="border-r border-gray-200 px-6 py-6">
                            <button
                              type="button"
                              onClick={() => {
                                const doc = getDoctorForDay(name, activeDateStr) || anyDoc;
                                if (doc) { setSelectedDoctor(doc); setIsModalOpen(true); }
                              }}
                              className="text-[17px] font-semibold text-gray-900 hover:text-[#53B4E4] hover:underline cursor-pointer text-left leading-tight"
                            >
                              Dr. {name}
                            </button>
                            {anyDoc && (
                              <p className="mt-1.5 text-[11px] font-bold tracking-[0.18em] text-[#53B4E4] uppercase">{anyDoc.specialization}</p>
                            )}
                            {anyDoc?.roomNumber && anyDoc.roomNumber !== "N/A" && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
                                <BedDouble size={11} /> Room {anyDoc.roomNumber}
                              </p>
                            )}
                          </div>

                          {/* day cells */}
                          {visibleDayHeaders.map(day => {
                            const doc = getDoctorForDay(name, day.dateStr);
                            return (
                              <div key={`${name}-${day.key}`} className={`border-r border-gray-200 px-1 py-5 last:border-r-0 flex items-center justify-center ${day.weekend ? "bg-gray-50/40" : ""}`}>
                                <SlotRangePill doc={doc} />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Doctor Profile Modal ── */}
      {isModalOpen && selectedDoctor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* banner */}
            <div className="relative h-28 bg-gradient-to-r from-[#53B4E4]/20 to-[#53B4E4]/5 border-b border-gray-100">
              <button onClick={() => setIsModalOpen(false)} className="absolute right-4 top-4 p-2 bg-white/80 hover:bg-white rounded-full text-gray-500 hover:text-red-500 transition-all shadow-sm z-20">
                <X size={20} />
              </button>
              <div className="absolute -bottom-12 left-8 flex items-end gap-5">
                <div className="h-28 w-28 rounded-2xl bg-white p-1.5 shadow-lg overflow-hidden border border-gray-100">
                  {selectedDoctor.profilePic ? (
                    <img src={selectedDoctor.profilePic} alt={selectedDoctor.name} className="h-full w-full object-cover rounded-xl" />
                  ) : (
                    <div className="h-full w-full bg-[#53B4E4]/10 rounded-xl flex items-center justify-center text-[#53B4E4]">
                      <User size={44} />
                    </div>
                  )}
                </div>
                <div className="pb-2">
                  <h2 className="text-xl font-bold text-gray-900 leading-tight">Dr. {selectedDoctor.name}</h2>
                  <p className="text-[#53B4E4] font-bold tracking-wider text-xs mt-1 uppercase">{selectedDoctor.specialization}</p>
                </div>
              </div>
            </div>

            <div className="pt-16 px-8 pb-8">
              {/* status + quick stats */}
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <StatusBadge status={selectedDoctor.status} />
                {selectedDoctor.roomNumber && selectedDoctor.roomNumber !== "N/A" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 rounded-full px-3 py-1">
                    <BedDouble size={12} /> Room {selectedDoctor.roomNumber}
                  </span>
                )}
                {selectedDoctor.wardUnit && selectedDoctor.wardUnit !== "N/A" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 rounded-full px-3 py-1">
                    <MapPin size={12} /> {selectedDoctor.wardUnit}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* left */}
                <div className="space-y-5">
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <CalendarCheck size={13} className="text-[#53B4E4]" /> Today's Schedule
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 font-medium">Available Slots</span>
                        <span className="font-bold text-emerald-600">{selectedDoctor.availableSlots ?? "—"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 font-medium">Slot Range</span>
                        <span className="font-semibold text-gray-700 text-right max-w-[160px]">{selectedDoctor.availableSlotsRange || "—"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 font-medium">Appointments</span>
                        <span className="font-bold text-gray-800">{selectedDoctor.todaysAppointments ?? "—"}</span>
                      </div>
                    </div>

                    {selectedDoctor.dutySlots && selectedDoctor.dutySlots.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                          <Clock size={13} className="text-[#53B4E4]" /> Duty Shift Details
                        </h4>
                        <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                          {selectedDoctor.dutySlots.map((s, idx) => (
                            <div key={idx} className="flex justify-between items-center bg-gray-50 p-2.5 rounded-xl text-xs font-medium text-gray-600 border border-gray-100">
                              <span className="font-semibold text-gray-700">{s.timeRange}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'Fully Booked' ? 'bg-red-50 text-red-600' : s.status === 'Unavailable' ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-700'}`}>
                                {s.status === 'Fully Booked' ? 'Full' : s.status === 'Unavailable' ? 'Unavailable' : `${s.availableSlots} / ${s.maxSlots} slots`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <Clock size={13} className="text-[#53B4E4]" /> Next Available
                    </h3>
                    <p className="text-sm font-semibold text-gray-800">
                      {selectedDoctor.nextAvailableTime && selectedDoctor.nextAvailableTime !== "N/A"
                        ? `${selectedDoctor.nextAvailableDate ?? ""} at ${selectedDoctor.nextAvailableTime}`
                        : "N/A"}
                    </p>
                  </div>
                </div>

                {/* right */}
                <div className="space-y-5">
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <GraduationCap size={13} className="text-[#53B4E4]" /> Qualifications
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed font-medium">
                      {selectedDoctor.qualifications || "No qualifications listed."}
                    </p>
                  </div>

                  {selectedDoctor.notes && (
                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                        <ClipboardList size={13} className="text-[#53B4E4]" /> Notes
                      </h3>
                      <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <p className="text-xs text-gray-600 leading-relaxed">{selectedDoctor.notes}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-5 border-t border-gray-100 flex justify-end">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 bg-gray-900 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-gray-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
