import React, { useCallback, useEffect, useMemo, useState } from "react";
import { X, Mail, User, GraduationCap, FileText, ClipboardList, BedDouble, MapPin, CalendarCheck, Clock, Phone, Calendar, IdCard, Award, Briefcase } from "lucide-react";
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

// ─── time helpers ────────────────────────────────────────────────────────────

function timeToMinutes(timeStr) {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3].toUpperCase();
  
  if (ampm === "PM" && hours !== 12) {
    hours += 12;
  } else if (ampm === "AM" && hours === 12) {
    hours = 0;
  }
  return hours * 60 + minutes;
}

function isTimeInShift(shiftRangeStr, checkTimeStr) {
  if (!shiftRangeStr || !checkTimeStr) return false;
  const parts = shiftRangeStr.split("-");
  if (parts.length !== 2) return false;
  const startMin = timeToMinutes(parts[0]);
  const endMin = timeToMinutes(parts[1]);
  const targetMin = timeToMinutes(checkTimeStr);
  if (startMin === null || endMin === null || targetMin === null) return false;

  if (startMin <= endMin) {
    return targetMin >= startMin && targetMin <= endMin;
  } else {
    // wraps midnight
    return targetMin >= startMin || targetMin <= endMin;
  }
}

function isDoctorCurrentlyAvailable(doc) {
  if (!doc) return false;
  if (doc.status === "On Leave" || doc.status === "Unavailable") return false;

  // Get current system time formatted as "HH:MM AM/PM"
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  const currentTimeStr = `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${ampm}`;

  if (doc.dutySlots && doc.dutySlots.length > 0) {
    // Find if there is any active slot that covers the current time AND has slots available
    const activeSlot = doc.dutySlots.find(slot => {
      const inShift = isTimeInShift(slot.timeRange, currentTimeStr);
      const hasSlots = slot.availableSlots > 0 && slot.status !== "Fully Booked" && slot.status !== "Unavailable";
      return inShift && hasSlots;
    });
    return !!activeSlot;
  }

  if (doc.availableSlots && doc.availableSlots > 0) {
    if (doc.availableSlotsRange && doc.availableSlotsRange !== "No active slots") {
      return isTimeInShift(doc.availableSlotsRange, currentTimeStr);
    }
    return true;
  }

  return false;
}

function formatRoomName(roomStr) {
  if (!roomStr || roomStr === "N/A") return "";
  const s = String(roomStr).trim();
  if (/^room\b/i.test(s)) {
    return s;
  }
  return `Room ${s}`;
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
  const [showAvailableOnly, setShowAvailableOnly] = useState(false);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    if (mode === "weekly") {
      setShowAvailableOnly(false);
    }
  };

  // ── filter state
  const [departments, setDepartments]             = useState(["ALL DEPARTMENTS"]);
  const [selectedDept, setSelectedDept]           = useState("ALL DEPARTMENTS");
  const [statusFilter, setStatusFilter]           = useState("ALL");
  const [isDeptOpen, setIsDeptOpen]               = useState(false);
  const [searchQuery, setSearchQuery]             = useState("");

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
      .then(data => {
        const filteredDepts = (data || []).filter(d => {
          const s = (d || "").toLowerCase();
          return !s.includes("general medicine") && !s.includes("general surgeon") && !s.includes("general surgery");
        });
        setDepartments(["ALL DEPARTMENTS", ...filteredDepts]);
      })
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
          .then(r => r.ok ? r.json() : { schedules: [], stats: null })
          .then(data => ({ dateStr, data }))
          .catch(() => ({ dateStr, data: { schedules: [], stats: null } }))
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

  // ── compute doctors to show per day (excluding General Medicine & General Surgeon)
  const doctorsByDay = useMemo(() => {
    const apply = (docList = []) => {
      const docs = (docList || []).filter(d => {
        const spec = (d.specialization || d.department || "").toLowerCase();
        return !spec.includes("general medicine") && !spec.includes("general surgeon") && !spec.includes("general surgery");
      });
      if (statusFilter === "ALL") return docs;
      return docs.filter(d => d.status === statusFilter);
    };

    if (viewMode === "daily") {
      const entry = cache[activeDateStr];
      return { [activeDateStr]: apply(entry?.schedules || entry?.doctors) };
    }
    const result = {};
    datesToFetch.forEach(dateStr => {
      const entry = cache[dateStr];
      result[dateStr] = apply(entry?.schedules || entry?.doctors);
    });
    return result;
  }, [cache, datesToFetch, viewMode, activeDateStr, statusFilter]);

  // ── day header meta
  const dayHeaders = useMemo(
    () => {
      const todayStr = toLocalDateString(new Date());
      return dayKeyOrder.map((key, idx) => {
        const d = addDays(weekStart, idx);
        const dateStr = toLocalDateString(d);
        return {
          key,
          label: dayLabelOrder[idx],
          date: String(d.getDate()),
          dateStr,
          active: idx === activeDayIdx,
          isToday: dateStr === todayStr,
          weekend: key === "sat" || key === "sun",
        };
      });
    },
    [weekStart, activeDayIdx]
  );

  const visibleDayHeaders = viewMode === "daily" ? [dayHeaders[activeDayIdx]] : dayHeaders;

  // ── collect all unique doctors across the week (for weekly grid rows)
  const allDoctorNames = useMemo(() => {
    const set = new Set();
    Object.values(doctorsByDay).forEach(arr => (arr || []).forEach(d => {
      // Check if matches available only filter
      let matchesAvailable = true;
      if (viewMode === "daily" && showAvailableOnly) {
        matchesAvailable = isDoctorCurrentlyAvailable(d);
      }
      
      // Check if matches search query
      let matchesSearch = true;
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = d.name && d.name.toLowerCase().includes(query);
        const idMatch = d.doctorId && d.doctorId.toLowerCase().includes(query);
        matchesSearch = nameMatch || idMatch;
      }
      
      if (matchesAvailable && matchesSearch) {
        set.add(d.name);
      }
    }));
    return Array.from(set).sort();
  }, [doctorsByDay, viewMode, showAvailableOnly, searchQuery]);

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

  function handleToday() {
    const fresh = getCurrentWeekState();
    setWeekStart(fresh.weekStart);
    setActiveDayIdx(fresh.activeDayIndex);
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
      let countText = `${slotAvail}`;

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
            <p className={`text-[18px] font-bold ${slotsLeftColor}`}>{countText}</p>
            <p className="text-[9px] font-bold text-slate-500 tracking-tight">slots left</p>
            {slotRange && (
              <p className="text-[12px] text-slate-600 text-center leading-tight whitespace-nowrap">{slotRange}</p>
            )}
          </div>

          <div className="absolute bottom-1 right-1 flex items-center gap-[2px]">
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
              <svg viewBox="0 0 20 20" fill="none" className="h-2.5 w-2.5 stroke-[2.5px] stroke-current">
                <path d="M12.5 15L7.5 10L12.5 5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <span className="text-[8px] font-extrabold text-slate-500 select-none leading-none">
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
              <svg viewBox="0 0 20 20" fill="none" className="h-2.5 w-2.5 stroke-[2.5px] stroke-current">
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
            <span className="text-[12px] text-slate-600 text-center leading-tight whitespace-nowrap">{availableSlotsRange}</span>
          )}
        </div>
      );
    }
    // Available
    return (
      <div className="flex flex-col items-center gap-1">
        <p className="text-[20px] font-bold text-emerald-700">{availableSlots}</p>
        <p className="text-[9px] font-bold text-slate-500 tracking-tight">slots left</p>
        {availableSlotsRange && availableSlotsRange !== "No active slots" && (
          <p className="text-[12px] text-slate-600 text-center leading-tight whitespace-nowrap">{availableSlotsRange}</p>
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
        <div className="px-8 space-y-6">
          {/* Row 1: Heading & Subtitle */}
          <div>
            <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Poppins',sans-serif]">Doctor Schedule</h1>
            <p className="text-[#6B7280] text-[14px] font-normal whitespace-nowrap">View weekly and daily doctor schedules, shifts, and slot availability details.</p>
          </div>

          {/* Row 2: Search Bar & Buttons */}
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            {/* Search Bar */}
            <div className="relative w-full max-w-xs">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-[#061E8A]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by doctor name or ID..."
                className="w-full pl-9 pr-8 py-2 text-xs font-semibold bg-white border border-gray-200 rounded-[8px] text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#061E8A]/50 focus:ring-1 focus:ring-[#061E8A]/50 transition shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-red-500 transition cursor-pointer"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {/* Buttons Group */}
            <div className="flex flex-wrap items-center gap-4">
              {/* Department filter */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => { setIsDeptOpen(p => !p); }}
                  className="flex items-center gap-2 rounded-[8px] border border-gray-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-gray-700 shadow-sm transition-all hover:border-[#061E8A]/30 hover:bg-gray-50 whitespace-nowrap"
                >
                  {selectedDept === "ALL DEPARTMENTS" ? "All Departments" : selectedDept}
                  <ChevronDown />
                </button>
                {isDeptOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsDeptOpen(false)} />
                    <div className="absolute left-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-[8px] border border-gray-100 bg-white py-1 shadow-xl">
                      {departments.map(dept => (
                        <button key={dept} type="button"
                          onClick={() => { setSelectedDept(dept); setIsDeptOpen(false); }}
                          className={`w-full px-4 py-2 text-left text-xs font-semibold transition-colors hover:bg-gray-50 ${selectedDept === dept ? "bg-[#061E8A]/5 text-[#061E8A]" : "text-gray-600"}`}
                        >
                          {dept}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Date nav */}
              <div className="flex items-center gap-2 rounded-[8px] border border-gray-200 bg-white px-2 py-1.5 shadow-sm">
                <button type="button" onClick={handlePrev} className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"><ChevronLeft /></button>
                <span className="min-w-[150px] text-center text-xs font-semibold tracking-wide text-gray-700">{dateDisplayText}</span>
                <button type="button" onClick={handleNext} className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"><ChevronRight /></button>
              </div>

              {/* Today Button */}
              <button
                type="button"
                onClick={handleToday}
                className="flex items-center justify-center rounded-[8px] border border-gray-200 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-gray-700 shadow-sm transition-all hover:border-[#061E8A]/30 hover:bg-gray-50 cursor-pointer"
              >
                Today
              </button>

              {/* Weekly / Daily toggle */}
              <div className="flex rounded-[8px] bg-gray-100 p-1 shadow-inner">
                {["weekly","daily"].map(m => (
                  <button key={m} type="button" onClick={() => handleViewModeChange(m)}
                    className={`rounded-lg px-5 py-1.5 text-[10px] font-bold tracking-widest transition-all ${viewMode === m ? "bg-white text-[#061E8A] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Available button for daily mode */}
              {viewMode === "daily" && (
                <button
                  type="button"
                  onClick={() => setShowAvailableOnly(p => !p)}
                  className={`flex items-center justify-center gap-2 rounded-[8px] border px-4 py-2 text-xs font-semibold tracking-wide shadow-sm transition-all cursor-pointer ${
                    showAvailableOnly
                      ? "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600"
                      : "bg-white text-gray-700 border-gray-200 hover:border-emerald-500/30 hover:bg-emerald-50/10"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full transition-all ${showAvailableOnly ? "bg-white" : "bg-emerald-500"}`} />
                  Available
                </button>
              )}
            </div>
          </div>
        </div>


        {/* ── Table ── */}
        <div className="mt-5 px-2">
          {isLoading ? (
            <div className="mt-8 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#061E8A] border-t-transparent" />
            </div>
          ) : (
            <div className="pt-2">
              <div className="overflow-x-auto no-scrollbar">
                <div className={`overflow-hidden rounded-[12px] border border-[#C5C5D4] bg-white shadow-[0_4px_6px_rgba(0,0,0,0.05)] ${viewMode === "daily" ? "mx-auto w-full max-w-[560px]" : "w-full min-w-[980px]"}`}>

                  {/* header row */}
                  <div className={`grid border-b border-[#C5C5D4] bg-[#F1F1F1] ${viewMode === "daily" ? "grid-cols-[1.8fr_minmax(0,1fr)]" : "grid-cols-[1.8fr_repeat(7,minmax(0,1fr))]"}`}>
                    <div className="border-r border-[#C5C5D4] px-6 py-4 text-[11px] font-semibold tracking-[0.22em] text-gray-500">SPECIALIST</div>
                    {visibleDayHeaders.map(day => (
                      <div key={day.key} className="border-r border-[#C5C5D4] px-2 py-3 text-center last:border-r-0">
                        <p className="text-[11px] font-semibold tracking-[0.18em] text-gray-500">{day.label}</p>
                        <p className={`mt-1 text-[28px] font-bold leading-none ${day.isToday ? "text-[#3b82f6]" : "text-gray-900"}`}>{day.date}</p>
                      </div>
                    ))}
                  </div>

                  {/* doctor rows */}
                  {allDoctorNames.length === 0 ? (
                    <div className="px-6 py-14 text-center text-sm font-medium text-gray-500">
                      {searchQuery ? "No doctors found matching your search." : "No doctors match the current filters."}
                    </div>
                  ) : (
                    allDoctorNames.map(name => {
                      // Get any one entry to get static doctor info
                      const anyDoc = Object.values(doctorsByDay).flat().find(d => d?.name === name);

                      return (
                        <div key={name} className={`grid border-b border-[#C5C5D4] last:border-b-0 ${viewMode === "daily" ? "grid-cols-[1.8fr_minmax(0,1fr)]" : "grid-cols-[1.8fr_repeat(7,minmax(0,1fr))]"}`}>
                          {/* specialist cell */}
                          <div className="border-r border-[#C5C5D4] px-6 py-6">
                            <button
                              type="button"
                              onClick={() => {
                                const doc = getDoctorForDay(name, activeDateStr) || anyDoc;
                                if (doc) { setSelectedDoctor(doc); setIsModalOpen(true); }
                              }}
                              className="text-[17px] font-semibold text-gray-900 hover:text-[#061E8A] hover:underline cursor-pointer text-left leading-tight"
                            >
                              Dr. {name}
                            </button>
                            {anyDoc && (
                              <p className="mt-1.5 text-[11px] font-bold tracking-[0.18em] text-[#061E8A] uppercase">{anyDoc.specialization}</p>
                            )}
                            {anyDoc?.roomNumber && anyDoc.roomNumber !== "N/A" && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-400">
                                <BedDouble size={11} /> {formatRoomName(anyDoc.roomNumber)}
                              </p>
                            )}
                          </div>

                          {/* day cells */}
                          {visibleDayHeaders.map(day => {
                            const doc = getDoctorForDay(name, day.dateStr);
                            return (
                              <div key={`${name}-${day.key}`} className="relative border-r border-[#C5C5D4] px-1 py-5 last:border-r-0 flex items-center justify-center">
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
            <div className="relative h-28 bg-gradient-to-r from-[#061E8A]/20 to-[#061E8A]/5 border-b border-gray-100">
              <button onClick={() => setIsModalOpen(false)} className="absolute right-4 top-4 p-2 bg-white/80 hover:bg-white rounded-full text-gray-500 hover:text-red-500 transition-all shadow-sm z-20">
                <X size={20} />
              </button>
              <div className="absolute -bottom-12 left-8 flex items-end gap-5">
                <div className="h-28 w-28 rounded-2xl bg-white p-1.5 shadow-lg overflow-hidden border border-gray-100">
                  {selectedDoctor.profilePic ? (
                    <img src={selectedDoctor.profilePic} alt={selectedDoctor.name} className="h-full w-full object-cover rounded-xl" />
                  ) : (
                    <div className="h-full w-full bg-[#061E8A]/10 rounded-xl flex items-center justify-center text-[#061E8A]">
                      <User size={44} />
                    </div>
                  )}
                </div>
                <div className="pb-2">
                  <h2 className="text-xl font-bold text-gray-900 leading-tight">Dr. {selectedDoctor.name}</h2>
                  <p className="text-[#061E8A] font-bold tracking-wider text-xs mt-1 uppercase">{selectedDoctor.specialization}</p>
                </div>
              </div>
            </div>

            <div className="pt-16 px-8 pb-8">
              {/* status + quick stats */}
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <StatusBadge status={selectedDoctor.status} />
                {selectedDoctor.roomNumber && selectedDoctor.roomNumber !== "N/A" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 rounded-full px-3 py-1">
                    <BedDouble size={12} /> {formatRoomName(selectedDoctor.roomNumber)}
                  </span>
                )}
                {selectedDoctor.wardUnit && selectedDoctor.wardUnit !== "N/A" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 rounded-full px-3 py-1">
                    <MapPin size={12} /> {selectedDoctor.wardUnit}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left: General & Contact Info */}
                <div className="space-y-6">
                  {/* General Details */}
                  <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100/80 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-1">
                      <User size={14} className="text-[#061E8A]" /> Professional Details
                    </h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">Doctor ID</span>
                        <span className="text-sm font-semibold text-gray-800">{selectedDoctor.doctorId || "—"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">License No</span>
                        <span className="text-sm font-semibold text-gray-800">{selectedDoctor.licenseNumber || "—"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">NIC</span>
                        <span className="text-sm font-semibold text-gray-800">{selectedDoctor.nic || "—"}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">Date of Birth</span>
                        <span className="text-sm font-semibold text-gray-800">{selectedDoctor.dob || "—"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100/80 shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-1">
                      <Mail size={14} className="text-[#061E8A]" /> Contact Information
                    </h3>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-[#061E8A]/10 flex items-center justify-center text-[#061E8A]">
                          <Mail size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">Email Address</span>
                          {selectedDoctor.email ? (
                            <a href={`mailto:${selectedDoctor.email}`} className="text-sm font-semibold text-[#061E8A] hover:underline block truncate">
                              {selectedDoctor.email}
                            </a>
                          ) : (
                            <span className="text-sm font-semibold text-gray-800">—</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-[#061E8A]/10 flex items-center justify-center text-[#061E8A]">
                          <Phone size={14} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="block text-[10px] uppercase font-bold tracking-wider text-gray-400">Phone Number</span>
                          {selectedDoctor.phone ? (
                            <a href={`tel:${selectedDoctor.phoneCode || ''}${selectedDoctor.phone}`} className="text-sm font-semibold text-[#061E8A] hover:underline block truncate">
                              {selectedDoctor.phoneCode ? `${selectedDoctor.phoneCode} ` : ''}{selectedDoctor.phone}
                            </a>
                          ) : (
                            <span className="text-sm font-semibold text-gray-800">—</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Biography, Qualifications & Notes */}
                <div className="space-y-6">
                  {/* Qualifications */}
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <GraduationCap size={14} className="text-[#061E8A]" /> Qualifications
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed font-semibold">
                      {selectedDoctor.qualifications || "No qualifications listed."}
                    </p>
                  </div>

                  {/* Bio */}
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <FileText size={14} className="text-[#061E8A]" /> Biography
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed font-medium">
                      {selectedDoctor.bio || "No biography provided."}
                    </p>
                  </div>

                  {/* Schedule Notes */}
                  {selectedDoctor.notes && (
                    <div>
                      <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                        <ClipboardList size={14} className="text-[#061E8A]" /> Schedule Notes
                      </h3>
                      <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100">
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
