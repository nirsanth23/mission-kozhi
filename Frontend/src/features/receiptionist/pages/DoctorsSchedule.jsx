import React, { useMemo, useState } from "react";

const dayKeyOrder = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const dayLabelOrder = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const monthLabels = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const timeRanges = [
  "08:00 - 12:00",
  "09:00 - 13:00",
  "10:00 - 14:00",
  "11:00 - 15:00",
  "14:00 - 18:00",
  "15:00 - 19:00",
  "16:00 - 20:00",
];

const opdPatterns = [
  ["mon", "tue", "wed", "thu", "sun"],
  ["mon", "tue", "thu", "fri", "sun"],
  ["mon", "wed", "thu", "sat", "sun"],
  ["mon", "tue", "wed", "thu", "fri", "sun"],
  ["mon", "tue", "wed", "fri", "sat", "sun"],
];

const otherPatterns = [
  ["mon", "sun"],
  ["tue", "sun"],
  ["wed", "sun"],
  ["thu", "sun"],
  ["fri", "sun"],
  ["mon", "wed", "sun"],
  ["tue", "thu", "sun"],
  ["fri", "sat", "sun"],
];

function getDutyDays(department, doctorIndex) {
  if (department === "OPD") {
    return opdPatterns[doctorIndex % opdPatterns.length];
  }

  return otherPatterns[doctorIndex % otherPatterns.length];
}

function buildDoctorSlots(department, doctorIndex, hasLeave) {
  const slots = {
    mon: null,
    tue: null,
    wed: null,
    thu: null,
    fri: null,
    sat: null,
    sun: null,
  };

  const dutyDays = getDutyDays(department, doctorIndex);
  const leaveDay = hasLeave ? dutyDays[dutyDays.length - 1] : null;

  dutyDays.forEach((dayKey, dutyIndex) => {
    const line1 = timeRanges[(doctorIndex + dutyIndex) % timeRanges.length];

    if (leaveDay === dayKey) {
      slots[dayKey] = { line1, status: "leave" };
      return;
    }

    const isFull = (doctorIndex + dutyIndex) % 4 === 0;
    if (isFull) {
      slots[dayKey] = { line1, status: "full" };
      return;
    }

    slots[dayKey] = {
      line1,
      status: "remaining",
      slotsRemaining: 2 + ((doctorIndex * 3 + dutyIndex) % 10),
    };
  });

  return slots;
}

const firstNames = [
  "Aarav",
  "Anaya",
  "Bhavik",
  "Diya",
  "Eshan",
  "Farah",
  "Gokul",
  "Hema",
  "Ishaan",
  "Jiya",
];

const lastInitials = ["A", "B", "C", "D", "E"];
const departmentCycle = ["OPD", "CARDIOLOGY", "DERMATOLOGY", "NEUROLOGY", "PEDIATRICS"];
const leaveDoctorIndexes = new Set([2, 7, 12, 18, 24, 31, 38, 45]);

const doctorsSchedule = Array.from({ length: 50 }, (_, idx) => {
  const first = firstNames[idx % firstNames.length];
  const lastInitial = lastInitials[Math.floor(idx / firstNames.length)];
  const department = departmentCycle[idx % departmentCycle.length];

  return {
    name: `Dr. ${first} ${lastInitial}.`,
    department,
    slots: buildDoctorSlots(department, idx, leaveDoctorIndexes.has(idx)),
  };
});

const departments = [
  "ALL DEPARTMENTS",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "OPD",
  "Pediatrics",
];

function getCurrentWeekState() {
  const now = new Date();
  const jsDay = now.getDay();
  const mondayOffset = (jsDay + 6) % 7;
  const monday = addDays(now, -mondayOffset);
  return {
    weekStart: monday,
    activeDayIndex: Math.min(mondayOffset, 6),
  };
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateRange(startDate, mode, activeDayIndex) {
  if (mode === "daily") {
    const dayDate = addDays(startDate, activeDayIndex);
    return `${monthLabels[dayDate.getMonth()]} ${dayDate.getDate()}, ${dayDate.getFullYear()}`;
  }

  const endDate = addDays(startDate, 6);
  return `${monthLabels[startDate.getMonth()]} ${startDate.getDate()} - ${monthLabels[endDate.getMonth()]} ${endDate.getDate()}, ${endDate.getFullYear()}`;
}

function parseClockToMinutes(value) {
  const [hoursRaw, minsRaw] = String(value).trim().split(":");
  const hours = Number(hoursRaw);
  const mins = Number(minsRaw);

  if (!Number.isFinite(hours) || !Number.isFinite(mins)) {
    return null;
  }

  return hours * 60 + mins;
}

function isNowInRange(range, nowMinutes) {
  if (!range) return false;

  const [startRaw, endRaw] = String(range).split("-").map((part) => part.trim());
  const start = parseClockToMinutes(startRaw);
  const end = parseClockToMinutes(endRaw);

  if (start == null || end == null) {
    return false;
  }

  return nowMinutes >= start && nowMinutes <= end;
}

function getDayKeyFromDate(date) {
  const jsDay = date.getDay();
  return dayKeyOrder[(jsDay + 6) % 7];
}

function isDoctorAvailableNow(doctor) {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = getDayKeyFromDate(now);
  const currentSlot = doctor.slots[todayKey];

  if (!currentSlot || currentSlot.status !== "remaining") {
    return false;
  }

  return isNowInRange(currentSlot.line1, nowMinutes);
}

function slotStatusTextClass(status) {
  if (status === "remaining") {
    return "text-emerald-700";
  }

  if (status === "full") {
    return "text-red-700";
  }

  return "text-gray-500";
}

function getSlotStatusText(slot) {
  if (slot?.status === "remaining") {
    return `${slot.slotsRemaining ?? 0} slots remaining`;
  }

  if (slot?.status === "full") {
    return "Slots full";
  }

  if (slot?.status === "leave") {
    return "On leave";
  }

  return "";
}

function ChevronLeft() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path
        d="M12.5 15L7.5 10L12.5 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
      <path
        d="M7.5 15L12.5 10L7.5 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DoctorsSchedule() {
  const currentWeekState = useMemo(() => getCurrentWeekState(), []);
  const [viewMode, setViewMode] = useState("weekly");
  const [weekStartDate, setWeekStartDate] = useState(currentWeekState.weekStart);
  const [activeDayIndex, setActiveDayIndex] = useState(currentWeekState.activeDayIndex);
  const [selectedDepartment, setSelectedDepartment] = useState("ALL DEPARTMENTS");
  const [onlyAvailableNow, setOnlyAvailableNow] = useState(false);

  const dayHeaders = useMemo(
    () =>
      dayKeyOrder.map((dayKey, idx) => {
        const currentDate = addDays(weekStartDate, idx);
        return {
          key: dayKey,
          label: dayLabelOrder[idx],
          date: String(currentDate.getDate()),
          weekend: dayKey === "sat" || dayKey === "sun",
          active: idx === activeDayIndex,
        };
      }),
    [weekStartDate, activeDayIndex],
  );

  const visibleDayHeaders =
    viewMode === "daily" ? [dayHeaders[activeDayIndex]] : dayHeaders;

  const visibleDoctors = useMemo(() => {
    let next = doctorsSchedule;

    if (selectedDepartment !== "ALL DEPARTMENTS") {
      next = next.filter(
        (doctor) => doctor.department.toLowerCase() === selectedDepartment.toLowerCase(),
      );
    }

    if (onlyAvailableNow) {
      next = next.filter((doctor) => isDoctorAvailableNow(doctor));
    }

    return next;
  }, [onlyAvailableNow, selectedDepartment]);

  const dateDisplayText = formatDateRange(weekStartDate, viewMode, activeDayIndex);

  function handlePrevious() {
    if (viewMode === "daily") {
      if (activeDayIndex > 0) {
        setActiveDayIndex((prev) => prev - 1);
        return;
      }

      setWeekStartDate((prev) => addDays(prev, -7));
      setActiveDayIndex(6);
      return;
    }

    setWeekStartDate((prev) => addDays(prev, -7));
  }

  function handleNext() {
    if (viewMode === "daily") {
      if (activeDayIndex < 6) {
        setActiveDayIndex((prev) => prev + 1);
        return;
      }

      setWeekStartDate((prev) => addDays(prev, 7));
      setActiveDayIndex(0);
      return;
    }

    setWeekStartDate((prev) => addDays(prev, 7));
  }

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
          <div className="flex flex-col gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Doctor schedule
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 xl:justify-self-center">
              <div className="flex rounded-xl bg-gray-100 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("weekly")}
                  className={`rounded-lg px-7 py-2 text-xs font-semibold tracking-wide ${
                    viewMode === "weekly"
                      ? "bg-white text-[#53B4E4] shadow-sm"
                      : "text-gray-500"
                  }`}
                >
                  WEEKLY
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("daily")}
                  className={`rounded-lg px-7 py-2 text-xs font-semibold tracking-wide ${
                    viewMode === "daily"
                      ? "bg-white text-[#53B4E4] shadow-sm"
                      : "text-gray-500"
                  }`}
                >
                  DAILY
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-2 py-2 text-sm font-semibold text-gray-700">
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"
                  aria-label="Previous"
                >
                <ChevronLeft />
                </button>
                <span className="min-w-[138px] text-center leading-tight">{dateDisplayText}</span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"
                  aria-label="Next"
                >
                <ChevronRight />
                </button>
              </div>

            </div>

            <div className="hidden xl:block" />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDepartment(dept)}
                className={
                  selectedDepartment === dept
                    ? "rounded-xl bg-[#53B4E4] px-5 py-2 text-xs font-semibold tracking-wide text-white"
                    : "rounded-xl border border-gray-200 px-5 py-2 text-xs font-semibold tracking-wide text-gray-700"
                }
              >
                {dept}
              </button>
            ))}

            <div className="mx-2 hidden h-5 w-px bg-gray-200 lg:block" />

            <button
              type="button"
              onClick={() => setOnlyAvailableNow((prev) => !prev)}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold tracking-wide ${
                onlyAvailableNow
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-gray-200 text-gray-700"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Available Now
            </button>
          </div>

        <div className="mt-4 rounded-xl bg-white pt-4 shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
          <div className="overflow-x-auto px-4 pb-4">
            <div
              className={`overflow-hidden rounded-2xl border border-gray-200 bg-white ${
                viewMode === "daily"
                  ? "mx-auto w-full max-w-[500px]"
                  : "w-full min-w-[980px]"
              }`}
            >
            <div
              className={`grid border-b border-gray-200 bg-[#F1F1F1] ${
                viewMode === "daily"
                  ? "grid-cols-[1.6fr_minmax(0,1fr)]"
                  : "grid-cols-[1.6fr_repeat(7,minmax(0,1fr))]"
              }`}
            >
              <div className="border-r border-gray-200 px-6 py-4 text-[11px] font-semibold tracking-[0.22em] text-gray-500">
                SPECIALIST
              </div>

              {visibleDayHeaders.map((day) => (
                <div
                  key={day.key}
                  className="border-r border-gray-200 px-2 py-3 text-center last:border-r-0"
                >
                  <p className="text-[11px] font-semibold tracking-[0.18em] text-gray-500">
                    {day.label}
                  </p>
                  <p className="mt-1 text-[28px] font-bold leading-none text-gray-900">
                    {day.date}
                  </p>
                </div>
              ))}
            </div>

            {visibleDoctors.map((doctor) => (
              <div
                key={doctor.name}
                className={`grid border-b border-gray-200 last:border-b-0 ${
                  viewMode === "daily"
                    ? "grid-cols-[1.6fr_minmax(0,1fr)]"
                    : "grid-cols-[1.6fr_repeat(7,minmax(0,1fr))]"
                }`}
              >
                <div className="border-r border-gray-200 px-6 py-8">
                  <p className="text-[18px] font-semibold leading-none text-gray-900">
                    {doctor.name}
                  </p>
                  <p className="mt-2 text-[12px] font-bold tracking-[0.2em] text-[#53B4E4]">
                    {doctor.department}
                  </p>
                </div>

                {visibleDayHeaders.map((day) => {
                  const slot = doctor.slots[day.key];

                  return (
                    <div
                      key={`${doctor.name}-${day.key}`}
                      className="border-r border-gray-200 px-3 py-6 last:border-r-0"
                    >
                      {!slot && <div className="h-[54px]" />}

                      {slot && (
                        <div className="px-1 py-1">
                          {slot.line1 ? (
                            <p className="whitespace-nowrap text-sm font-bold tracking-wide text-gray-800">
                              {slot.line1}
                            </p>
                          ) : null}
                          <p
                            className={`mt-1 text-[15px] font-bold tracking-[0.04em] ${slotStatusTextClass(slot.status)}`}
                          >
                            {getSlotStatusText(slot)}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}

            {visibleDoctors.length === 0 && (
              <div className="border-b border-gray-200 px-6 py-14 text-center text-sm font-medium text-gray-500">
                No doctors match the current filters.
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
