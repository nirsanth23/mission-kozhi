import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Plus,
  X,
} from "lucide-react";

const staffList = [
  "Nurses",
  "Receptionists",
  "Lab Technicians",
  "Pharmacists",
];

const SELECTED_STAFF_STORAGE_KEY = "admin-duty-schedule-selected-staff";

const getInitialSelectedStaff = () => {
  if (typeof window === "undefined") return "Nurses";

  const storedStaff = window.localStorage.getItem(SELECTED_STAFF_STORAGE_KEY);
  return staffList.includes(storedStaff) ? storedStaff : "Nurses";
};

const getWeekDays = (offset = 0) => {
  const today = new Date();
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset * 7);
  
  // Get Sunday of the current week
  const dayOfWeek = currentDate.getDay();
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
  
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const days = [];
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    days.push({
      day: dayNames[i],
      date: date.getDate().toString(),
      fullDate: date,
    });
  }
  
  return days;
};

const toDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getWeekStartKey = (offset = 0) => {
  const today = new Date();
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset * 7);
  const dayOfWeek = currentDate.getDay();
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - dayOfWeek);
  return toDateKey(startOfWeek);
};

const staffPools = {
  Nurses: ["N03", "N05", "N07", "N09", "N11", "N12", "N14", "N15", "N18", "N19", "N20", "N22", "N54"],
  Receptionists: ["R3", "R6", "R8", "R11", "R14", "R17", "R18", "R19", "R21", "R23", "R25", "R28", "R30"],
  "Lab Technicians": ["L3", "L6", "L8", "L10", "L12", "L15", "L18", "L21", "L24", "L27"],
  Pharmacists: ["P3", "P6", "P9", "P12", "P15", "P18", "P21", "P24", "P27", "P30"],
};

const getRandomStaffByDay = (pool = staffPools.Nurses) => {
  return Array.from({ length: 6 }, () => {
    const count = Math.floor(Math.random() * 3) + 1;
    const daySet = new Set();

    while (daySet.size < count) {
      const randomIndex = Math.floor(Math.random() * pool.length);
      daySet.add(pool[randomIndex]);
    }

    return Array.from(daySet);
  });
};

const getSectionShortLabel = (title) => {
  if (title.includes("OPD")) return "OPD";
  const wardMatch = title.match(/Ward\s*\d+/i);
  if (wardMatch) return wardMatch[0];
  return title;
};

const getScheduledStaffCount = (section) => {
  const uniqueStaffIds = new Set();

  section.shifts.forEach((shift) => {
    shift.staffByDay.forEach((staffList) => {
      if (!Array.isArray(staffList)) return;

      staffList.forEach((staffId) => {
        uniqueStaffIds.add(staffId);
      });
    });
  });

  return uniqueStaffIds.size;
};

const buildSections = (titles, pool) => {
  const sectionTemplates = [
    [
      { label: "Morning Shift", time: "07:00 AM - 03:00 PM" },
      { label: "Evening Shift", time: "03:00 PM - 11:00 PM" },
    ],
    [{ label: "Night Shift", time: "11:00 PM - 07:00 AM" }],
    [{ label: "General Shift", time: "09:00 AM - 05:00 PM" }],
  ];

  return titles.map((title, index) => ({
    title,
    badge: "Draft Mode",
    dotColor: "bg-amber-400",
    shifts: (sectionTemplates[index] || sectionTemplates[2]).map((shift) => ({
      ...shift,
      staffByDay: getRandomStaffByDay(pool),
    })),
  }));
};

const nurseSectionTitles = [
  "Outpatient Department (OPD)",
  "Intensive Care (Ward 1)",
  "Pediatric Ward (Ward 2)",
];

const receptionistSectionTitles = [
  "Registration & Appointment Desk",
  "Inpatient Admission Desk",
  "Billing & Payments Counter",
];

const labSectionTitles = [
  "Sample Collection & Registration",
  "Laboratory Testing & Analysis",
  "Report Processing & Verification",
];

const pharmacistSectionTitles = [
  "Prescription Dispensing Counter",
  "Pharmacy Inventory & Stock Management",
  "Inpatient Medication Distribution",
];

const getDefaultSectionsByStaff = (staffType) => {
  const pool = staffPools[staffType] || staffPools.Nurses;
  if (staffType === "Receptionists") return buildSections(receptionistSectionTitles, pool);
  if (staffType === "Lab Technicians") return buildSections(labSectionTitles, pool);
  if (staffType === "Pharmacists") return buildSections(pharmacistSectionTitles, pool);
  return buildSections(nurseSectionTitles, pool);
};

export default function DutySchedule() {
  const [selectedStaff, setSelectedStaff] = useState(getInitialSelectedStaff);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [sections, setSections] = useState([]);
  const [isScheduleLoading, setIsScheduleLoading] = useState(true);
  const [editingSectionIndex, setEditingSectionIndex] = useState(null);
  const [addStaffModal, setAddStaffModal] = useState(null);
  const [newStaffId, setNewStaffId] = useState("");
  const [selectedShift, setSelectedShift] = useState("");
  const [addShiftModal, setAddShiftModal] = useState(null);
  const [newShiftLabel, setNewShiftLabel] = useState("");
  const [newShiftTime, setNewShiftTime] = useState("");
  const [confirmModal, setConfirmModal] = useState(null);
  const [editShiftModal, setEditShiftModal] = useState(null);
  const [editShiftLabel, setEditShiftLabel] = useState("");
  const [editShiftTime, setEditShiftTime] = useState("");
  const [addWardModal, setAddWardModal] = useState(false);
  const [newWardName, setNewWardName] = useState("");
  const [newWardNumber, setNewWardNumber] = useState("");
  const [saveStatus, setSaveStatus] = useState(null); // null | 'saving' | 'saved' | 'error'
  const weekStartKey = useMemo(() => getWeekStartKey(weekOffset), [weekOffset]);

  const upsertSchedule = async (staffType, weekStart, nextSections) => {
    const encodedStaff = encodeURIComponent(staffType);
    const encodedWeek = encodeURIComponent(weekStart);
    const res = await fetch(`http://localhost:8080/api/admin/duty-schedule/${encodedStaff}?weekStart=${encodedWeek}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSections),
    });
    return res.ok;
  };

  const saveSchedule = async () => {
    setSaveStatus("saving");
    try {
      const isSaved = await upsertSchedule(selectedStaff, weekStartKey, sections);
      setSaveStatus(isSaved ? "saved" : "error");
    } catch {
      setSaveStatus("error");
    }
    setTimeout(() => setSaveStatus(null), 3000);
  };

  useEffect(() => {
    window.localStorage.setItem(SELECTED_STAFF_STORAGE_KEY, selectedStaff);
  }, [selectedStaff]);

  useEffect(() => {
    let isActive = true;

    const syncSchedule = async () => {
      const encoded = encodeURIComponent(selectedStaff);
      const encodedWeek = encodeURIComponent(weekStartKey);
      setIsScheduleLoading(true);
      setEditingSectionIndex(null);

      try {
        const res = await fetch(`http://localhost:8080/api/admin/duty-schedule/${encoded}?weekStart=${encodedWeek}`);
        if (!isActive) return;

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.sections)) {
            setSections(data.sections);
            setIsScheduleLoading(false);
            return;
          }
        }
      } catch {
        // network/server unavailable — fall through to defaults
      }

      if (isActive) {
        const seededSections = getDefaultSectionsByStaff(selectedStaff);
        setSections(seededSections);

        // Seed missing role/week schedules with random data and persist once.
        try {
          await upsertSchedule(selectedStaff, weekStartKey, seededSections);
        } catch {
          // Ignore seed save errors and keep UI usable offline.
        }

        setIsScheduleLoading(false);
      }
    };

    void syncSchedule();

    return () => {
      isActive = false;
    };
  }, [selectedStaff, weekStartKey]);

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const visibleDays = useMemo(() => days.slice(1), [days]);
  const weekRangeLabel = useMemo(() => {
    const start = visibleDays[0]?.fullDate;
    const end = visibleDays[visibleDays.length - 1]?.fullDate;
    if (!start || !end) return "";

    const startMonth = start.toLocaleString("en-US", { month: "short" });
    const endMonth = end.toLocaleString("en-US", { month: "short" });
    return `${startMonth} ${start.getDate()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }, [visibleDays]);

  const sectionEntityLabelByStaff = {
    Receptionists: "Desk",
    "Lab Technicians": "Unit",
    Pharmacists: "Counter",
  };
  const sectionNameLabelByStaff = {
    Receptionists: "Desk Name",
    "Lab Technicians": "Unit Name",
    Pharmacists: "Counter Name",
  };
  const sectionNamePlaceholderByStaff = {
    Receptionists: "e.g., Front Desk",
    "Lab Technicians": "e.g., Hematology Unit",
    Pharmacists: "e.g., Dispensing Counter",
  };
  const sectionDefaultNameByStaff = {
    Receptionists: "New Desk",
    "Lab Technicians": "New Lab Unit",
    Pharmacists: "New Counter",
  };

  const sectionEntityLabel = sectionEntityLabelByStaff[selectedStaff] || "Ward";
  const sectionNameLabel = sectionNameLabelByStaff[selectedStaff] || "Ward Name";
  const sectionNamePlaceholder = sectionNamePlaceholderByStaff[selectedStaff] || "e.g., Surgical Ward";

  const handleDeleteSection = (sectionIndex) => {
    setConfirmModal({
      message: `Delete "${sections[sectionIndex].title}"? This will remove all its shifts and staff assignments.`,
      onConfirm: () => {
        setSections((prev) => prev.filter((_, idx) => idx !== sectionIndex));
        if (editingSectionIndex === sectionIndex) setEditingSectionIndex(null);
        setConfirmModal(null);
      },
    });
  };

  const handleToggleEdit = (sectionIndex) => {
    setEditingSectionIndex((prev) => (prev === sectionIndex ? null : sectionIndex));
  };

  const handleOpenAddModal = (sectionIndex, dayIndex) => {
    setAddStaffModal({ sectionIndex, dayIndex });
    setNewStaffId("");
    setSelectedShift("");
  };

  const handleSaveStaff = () => {
    if (!newStaffId.trim() || !selectedShift) return;
    
    const { sectionIndex, dayIndex } = addStaffModal;
    const shiftIndex = sections[sectionIndex].shifts.findIndex(
      (shift) => shift.label === selectedShift
    );
    
    if (shiftIndex !== -1) {
      const staffIdUpper = newStaffId.trim().toUpperCase();
      
      setSections((prev) => {
        const updated = JSON.parse(JSON.stringify(prev));
        const currentStaff = updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex];
        
        if (Array.isArray(currentStaff)) {
          updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = [
            ...currentStaff,
            staffIdUpper,
          ];
        } else {
          updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = [staffIdUpper];
        }
        return updated;
      });
    }
    
    setAddStaffModal(null);
    setNewStaffId("");
    setSelectedShift("");
  };

  const handleAddShiftRow = () => {
    if (!newShiftLabel.trim() || !newShiftTime.trim()) return;
    const { sectionIndex } = addShiftModal;
    setSections((prev) => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[sectionIndex].shifts.push({
        label: newShiftLabel.trim(),
        time: newShiftTime.trim(),
        staffByDay: Array.from({ length: 6 }, () => []),
      });
      return updated;
    });
    setAddShiftModal(null);
    setNewShiftLabel("");
    setNewShiftTime("");
  };

  const handleAddWard = () => {
    const detectedNextWardNumber =
      sections.reduce((highest, section) => {
        const match = section.title.match(/(?:Ward|Desk|Unit|Counter)\s*(\d+)/i);
        if (!match) return highest;
        return Math.max(highest, Number(match[1]));
      }, 0) + 1;

    const wardNumber = newWardNumber.trim() || String(detectedNextWardNumber);
    const wardName = newWardName.trim() || sectionDefaultNameByStaff[selectedStaff] || "Draft Ward";

    setSections((prev) => [
      ...prev,
      {
        title: `${wardName} (${sectionEntityLabel} ${wardNumber})`,
        badge: "Draft Mode",
        dotColor: "bg-amber-400",
        shifts: [
          {
            label: "General Shift",
            time: "09:00 AM - 05:00 PM",
            staffByDay: Array.from({ length: 6 }, () => []),
          },
        ],
      },
    ]);
    setAddWardModal(false);
    setNewWardName("");
    setNewWardNumber("");
  };

  const handleOpenEditShiftModal = (sectionIndex, shiftIndex) => {
    const shift = sections[sectionIndex].shifts[shiftIndex];
    setEditShiftModal({ sectionIndex, shiftIndex });
    setEditShiftLabel(shift.label);
    setEditShiftTime(shift.time);
  };

  const handleSaveEditedShift = () => {
    if (!editShiftModal || !editShiftLabel.trim() || !editShiftTime.trim()) return;

    const { sectionIndex, shiftIndex } = editShiftModal;
    setSections((prev) => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[sectionIndex].shifts[shiftIndex].label = editShiftLabel.trim();
      updated[sectionIndex].shifts[shiftIndex].time = editShiftTime.trim();
      return updated;
    });
    setEditShiftModal(null);
    setEditShiftLabel("");
    setEditShiftTime("");
  };

  const handleRemoveStaff = (sectionIndex, shiftIndex, dayIndex, staffIndex) => {
    setSections((prev) => {
      const updated = [...prev];
      const currentStaff = updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex];
      if (Array.isArray(currentStaff)) {
        updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = currentStaff.filter(
          (_, idx) => idx !== staffIndex
        );
      }
      return updated;
    });
  };

  return (
    <div className="w-[calc(100%+3rem)] min-h-full bg-[#F9F9F9] -mx-6 -my-6 px-6 py-6">
      
      {/* Header */}
      <div className="flex justify-between items-start mb-6 px-6 pt-3">
        <h1 className="text-2xl font-bold text-gray-500">
          Settings <span className="text-gray-400 text-3xl mx-2">›</span>
          <span className="text-2xl font-bold text-gray-900">Duty Schedule</span>
        </h1>

        {/* Support Staff Dropdown */}
        <div className="relative w-[200px] pr-6">
          <p className="text-sm text-gray-600 mb-1">Support Staff</p>

          {/* Selected */}
          <div
            onClick={() => setOpenDropdown(!openDropdown)}
            className="flex items-center gap-2 border border-gray-300 rounded-md bg-[#E6EDF5] px-3 py-2 cursor-pointer whitespace-nowrap"
          >
            <Check size={14} />
            {selectedStaff}
          </div>

          {/* Dropdown */}
          {openDropdown && (
            <div className="absolute w-full mt-1 bg-[#E6EDF5] border border-gray-300 rounded-md shadow-md">
              {staffList.map((staff) => (
                <div
                  key={staff}
                  onClick={() => {
                    setSelectedStaff(staff);
                    setEditingSectionIndex(null);
                    setOpenDropdown(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer whitespace-nowrap"
                >
                  {selectedStaff === staff ? (
                    <Check size={14} />
                  ) : (
                    <span className="w-[14px]" />
                  )}
                  {staff}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Duty Tables */}
      <div className="mt-4 px-6 pb-6 space-y-5">
        <div className="flex items-center justify-between gap-3 -pt-1">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 cursor-pointer"
                aria-label="Previous week"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="text-sm font-semibold text-slate-500 min-w-[180px] text-center">{weekRangeLabel}</div>
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 cursor-pointer"
                aria-label="Next week"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
              }}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Today
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={saveSchedule}
              disabled={saveStatus === "saving"}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:opacity-90 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: saveStatus === "error" ? "#C40E0E" : saveStatus === "saved" ? "#16a34a" : "#53B4E4" }}
            >
              {saveStatus === "saving" ? "Saving..." : saveStatus === "saved" ? "Saved!" : saveStatus === "error" ? "Failed" : "Save Schedule"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAddWardModal(true);
                setNewWardName("");
                setNewWardNumber("");
              }}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "#53B4E4" }}
            >
              <Plus size={16} />
              {`Add ${sectionEntityLabel}`}
            </button>
          </div>
        </div>

        {isScheduleLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm font-medium text-slate-500 shadow-sm">
            Loading saved schedule...
          </div>
        )}

        {!isScheduleLoading && sections.map((section, sectionIndex) => (
          <article key={section.title} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/40">
              <div className="flex items-center gap-3">
                <h3 className="text-[17px] font-semibold text-slate-800">{section.title}</h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                  {`${getScheduledStaffCount(section)} Staff Assigned`}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  type="button" 
                  onClick={() => handleToggleEdit(sectionIndex)}
                  className="cursor-pointer"
                  style={{ color: '#E4A812' }}
                  aria-label={`Edit ${section.title}`}
                >
                  <Pencil size={15} />
                </button>
                <button 
                  type="button" 
                  onClick={() => handleDeleteSection(sectionIndex)}
                  className="cursor-pointer"
                  style={{ color: '#C40E0E' }}
                  aria-label={`Delete ${section.title}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </header>

            <div className="overflow-x-auto">
              <div className="min-w-[920px]">
                <div className="grid grid-cols-[240px_repeat(6,minmax(0,1fr))] border-b border-slate-100 bg-slate-50 text-[12px] uppercase tracking-wide font-semibold text-slate-400">
                  <div className="px-4 py-3">Time Slot</div>
                  {visibleDays.map((day, dayIndex) => (
                    <div key={`head-${day.day}-${day.date}`} className="px-3 py-3 text-center flex items-center justify-center gap-2">
                      <span>{day.day} {day.date}</span>
                      {editingSectionIndex === sectionIndex && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddModal(sectionIndex, dayIndex)}
                          className="text-slate-400 cursor-pointer"
                          aria-label={`Add staff for ${day.day} ${day.date}`}
                        >
                          <Plus size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {section.shifts.map((shift, shiftIndex) => (
                  <div key={`${section.title}-${shift.label}`} className="grid grid-cols-[240px_repeat(6,minmax(0,1fr))] border-b border-slate-200 last:border-b-0">
                    <div className="px-4 py-4 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[15px] font-semibold text-slate-700">{shift.label}</p>
                        <p className="text-[12px] font-medium text-slate-400 mt-0.5">{shift.time}</p>
                      </div>
                      {editingSectionIndex === sectionIndex && (
                        <div className="mt-1 flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditShiftModal(sectionIndex, shiftIndex)}
                            className="cursor-pointer"
                            style={{ color: '#E4A812' }}
                            aria-label={`Edit ${shift.label}`}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmModal({
                                message: `Delete "${shift.label}" shift row from ${getSectionShortLabel(section.title)}?`,
                                onConfirm: () => {
                                  setSections((prev) => {
                                    const updated = JSON.parse(JSON.stringify(prev));
                                    updated[sectionIndex].shifts.splice(shiftIndex, 1);
                                    return updated;
                                  });
                                  setConfirmModal(null);
                                },
                              })
                            }
                            style={{ color: '#C40E0E' }}
                            className="cursor-pointer"
                            aria-label={`Delete ${shift.label}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    {shift.staffByDay.map((staffList, dayIndex) => (
                      <div key={`${section.title}-${shift.label}-${dayIndex}`} className="px-2 py-4 text-center">
                        {Array.isArray(staffList) && staffList.length > 0 ? (
                          <div className="flex flex-col items-center gap-1">
                            {staffList.map((staff, staffIndex) => (
                              <div key={`${staff}-${staffIndex}`} className="inline-flex items-center gap-1">
                                <span className="inline-flex rounded-md bg-blue-50 px-2.5 py-1 text-[12px] font-semibold text-blue-600">
                                  {staff}
                                </span>
                                {editingSectionIndex === sectionIndex && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStaff(sectionIndex, shiftIndex, dayIndex, staffIndex)}
                                    className="text-slate-400 cursor-pointer"
                                    aria-label={`Remove ${staff}`}
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[12px] italic text-slate-300">No staff</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setAddShiftModal({ sectionIndex });
                    setNewShiftLabel("");
                    setNewShiftTime("");
                  }}
                  className="w-full py-3 text-center text-sm font-semibold text-[#53B4E4] hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  + Add Shift Row
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Confirm Delete Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Delete</h3>
            <p className="text-sm text-gray-600 mb-6">{confirmModal.message}</p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: '#C40E0E' }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Ward Modal */}
      {addWardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{`Add ${sectionEntityLabel}`}</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">{sectionNameLabel}</label>
              <input
                type="text"
                value={newWardName}
                onChange={(e) => setNewWardName(e.target.value)}
                placeholder={sectionNamePlaceholder}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">{`${sectionEntityLabel} Number`}</label>
              <input
                type="text"
                value={newWardNumber}
                onChange={(e) => setNewWardNumber(e.target.value)}
                placeholder="e.g., 3"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddWardModal(false);
                  setNewWardName("");
                  setNewWardNumber("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddWard}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                {`Add ${sectionEntityLabel}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Shift Row Modal */}
      {addShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Add Shift Row ({getSectionShortLabel(sections[addShiftModal.sectionIndex].title)})
            </h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Shift Label</label>
              <input
                type="text"
                value={newShiftLabel}
                onChange={(e) => setNewShiftLabel(e.target.value)}
                placeholder="e.g., Night Shift"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <input
                type="text"
                value={newShiftTime}
                onChange={(e) => setNewShiftTime(e.target.value)}
                placeholder="e.g., 11:00 PM - 07:00 AM"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddShiftModal(null);
                  setNewShiftLabel("");
                  setNewShiftTime("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddShiftRow}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Add Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Shift Row Modal */}
      {editShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Edit Shift Row ({getSectionShortLabel(sections[editShiftModal.sectionIndex].title)})
            </h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Shift Label</label>
              <input
                type="text"
                value={editShiftLabel}
                onChange={(e) => setEditShiftLabel(e.target.value)}
                placeholder="e.g., Morning Shift"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <input
                type="text"
                value={editShiftTime}
                onChange={(e) => setEditShiftTime(e.target.value)}
                placeholder="e.g., 07:00 AM - 03:00 PM"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditShiftModal(null);
                  setEditShiftLabel("");
                  setEditShiftTime("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditedShift}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {addStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Add Staff Member ({getSectionShortLabel(sections[addStaffModal.sectionIndex].title)})
            </h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Shift</label>
              <select
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Select Shift --</option>
                {sections[addStaffModal.sectionIndex].shifts.map((shift) => (
                  <option key={shift.label} value={shift.label}>
                    {shift.label} ({shift.time})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Staff ID</label>
              <select
                value={newStaffId}
                onChange={(e) => setNewStaffId(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={8}
              >
                <option value="">-- Select Staff ID --</option>
                {(staffPools[selectedStaff] || []).map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddStaffModal(null);
                  setNewStaffId("");
                  setSelectedShift("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleSaveStaff();
                }}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
