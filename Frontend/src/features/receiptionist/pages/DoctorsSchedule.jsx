import React, { useEffect, useMemo, useState } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { X, Phone, Mail, User, GraduationCap, FileText, ClipboardList } from "lucide-react";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const ALL_CONFIGS_API_URL = `${API_HOST}/api/admin/doctor-duty-fee/all-configs`;

const dayMap = {
  Monday: "mon",
  Tuesday: "tue",
  Wednesday: "wed",
  Thursday: "thu",
  Friday: "fri",
  Saturday: "sat",
  Sunday: "sun",
};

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

// Mock data removed in favor of dynamic API data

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

function toLocalDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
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
  if (!value) return null;
  const match = String(value)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) {
    // Try simple HH:MM if no AM/PM
    const parts = String(value).trim().split(":");
    if (parts.length === 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      return h * 60 + m;
    }
    return null;
  }

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3] ? match[3].toUpperCase() : null;

  if (ampm === "PM" && hours < 12) hours += 12;
  if (ampm === "AM" && hours === 12) hours = 0;

  return hours * 60 + minutes;
}

function isNowInRange(rangeString, nowMinutes) {
  if (!rangeString) return false;

  const ranges = String(rangeString)
    .split(",")
    .map((r) => r.trim());

  return ranges.some((range) => {
    const parts = range.split("-").map((part) => part.trim());
    if (parts.length !== 2) return false;

    const start = parseClockToMinutes(parts[0]);
    const end = parseClockToMinutes(parts[1]);

    if (start == null || end == null) return false;
    return nowMinutes >= start && nowMinutes <= end;
  });
}

function getDayKeyFromDate(date) {
  const jsDay = date.getDay();
  return dayKeyOrder[(jsDay + 6) % 7];
}

function isDoctorAvailableNow(doctor) {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = getDayKeyFromDate(now);
  const slots = doctor.slots[todayKey];

  if (!slots || !Array.isArray(slots) || slots.length === 0) {
    return false;
  }

  return slots.some((s) => isNowInRange(s.time, nowMinutes));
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
  // This page shows the working hours and available appointment slots for all doctors.
  const [genericConfigs, setGenericConfigs] = useState([]);
  const [dateOverrides, setDateOverrides] = useState({});
  const [doctorsSchedule, setDoctorsSchedule] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [departments, setDepartments] = useState(["ALL DEPARTMENTS"]);
  const [allDoctorDetails, setAllDoctorDetails] = useState({});
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchAllDoctors = async () => {
      try {
        const response = await fetch(`${API_HOST}/api/doctors`, {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          const detailMap = {};
          data.forEach(d => {
            detailMap[d.id] = d;
          });
          setAllDoctorDetails(detailMap);
        }
      } catch (err) {
        console.error("Error fetching doctor details", err);
      }
    };
    fetchAllDoctors();
  }, []);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await fetch(`${API_HOST}/api/doctors/specializations`, {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          // Prepend "ALL DEPARTMENTS" to the list from backend
          const uniqueDepts = ["ALL DEPARTMENTS", ...data];
          setDepartments(uniqueDepts);
        }
      } catch (err) {
        console.error("Failed to fetch departments", err);
      }
    };
    fetchDepartments();
  }, []);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const response = await fetch(`${API_HOST}/api/appointments/all`, {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setAllAppointments(data);
        }
      } catch (err) {
        console.error("Failed to fetch appointments", err);
      }
    };
    fetchAppointments();
  }, []);

  const currentWeekState = useMemo(() => getCurrentWeekState(), []);
  const [viewMode, setViewMode] = useState("weekly");
  const [weekStartDate, setWeekStartDate] = useState(currentWeekState.weekStart);
  const [activeDayIndex, setActiveDayIndex] = useState(currentWeekState.activeDayIndex);
  const [selectedDepartment, setSelectedDepartment] = useState("ALL DEPARTMENTS");
  const [onlyAvailableNow, setOnlyAvailableNow] = useState(false);
  const [isDeptDropdownOpen, setIsDeptDropdownOpen] = useState(false);

  useEffect(() => {
    const fetchSchedules = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(ALL_CONFIGS_API_URL, {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setGenericConfigs(data);
        }
      } catch (error) {
        console.error("Failed to fetch doctor schedules:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSchedules();
  }, []);

  useEffect(() => {
    if (genericConfigs.length === 0) return;

    const fetchOverrides = async () => {
      const startDateStr = toLocalDateString(weekStartDate);
      const endDateStr = toLocalDateString(addDays(weekStartDate, 6));

      try {
        const overridesPromises = genericConfigs.map(doc => {
          const encodedDoctor = encodeURIComponent(doc.doctorName);
          const encodedSpecialization = encodeURIComponent(doc.specialization);
          return fetch(`${API_HOST}/api/admin/doctor-duty-fee/overrides?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}&startDate=${startDateStr}&endDate=${endDateStr}`, {
            headers: getAuthHeaders()
          })
            .then(r => r.ok ? r.json() : [])
            .then(overridesArr => ({ docId: doc.id, overrides: overridesArr }))
            .catch(() => ({ docId: doc.id, overrides: [] }));
        });

        const overridesResults = await Promise.all(overridesPromises);
        
        const overridesMap = {};
        overridesResults.forEach(res => {
           overridesMap[res.docId] = {};
           res.overrides.forEach(o => {
              overridesMap[res.docId][`${o.date}_${o.startTime}_${o.endTime}`] = o.isOff;
           });
        });
        
        setDateOverrides(overridesMap);
      } catch (e) {
        console.error("Failed to fetch overrides:", e);
      }
    };
    fetchOverrides();
  }, [weekStartDate, genericConfigs]);

  useEffect(() => {
    if (genericConfigs.length === 0) return;

    const mapped = genericConfigs.map((doc) => {
      const slots = {
        mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null,
      };

      if (Array.isArray(doc.schedule)) {
        doc.schedule.forEach((dayItem) => {
          const key = dayMap[dayItem.day];
          const dayIndex = dayKeyOrder.indexOf(key);
          const dateObj = addDays(weekStartDate, dayIndex);
          const dateString = toLocalDateString(dateObj);

          if (key && !dayItem.offDuty && dayItem.active) {
            const mappedSlots = [];
            dayItem.slots.forEach(s => {
               const oKey = `${dateString}_${s.from}_${s.to}`;
               const docOverrides = dateOverrides[doc.id] || {};
               const isSlotOff = docOverrides[oKey] !== undefined ? docOverrides[oKey] : (s.active === false);
               
               if (!isSlotOff) {
                 mappedSlots.push({
                   time: `${s.from} - ${s.to}`,
                   maxSlots: s.maxSlots || 10,
                   status: "remaining"
                 });
               }
            });
            if (mappedSlots.length > 0) {
              slots[key] = mappedSlots;
            }
          }
        });
      }

      return {
        id: doc.id,
        doctorEntityId: doc.doctorEntityId,
        name: `Dr. ${doc.doctorName}`,
        doctorNameOnly: doc.doctorName,
        department: doc.specialization,
        slots,
      };
    });
    setDoctorsSchedule(mapped);
  }, [genericConfigs, dateOverrides, weekStartDate]);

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
  }, [onlyAvailableNow, selectedDepartment, doctorsSchedule]);

  // Enhanced schedule with real-time slots
  // Calculate how many slots are truly available by subtracting booked appointments from the total.
  const scheduleWithRealTimeSlots = useMemo(() => {
    return visibleDoctors.map(doctor => {
       const augmentedSlots = { ...doctor.slots };
       
       Object.keys(augmentedSlots).forEach(dayKey => {
         const dayIndex = dayKeyOrder.indexOf(dayKey);
         const dateObj = addDays(weekStartDate, dayIndex);
         const dateString = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
         
         if (augmentedSlots[dayKey]) {
            augmentedSlots[dayKey] = augmentedSlots[dayKey].map(slot => {
               // Normalize slot time for comparison (e.g., "09:00 AM" to "09:00")
               const normalize = (t) => {
                  if (!t) return "";
                  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
                  if (!m) return t;
                  let h = parseInt(m[1], 10);
                  const min = m[2];
                  const ampm = m[3] ? m[3].toUpperCase() : "";
                  if (ampm === "PM" && h < 12) h += 12;
                  if (ampm === "AM" && h === 12) h = 0;
                  return `${String(h).padStart(2, '0')}:${min}`;
               };

               const normalizedSlotTime = normalize(slot.time.split(' - ')[0]);

               // Count matching appointments
               const count = allAppointments.filter(app => 
                  app.doctor.id === doctor.doctorEntityId && 
                  app.appointmentDate === dateString &&
                  normalize(app.appointmentTime) === normalizedSlotTime
               ).length;
               
               const remaining = Math.max(0, slot.maxSlots - count);
               return {
                  ...slot,
                  slotsRemaining: remaining,
                  status: remaining <= 0 ? "full" : "remaining"
               };
            });
         }
       });
       
       return { ...doctor, slots: augmentedSlots };
    });
  }, [visibleDoctors, allAppointments, weekStartDate]);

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
      <style>{`
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div className="py-6">
        <div className="px-8 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Doctor schedule
          </h1>

          <div className="flex flex-wrap items-center gap-8">
            {/* 1. All Departments */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDeptDropdownOpen(!isDeptDropdownOpen)}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-5 py-2 text-xs font-semibold tracking-wide text-gray-700 shadow-sm transition-all hover:border-[#53B4E4]/30 hover:bg-gray-50 active:scale-95"
              >
                {selectedDepartment}
                <ChevronDown />
              </button>

              {isDeptDropdownOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsDeptDropdownOpen(false)} 
                  />
                  <div className="absolute left-1/2 top-full z-50 mt-2 w-48 -translate-x-1/2 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)]">
                    {departments.map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => {
                          setSelectedDepartment(dept);
                          setIsDeptDropdownOpen(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-xs font-semibold transition-colors hover:bg-gray-50 ${
                          selectedDepartment === dept
                            ? "bg-[#53B4E4]/5 text-[#53B4E4]"
                            : "text-gray-600"
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* 2. Date Navigation */}
            <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-1.5 text-sm font-semibold text-gray-700 shadow-sm">
              <button
                type="button"
                onClick={handlePrevious}
                className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"
                aria-label="Previous"
              >
                <ChevronLeft />
              </button>
              <span className="min-w-[138px] text-center text-xs tracking-wide leading-tight">
                {dateDisplayText}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="rounded-md p-1 text-gray-700 transition hover:bg-gray-100"
                aria-label="Next"
              >
                <ChevronRight />
              </button>
            </div>

            {/* 3. Weekly/Daily Toggle */}
            <div className="flex rounded-xl bg-gray-100 p-1 shadow-inner">
              <button
                type="button"
                onClick={() => setViewMode("weekly")}
                className={`rounded-lg px-6 py-1.5 text-[10px] font-bold tracking-widest ${
                  viewMode === "weekly"
                    ? "bg-white text-[#53B4E4] shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                WEEKLY
              </button>
              <button
                type="button"
                onClick={() => setViewMode("daily")}
                className={`rounded-lg px-6 py-1.5 text-[10px] font-bold tracking-widest ${
                  viewMode === "daily"
                    ? "bg-white text-[#53B4E4] shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                DAILY
              </button>
            </div>

            {/* 4. Available Now Toggle */}
            <button
              type="button"
              onClick={() => setOnlyAvailableNow((prev) => !prev)}
              className={`flex items-center gap-2 rounded-xl border px-5 py-2 text-xs font-semibold tracking-wide transition-all active:scale-95 ${
                onlyAvailableNow
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm"
                  : "border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${onlyAvailableNow ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
              Available Now
            </button>
          </div>
        </div>

        <div className="px-2">
          {isLoading ? (
            <div className="mt-8 flex justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#53B4E4] border-t-transparent"></div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-white pt-4 shadow-[0_8px_20px_rgba(0,0,0,0.08)]">
              <div className="overflow-x-auto px-2 pb-4 no-scrollbar">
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

                  {scheduleWithRealTimeSlots.map((doctor) => (
                    <div
                      key={doctor.name}
                      className={`grid border-b border-gray-200 last:border-b-0 ${
                        viewMode === "daily"
                          ? "grid-cols-[1.6fr_minmax(0,1fr)]"
                          : "grid-cols-[1.6fr_repeat(7,minmax(0,1fr))]"
                      }`}
                    >
                      <div className="border-r border-gray-200 px-6 py-8">
                        <button
                          type="button"
                          onClick={async () => {
                            const entityId = doctor.doctorEntityId;
                            if (entityId) {
                              setIsLoading(true); // Reusing isLoading or use a new local state if needed
                              try {
                                const response = await fetch(`${API_HOST}/api/doctors/${entityId}`, {
                                  headers: getAuthHeaders()
                                });
                                if (response.ok) {
                                  const details = await response.json();
                                  setSelectedDoctor(details);
                                  setIsModalOpen(true);
                                }
                              } catch (err) {
                                console.error("Error fetching doctor info:", err);
                              } finally {
                                setIsLoading(false);
                              }
                            }
                          }}
                          className="text-[18px] font-semibold leading-none text-gray-900 hover:text-[#53B4E4] hover:underline cursor-pointer text-left"
                        >
                          {doctor.name}
                        </button>
                        <p className="mt-2 text-[12px] font-bold tracking-[0.2em] text-[#53B4E4]">
                          {doctor.department}
                        </p>
                      </div>

                      {visibleDayHeaders.map((day) => {
                        const slot = doctor.slots[day.key];

                        return (
                          <div
                            key={`${doctor.name}-${day.key}`}
                            className="border-r border-gray-200 px-0.5 py-6 last:border-r-0"
                          >
                            {!slot && <div className="h-[54px]" />}

                            {slot && (
                              <div className={`max-h-[68px] overflow-x-hidden px-0 ${slot.length > 1 ? 'overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent' : 'overflow-y-hidden'}`}>
                                <div className="flex flex-col gap-4">
                                  {slot.map((s, i) => (
                                    <div key={i} className="flex flex-col items-center">
                                      <p className="whitespace-nowrap text-[13px] font-bold tracking-tight text-gray-800">
                                        {s.time}
                                      </p>
                                      <div className={`mt-1 flex flex-col items-center leading-tight ${slotStatusTextClass(s.status)}`}>
                                        <p className="text-[15px] font-bold">
                                          {s.slotsRemaining}
                                        </p>
                                        <p className="text-[11px] font-bold tracking-tight">
                                          slots remaining
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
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
          )}
        </div>
      </div>

      {/* Doctor Profile Modal */}
      {isModalOpen && selectedDoctor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="relative h-32 bg-[#53B4E4]/10 border-b border-gray-100">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute right-4 top-4 p-2 bg-white/80 hover:bg-white rounded-full text-gray-500 hover:text-red-500 transition-all shadow-sm z-20"
              >
                <X size={20} />
              </button>
              
              <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                <div className="h-32 w-32 rounded-2xl bg-white p-1.5 shadow-lg overflow-hidden border border-gray-100">
                  {selectedDoctor.profilePic ? (
                    <img 
                      src={selectedDoctor.profilePic} 
                      alt={selectedDoctor.name}
                      className="h-full w-full object-cover rounded-xl"
                    />
                  ) : (
                    <div className="h-full w-full bg-[#53B4E4]/10 rounded-xl flex items-center justify-center text-[#53B4E4]">
                      <User size={48} />
                    </div>
                  )}
                </div>
                <div className="pb-2">
                  <h2 className="text-2xl font-bold text-gray-900 leading-tight">
                    Dr. {selectedDoctor.name}
                  </h2>
                  <p className="text-[#53B4E4] font-bold tracking-wider text-sm mt-1 uppercase">
                    {selectedDoctor.specialization}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-16 px-8 pb-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column: Contact & About */}
                <div className="space-y-6">
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <Mail size={14} className="text-[#53B4E4]" />
                      Contact Details
                    </h3>
                    <div className="space-y-2">
                      <p className="flex items-center gap-3 text-sm text-gray-600">
                        <span className="font-semibold text-gray-900 w-16">Phone:</span>
                        {selectedDoctor.phone}
                      </p>
                      <p className="flex items-center gap-3 text-sm text-gray-600">
                        <span className="font-semibold text-gray-900 w-16">Email:</span>
                        {selectedDoctor.email || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <GraduationCap size={14} className="text-[#53B4E4]" />
                      Qualifications
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed font-medium">
                      {selectedDoctor.qualifications || "No qualifications listed."}
                    </p>
                  </div>
                </div>

                {/* Right Column: Bio & Guidelines */}
                <div className="space-y-6">
                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <FileText size={14} className="text-[#53B4E4]" />
                      Full Profile View
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed max-h-32 overflow-y-auto scrollbar-thin">
                      {selectedDoctor.bio || "No biography available at this time."}
                    </p>
                  </div>

                  <div>
                    <h3 className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                      <ClipboardList size={14} className="text-[#53B4E4]" />
                      Schedule Guidelines
                    </h3>
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {selectedDoctor.scheduleGuidelines || "Please ensure all appointments are booked at least 30 minutes in advance. Follow departmental guidelines for follow-ups."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 bg-gray-900 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-gray-200"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
