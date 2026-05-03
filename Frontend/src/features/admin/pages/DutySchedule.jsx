import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Plus,
  X,
  ChevronDown,
} from "lucide-react";

const SELECTED_STAFF_STORAGE_KEY = "admin-duty-schedule-selected-staff";
const MAIN_CATEGORY_STORAGE_KEY = "admin-duty-schedule-main-category";
const OPD_TYPE_STORAGE_KEY = "admin-duty-schedule-opd-type";
const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const DUTY_SCHEDULE_API_BASE_URL = `${API_HOST}/api/admin/duty-schedule`;
const STAFF_DIRECTORY_API_URL = `${API_HOST}/api/admin/staff-directory`;
const DOCTOR_SELECTION_STORAGE_KEY = "admin-duty-schedule-selected-doctor";

const getInitialSelectedStaff = () => {
  if (typeof window === "undefined") return "";

  return window.localStorage.getItem(SELECTED_STAFF_STORAGE_KEY) || "";
};

const getInitialMainCategory = () => {
  if (typeof window === "undefined") return "Inpatient (IPD)";
  return window.localStorage.getItem(MAIN_CATEGORY_STORAGE_KEY) || "Inpatient (IPD)";
};

const getInitialOpdType = () => {
  if (typeof window === "undefined") return "Doctor Consultation";
  return window.localStorage.getItem(OPD_TYPE_STORAGE_KEY) || "Doctor Consultation";
};

const getInitialSelectedDoctor = () => {
  if (typeof window === "undefined") return { name: "", specialization: "" };
  const stored = window.localStorage.getItem(DOCTOR_SELECTION_STORAGE_KEY);
  return stored ? JSON.parse(stored) : { name: "", specialization: "" };
};

const getWeekDays = (offset = 0) => {
  const today = new Date();
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset * 7);
  
  // Get Monday of the current week (ISO 8601 standard: Monday is first day of week)
  const dayOfWeek = currentDate.getDay(); // 0 (Sun) to 6 (Sat)
  const startOfWeek = new Date(currentDate);
  // Subtract days to get back to Monday. 
  // If today is Sun (0), go back 6 days. 
  // If today is Mon (1), go back 0 days. 
  // If today is Tue (2), go back 1 day.
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  startOfWeek.setDate(currentDate.getDate() - daysToSubtract);
  
  const dayNamesOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const days = [];
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    days.push({
      day: dayNamesOrder[i],
      date: date.getDate().toString(),
      fullDate: date,
      // Mapping back to standard indexing (Sunday=0, Monday=1...)
      // Index 0 (Mon) -> 1
      // Index 5 (Sat) -> 6
      // Index 6 (Sun) -> 0
      logicalIndex: (i + 1) % 7,
    });
  }
  
  return days;
};

const toDateKey = (date) => {
  if (!date || !(date instanceof Date)) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getWeekStartKey = (offset = 0) => {
  const days = getWeekDays(offset);
  // For backwards compatibility and system consistency, 
  // we use the Sunday that STARTS the week (the day before Monday).
  // In our Monday-start list, Monday is at index 0.
  const monday = days[0].fullDate;
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() - 1);
  return toDateKey(sunday);
};

const formatTimeTo12Hour = (value) => {
  if (!value) return "";
  const [hourString, minuteString] = value.split(":");
  const hour = Number(hourString);
  const minute = Number(minuteString);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return value;
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const paddedMinute = String(minute).padStart(2, "0");
  return `${String(hour12).padStart(2, "0")}:${paddedMinute} ${period}`;
};

const parse12HourTo24Hour = (time12h) => {
  if (!time12h) return "";
  const m = String(time12h).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return time12h;
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ampm = m[3] ? m[3].toUpperCase() : "";
  if (ampm === "PM" && h < 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${min}`;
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


export default function DutySchedule() {
  const [selectedStaff, setSelectedStaff] = useState(getInitialSelectedStaff);
  const [staffByType, setStaffByType] = useState({});
  const [isDirectoryLoading, setIsDirectoryLoading] = useState(true);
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
  const [newShiftFrom, setNewShiftFrom] = useState("09:00");
  const [newShiftTo, setNewShiftTo] = useState("17:00");
  const [newShiftRoom, setNewShiftRoom] = useState("");
  const [confirmModal, setConfirmModal] = useState(null);
  const [editShiftModal, setEditShiftModal] = useState(null);
  const [editShiftLabel, setEditShiftLabel] = useState("");
  const [editShiftFrom, setEditShiftFrom] = useState("09:00");
  const [editShiftTo, setEditShiftTo] = useState("17:00");
  const [editShiftRoom, setEditShiftRoom] = useState("");
  const [addWardModal, setAddWardModal] = useState(false);
  const [newWardName, setNewWardName] = useState("");
  const [newWardNumber, setNewWardNumber] = useState("");
  const [mainCategory, setMainCategory] = useState(getInitialMainCategory);
  const [opdType, setOpdType] = useState(getInitialOpdType);
  const [openMainCategoryDropdown, setOpenMainCategoryDropdown] = useState(false);
  const [showOpdSubMenu, setShowOpdSubMenu] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(getInitialSelectedDoctor);
  const [isDoctorDropdownOpen, setIsDoctorDropdownOpen] = useState(false);
  const doctorDropdownRef = useRef(null);
  const [activeRoomsBySection, setActiveRoomsBySection] = useState({}); // { sectionIndex: roomName }
  const [editRoomModal, setEditRoomModal] = useState(null); // { sectionIndex, roomName }
  const [newRoomNameInput, setNewRoomNameInput] = useState("");
  const [_saveStatus, setSaveStatus] = useState(null); // null | 'saving' | 'saved' | 'error'
  const [assignMultipleModal, setAssignMultipleModal] = useState(null); // { sectionIndex, dayIndex }
  const [selectedShiftForAssign, setSelectedShiftForAssign] = useState("ALL");
  const [multipleStaffInput, setMultipleStaffInput] = useState("");
  const [overrides, setOverrides] = useState({});
  
  const filteredStaffForAssign = useMemo(() => {
    if (!assignMultipleModal) return [];
    const staffList = staffByType[selectedStaff] || [];
    const currentSectionTitle = sections[assignMultipleModal.sectionIndex]?.title || "";
    
    return staffList.filter(staff => {
      if (typeof staff !== "object" || staff === null) return true;
      if (selectedStaff === "Lab Technicians") return staff.assignment === currentSectionTitle;
      if (selectedStaff === "Nurses") {
        // Show all nurses regardless of their current assignment as requested
        return true;
      }
      return true;
    });
  }, [assignMultipleModal, staffByType, selectedStaff, sections]);

  const weekStartKey = useMemo(() => getWeekStartKey(weekOffset), [weekOffset]);
  const availableStaffTypes = useMemo(() => 
    Object.keys(staffByType).filter(type => type === "Nurses" || type === "Lab Technicians" || type === "Doctors"), 
    [staffByType]
  );
  const skipNextAutoSaveRef = useRef(true);

  const isNurseDoctorOPD = useMemo(() => 
    selectedStaff === "Nurses" && 
    mainCategory === "Outpatient (OPD)" && 
    opdType === "Doctor Consultation",
    [selectedStaff, mainCategory, opdType]
  );

  const doctorGroups = useMemo(() => {
    if (!isNurseDoctorOPD || sections.length === 0) return [];
    
    const groups = {};
    sections.forEach(section => {
      // Find badge or specialization from title e.g. "Harikeshan (General Medicine)"
      let spec = section.badge || "Other";
      const match = section.title.match(/\(([^)]+)\)/);
      if (match) spec = match[1];
      
      if (!groups[spec]) groups[spec] = [];
      const docName = section.title.split(' (')[0];
      if (!groups[spec].includes(docName)) {
        groups[spec].push(docName);
      }
    });
    
    return Object.keys(groups).map(spec => ({
      title: spec,
      doctors: groups[spec]
    }));
  }, [isNurseDoctorOPD, sections]);

  const filteredSections = useMemo(() => {
    if (!isNurseDoctorOPD || !selectedDoctor.name) return sections;
    return sections.filter(s => s.title.startsWith(selectedDoctor.name));
  }, [isNurseDoctorOPD, selectedDoctor, sections]);

  const renderScheduleContent = (section, sectionIndex) => (
    <div className="animate-in fade-in slide-in-from-top-1 duration-300">
      {/* Table Header */}
      <div className={`grid ${(isNurseDoctorOPD || isNurseIPD || isDoctor) ? 'grid-cols-7' : (isDirectShiftView ? 'grid-cols-[240px_repeat(7,minmax(0,1fr))]' : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]')} border-b border-slate-200 bg-slate-50/50`}>
        {!(isNurseDoctorOPD || isNurseIPD || isDoctor) && (
          <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
            Time Slot
          </div>
        )}
        {visibleDays.map((day) => {
          const dayIndex = day.logicalIndex;
          return (
            <div key={day.date} className={`px-2 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5 ${isDirectShiftView ? 'border-l border-slate-200' : ''}`}>
              <span className="flex-shrink-0">{day.day} {day.date}</span>
              {editingSectionIndex === sectionIndex && !isNurseDoctorOPD && (
                <button 
                  type="button"
                  onClick={() => {
                    setAssignMultipleModal({ sectionIndex, dayIndex });
                    // Pre-calculate filtered staff to set initial selection
                    const staffList = staffByType[selectedStaff] || [];
                    const currentSectionTitle = sections[sectionIndex]?.title || "";
                    const filtered = staffList.filter(staff => {
                      if (typeof staff !== "object" || staff === null) return true;
                      if (selectedStaff === "Lab Technicians") return staff.assignment === currentSectionTitle;
                      if (selectedStaff === "Nurses") {
                        const wardFound = currentSectionTitle?.match(/Ward\s*\d+/i);
                        if (wardFound) return staff.assignment === wardFound[0];
                      }
                      return true;
                    });
                    if (filtered.length > 0) {
                      const firstId = typeof filtered[0] === "object" ? filtered[0].id : filtered[0];
                      setMultipleStaffInput(firstId);
                    } else {
                      setMultipleStaffInput("");
                    }
                  }}
                  className="p-1 hover:bg-slate-200 rounded-md text-blue-500 transition-colors cursor-pointer"
                  title={`Assign multiple staff for ${day.day} ${day.date}`}
                >
                  <Plus size={12} strokeWidth={2.5} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {isNurseDoctorOPD ? (
        <div className="grid grid-cols-7 border-b border-slate-100 last:border-b-0 divide-x divide-slate-100">
          {visibleDays.map((day) => {
            const dayIndex = day.logicalIndex;
            const activeShifts = (section.shifts || [])
              .map((s, i) => ({ ...s, originalIndex: i }))
              .filter(s => {
                const isDayActive = s.activeDays && s.activeDays.split(',').includes(String(dayIndex));
                if (!isDayActive) return false;

                // Check override toggle
                const dateStr = toDateKey(day.fullDate);
                const times = (s.time || "").split(" - ");
                if (dateStr && times.length === 2) {
                  const key = `${dateStr}_${times[0]}_${times[1]}`;
                  if (overrides[key] === true) return false;
                }
                return true;
              });
            return (
              <div key={day.date} className="px-2 py-4 text-center min-h-[140px] flex flex-col gap-5 bg-white">
                {activeShifts.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Off Duty</span>
                  </div>
                ) : (
                  activeShifts.map((shift, idx) => (
                    <div key={idx} className="flex flex-col gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100 shadow-sm transition-all hover:border-blue-200 hover:bg-blue-50/30">
                      <div className="text-[10px] font-bold text-blue-600 bg-white border border-blue-100 px-2 py-1 rounded-md shadow-xs">
                        {shift.time}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {((shift.staffByDay || [])[dayIndex] || []).map((staff, staffIndex) => (
                          <div key={staffIndex} className={`flex items-center ${editingSectionIndex === sectionIndex ? 'justify-between' : 'justify-center'} text-[13px] font-semibold text-slate-700 bg-white/80 px-2 py-1 rounded-lg border border-slate-200/60 group/assign shadow-sm`}>
                            <span>{staff}</span>
                            {editingSectionIndex === sectionIndex && (
                              <button 
                                onClick={() => handleRemoveStaff(sectionIndex, shift.originalIndex, dayIndex, staffIndex)}
                                className="text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                              >
                                <X size={12} />
                              </button>
                            )}
                          </div>
                        ))}
                        {editingSectionIndex === sectionIndex && isNurseDoctorOPD && (
                          <button 
                            onClick={() => handleOpenAddModal(sectionIndex, dayIndex, shift.label, shift.originalIndex)}
                            className="flex items-center justify-center w-full py-1.5 rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-all hover:bg-white"
                          >
                            <Plus size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        (section.shifts || [])
          .map((s, idx) => ({ ...s, originalIndex: idx }))
          .filter((s) => 
            isDirectShiftView || 
            (s.roomName || "General") === activeRoomsBySection[sectionIndex]
          )
          .map((shift) => (
            <div
              key={`${section.title}-${shift.originalIndex}`}
              className={`grid ${(isNurseDoctorOPD || isNurseIPD || isDoctor) ? 'grid-cols-7' : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]'} border-b border-slate-200 last:border-b-0`}
            >
              {!(isNurseDoctorOPD || isNurseIPD || isDoctor) && (
                <div className="px-4 py-4 flex items-start justify-between gap-2 bg-slate-50/30">
                  <div>
                    <p className="text-[15px] font-semibold text-slate-700">{shift.label}</p>
                    <p className="text-[12px] font-medium text-slate-400 mt-0.5">{shift.time}</p>
                  </div>
                  {editingSectionIndex === sectionIndex && (
                    <div className="mt-1 flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEditShiftModal(sectionIndex, shift.originalIndex)}
                        className="cursor-pointer"
                        style={{ color: "#E4A812" }}
                        aria-label={`Edit ${shift.label}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteShift(sectionIndex, shift.originalIndex)}
                        style={{ color: "#C40E0E" }}
                        className="cursor-pointer"
                        aria-label={`Delete ${shift.label}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {visibleDays.map((day, i) => {
                const dayIndex = day.logicalIndex;
                const isDayActive = !shift.activeDays || shift.activeDays.split(',').includes(String(dayIndex));
                let isOffByOverride = false;
                if (isDayActive && isNurseDoctorOPD) {
                   const dateStr = toDateKey(day.fullDate);
                   const times = (shift.time || "").split(" - ");
                   if (times.length === 2) {
                     const key = `${dateStr}_${times[0]}_${times[1]}`;
                     isOffByOverride = overrides[key] === true;
                   }
                }
                const isActive = isDayActive && !isOffByOverride;
                const staffList = (shift.staffByDay || [])[dayIndex] || [];
                return (
                  <div
                    key={`${section.title}-${shift.originalIndex}-${dayIndex}`}
                    className={`px-2 py-4 text-center border-l border-slate-100 ${!isDirectShiftView && i === 0 ? 'border-l-0' : ''} ${!isActive ? 'bg-slate-50/50' : ''}`}
                  >
                    {!isActive ? (
                      null
                    ) : Array.isArray(staffList) && staffList.length > 0 ? (
                    <div className="flex flex-col items-center gap-1">
                      {staffList.map((staff, staffIndex) => (
                        <div key={`${staff}-${staffIndex}`} className="inline-flex items-center gap-1">
                          <span className="inline-flex rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 border border-blue-100">
                            {staff}
                          </span>
                          {editingSectionIndex === sectionIndex && (
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveStaff(sectionIndex, shift.originalIndex, dayIndex, staffIndex)
                              }
                              className="text-slate-400 cursor-pointer hover:text-red-500 transition-colors"
                              aria-label={`Remove ${staff}`}
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                      {editingSectionIndex === sectionIndex && isNurseDoctorOPD && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddModal(sectionIndex, dayIndex, shift.label, shift.originalIndex)}
                          className="mt-1 p-1 hover:bg-blue-50 rounded-md text-[#53B4E4] transition-colors cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      )}
                    </div>
                  ) : (
                    editingSectionIndex === sectionIndex && isNurseDoctorOPD ? (
                      <button
                        type="button"
                        onClick={() => handleOpenAddModal(sectionIndex, dayIndex, shift.label, shift.originalIndex)}
                        className="p-1 hover:bg-blue-50 rounded-md text-[#53B4E4] transition-colors cursor-pointer"
                      >
                        <Plus size={12} />
                      </button>
                    ) : (
                      editingSectionIndex === sectionIndex ? null : <span className="text-[12px] italic text-slate-300">No staff</span>
                    )
                  )}
                  </div>
                );
              })}
            </div>
          ))
      )}

      {!isNurseDoctorOPD && !isNurseIPD && !isDoctor && (
        <button
          type="button"
          onClick={() => {
            setAddShiftModal({ sectionIndex });
            setNewShiftLabel("");
            setNewShiftTime("");
          }}
          className="w-full py-3 text-center text-sm font-semibold text-[#53B4E4] hover:bg-[#53B4E4]/5 transition-colors cursor-pointer border-t border-slate-100"
        >
          + Add Shift Row {isDirectShiftView ? "" : `to ${activeRoomsBySection[sectionIndex]}`}
        </button>
      )}
    </div>
  );

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        doctorDropdownRef.current &&
        !doctorDropdownRef.current.contains(event.target)
      ) {
        setIsDoctorDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (isNurseDoctorOPD && !selectedDoctor.name && doctorGroups.length > 0) {
      const firstGroup = doctorGroups[0];
      if (firstGroup.doctors.length > 0) {
        setSelectedDoctor({
          name: firstGroup.doctors[0],
          specialization: firstGroup.title
        });
      }
    }
  }, [isNurseDoctorOPD, doctorGroups, selectedDoctor.name]);

  useEffect(() => {
    if (selectedDoctor.name) {
      window.localStorage.setItem(DOCTOR_SELECTION_STORAGE_KEY, JSON.stringify(selectedDoctor));
    }
  }, [selectedDoctor]);

  useEffect(() => {
    let isActive = true;

    const loadStaffDirectory = async () => {
      setIsDirectoryLoading(true);
      try {
        const res = await fetch(STAFF_DIRECTORY_API_URL);
        if (!isActive || !res.ok) {
          return;
        }

        const data = await res.json();
        const nextStaffByType = data && typeof data.staffByType === "object" && data.staffByType !== null
          ? data.staffByType
          : {};

        if (!isActive) {
          return;
        }

        setStaffByType(nextStaffByType);
        const nextStaffTypes = Object.keys(nextStaffByType).filter(type => type === "Nurses" || type === "Lab Technicians" || type === "Doctors");
        if (nextStaffTypes.length === 0) {
          setSelectedStaff("");
          return;
        }
        setSelectedStaff((prev) => (nextStaffTypes.includes(prev) ? prev : nextStaffTypes[0]));
      } catch {
        if (isActive) {
          setStaffByType({});
        }
      } finally {
        if (isActive) {
          setIsDirectoryLoading(false);
        }
      }
    };

    void loadStaffDirectory();

    return () => {
      isActive = false;
    };
  }, []);
  
  const getCategoryParams = () => {
    if (selectedStaff !== "Nurses") return "";
    return `&mainCategory=${encodeURIComponent(mainCategory)}&opdType=${encodeURIComponent(opdType)}`;
  };

  const upsertSchedule = async (staffType, weekStart, nextSections) => {
    const encodedStaff = encodeURIComponent(staffType);
    const encodedWeek = encodeURIComponent(weekStart);
    const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}?weekStart=${encodedWeek}${getCategoryParams()}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextSections),
    });
    return res.ok;
  };

  useEffect(() => {
    if (!selectedStaff) {
      return;
    }
    window.localStorage.setItem(SELECTED_STAFF_STORAGE_KEY, selectedStaff);
  }, [selectedStaff]);

  useEffect(() => {
    window.localStorage.setItem(MAIN_CATEGORY_STORAGE_KEY, mainCategory);
  }, [mainCategory]);

  useEffect(() => {
    window.localStorage.setItem(OPD_TYPE_STORAGE_KEY, opdType);
  }, [opdType]);

  useEffect(() => {
    if (!selectedStaff) {
      setSections([]);
      setIsScheduleLoading(false);
      return;
    }

    skipNextAutoSaveRef.current = true;
    let isActive = true;

    const syncSchedule = async () => {
      const encoded = encodeURIComponent(selectedStaff);
      const encodedWeek = encodeURIComponent(weekStartKey);
      setIsScheduleLoading(true);
      setEditingSectionIndex(null);

      try {
        const isAutoSyncMode = isNurseDoctorOPD;
        const url = isAutoSyncMode
          ? `${DUTY_SCHEDULE_API_BASE_URL}/seed-defaults/${encoded}?weekStart=${encodedWeek}${getCategoryParams()}`
          : `${DUTY_SCHEDULE_API_BASE_URL}/${encoded}?weekStart=${encodedWeek}${getCategoryParams()}`;
        
        const method = isAutoSyncMode ? "POST" : "GET";

        const res = await fetch(url, { method });
        if (!isActive) return;

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.sections)) {
            setSections(data.sections);
            setIsScheduleLoading(false);
            return;
          }
        }

        if (res.status === 404) {
          const seededRes = await fetch(
            `${DUTY_SCHEDULE_API_BASE_URL}/seed-defaults/${encoded}?weekStart=${encodedWeek}${getCategoryParams()}`,
            { method: "POST" }
          );

          if (!isActive) return;

          if (seededRes.ok) {
            const seededData = await seededRes.json();
            if (Array.isArray(seededData.sections)) {
              setSections(seededData.sections);
              setIsScheduleLoading(false);
              return;
            }
          }
        }
      } catch {
        // Backend unavailable.
      }

      if (isActive) {
        setSections([]);
        setIsScheduleLoading(false);
      }
    };

    void syncSchedule();

    return () => {
      isActive = false;
    };
  }, [selectedStaff, weekStartKey, mainCategory, opdType]);

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset]);
  const visibleDays = useMemo(() => days, [days]);

  useEffect(() => {
    if (!isNurseDoctorOPD || !selectedDoctor.name || !selectedDoctor.specialization) {
      setOverrides({});
      return;
    }

    let isActive = true;
    const loadOverrides = async () => {
      if (!visibleDays || visibleDays.length < 7) return;
      const sDate = toDateKey(visibleDays[0].fullDate);
      const eDate = toDateKey(visibleDays[6].fullDate);
      if (!sDate || !eDate) return;
      
      const encodedDoctor = encodeURIComponent(selectedDoctor.name);
      const encodedSpecialization = encodeURIComponent(selectedDoctor.specialization);
      
      try {
        const res = await fetch(`${API_HOST}/api/admin/doctor-duty-fee/overrides?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}&startDate=${sDate}&endDate=${eDate}`);
        if (!isActive || !res.ok) return;
        
        const data = await res.json();
        const nextOverrides = {};
        data.forEach(o => {
           const key = `${o.date}_${o.startTime}_${o.endTime}`;
           nextOverrides[key] = o.isOff;
        });
        setOverrides(nextOverrides);
      } catch (err) {
        console.error("Failed to load overrides", err);
      }
    };
    
    loadOverrides();
    return () => { isActive = false; };
  }, [isNurseDoctorOPD, selectedDoctor, visibleDays, API_HOST]);

  useEffect(() => {
    if (!selectedStaff || isScheduleLoading) {
      return;
    }

    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }

    const autoSaveTimer = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        const isSaved = await upsertSchedule(selectedStaff, weekStartKey, sections);
        setSaveStatus(isSaved ? "saved" : "error");
      } catch {
        setSaveStatus("error");
      }

      setTimeout(() => setSaveStatus(null), 2000);
    }, 700);

    return () => clearTimeout(autoSaveTimer);
  }, [sections, selectedStaff, weekStartKey, isScheduleLoading]);


  const weekRangeLabel = useMemo(() => {
    const start = visibleDays[0]?.fullDate;
    const end = visibleDays[visibleDays.length - 1]?.fullDate;
    if (!start || !end) return "";

    const startMonth = start.toLocaleString("en-US", { month: "short" });
    const endMonth = end.toLocaleString("en-US", { month: "short" });
    return `${startMonth} ${start.getDate()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }, [visibleDays]);

  const sectionEntityLabelByStaff = {
    "Lab Technicians": "Lab",
    "Doctors": "Ward",
  };
  const sectionNameLabelByStaff = {
    "Lab Technicians": "Lab Name",
    "Doctors": "Ward Name",
  };
  const sectionDefaultNameByStaff = {
    "Lab Technicians": "New Lab",
    "Doctors": "New Ward",
  };

  const isNurseServiceOPD = selectedStaff === "Nurses" && mainCategory === "Outpatient (OPD)" && opdType === "Nurse Service";
  const isNurseIPD = selectedStaff === "Nurses" && mainCategory === "Inpatient (IPD)";
  const isLabTech = selectedStaff === "Lab Technicians";
  const isDoctor = selectedStaff === "Doctors";
  const isDirectShiftView = isNurseServiceOPD || isLabTech || isNurseIPD || isNurseDoctorOPD || isDoctor;

  const dynamicSectionEntityLabel = isNurseDoctorOPD ? "Doctor" : (isNurseServiceOPD ? "Section" : (sectionEntityLabelByStaff[selectedStaff] || "Ward"));
  const dynamicSectionNameLabel = isNurseDoctorOPD ? "Doctor Name" : (isNurseServiceOPD ? "Section Name" : (sectionNameLabelByStaff[selectedStaff] || "Ward Name"));

  const handleDeleteSection = (sectionIndex) => {
    const sectionTitle = sections[sectionIndex].title;
    setConfirmModal({
      message: `Delete "${sectionTitle}"? This will remove all its shifts and staff assignments from ALL weeks.`,
      onConfirm: async () => {
        try {
          const encodedStaff = encodeURIComponent(selectedStaff);
          const encodedTitle = encodeURIComponent(sectionTitle);
          const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/sections?sectionTitle=${encodedTitle}${getCategoryParams()}`, {
            method: "DELETE"
          });
          
          if (res.ok) {
            setSections((prev) => prev.filter((_, idx) => idx !== sectionIndex));
            if (editingSectionIndex === sectionIndex) setEditingSectionIndex(null);
          } 
        } catch (error) {
          console.error("Error deleting section across weeks", error);
        }
        setConfirmModal(null);
      },
    });
  };

  const handleToggleEdit = (sectionIndex) => {
    setEditingSectionIndex((prev) => (prev === sectionIndex ? null : sectionIndex));
  };

  const handleOpenAddModal = (sectionIndex, dayIndex, targetShift = "", shiftIndex = -1) => {
    setAddStaffModal({ sectionIndex, dayIndex, shiftIndex });
    setNewStaffId("");
    setSelectedShift(targetShift);
  };

  const handleSaveStaff = () => {
    if (!newStaffId.trim() || !selectedShift) return;
    
    const { sectionIndex, dayIndex, shiftIndex: modalShiftIndex } = addStaffModal;
    let shiftIndex = modalShiftIndex;
    
    // Fallback to label search if index not provided (for dropdown selection)
    if (shiftIndex === undefined || shiftIndex === -1) {
      shiftIndex = sections[sectionIndex].shifts.findIndex(
        (shift) => shift.label === selectedShift
      );
    }
    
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

  const handleAddShiftRow = async () => {
    if (!newShiftLabel.trim() || !newShiftFrom || !newShiftTo) return;
    const { sectionIndex } = addShiftModal;
    const roomToAdd = activeRoomsBySection[sectionIndex] || newShiftRoom.trim();
    if (!roomToAdd && !isDirectShiftView) return;

    const timeRange = `${formatTimeTo12Hour(newShiftFrom)} - ${formatTimeTo12Hour(newShiftTo)}`;

    if (selectedStaff === "Lab Technicians" || selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const encodedSection = encodeURIComponent(sections[sectionIndex].title);
        const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}${getCategoryParams()}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: newShiftLabel.trim(),
            roomName: roomToAdd,
            time: timeRange
          })
        });
        if (res.ok) {
          // Refresh sections to get the new structure across all weeks
          skipNextAutoSaveRef.current = true;
          const encodedWeek = encodeURIComponent(weekStartKey);
          const syncRes = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}?weekStart=${encodedWeek}${getCategoryParams()}`);
          if (syncRes.ok) {
            const data = await syncRes.json();
            if (Array.isArray(data.sections)) setSections(data.sections);
          }
        }
      } catch (error) {
        console.error("Error adding shift across weeks", error);
      }
    } else {
      setSections((prev) => {
        const updated = JSON.parse(JSON.stringify(prev));
        updated[sectionIndex].shifts.push({
          label: newShiftLabel.trim(),
          roomName: roomToAdd,
          time: timeRange,
          staffByDay: Array.from({ length: 7 }, () => []),
        });
        return updated;
      });
    }
    
    if (roomToAdd) {
      setActiveRoomsBySection(prev => ({ ...prev, [sectionIndex]: roomToAdd }));
    }
    setAddShiftModal(null);
    setNewShiftLabel("");
    setNewShiftFrom("09:00");
    setNewShiftTo("17:00");
    setNewShiftRoom("");
  };


  const handleAddWard = async () => {
    const detectedNextWardNumber =
      sections.reduce((highest, section) => {
        const match = section.title.match(/(?:Ward|Desk|Unit|Counter|Section)\s*(\d+)/i);
        if (!match) return highest;
        return Math.max(highest, Number(match[1]));
      }, 0) + 1;

    const wardNumber = newWardNumber.trim() || String(detectedNextWardNumber);
    const wardName = newWardName.trim() || sectionDefaultNameByStaff[selectedStaff] || "Draft Ward";
    const fullTitle = (selectedStaff === "Lab Technicians" || selectedStaff === "Doctors" || dynamicSectionEntityLabel === "Section" || mainCategory === "Inpatient (IPD)")
      ? wardName 
      : `${wardName} (${dynamicSectionEntityLabel} ${wardNumber})`;

    if (selectedStaff === "Lab Technicians" || selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/sections?${getCategoryParams().substring(1)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: fullTitle, badge: "Draft Mode", dotColor: "bg-amber-400" })
        });
        if (res.ok) {
          setSections((prev) => [...prev, { title: fullTitle, badge: "Draft Mode", dotColor: "bg-amber-400", shifts: [] }]);
        }
      } catch (error) {
        console.error("Error adding section across weeks", error);
      }
    } else {
      setSections((prev) => [
        ...prev,
        {
          title: fullTitle,
          badge: "Draft Mode",
          dotColor: "bg-amber-400",
          shifts: [],
        },
      ]);
    }
    setAddWardModal(false);
    setNewWardName("");
    setNewWardNumber("");
  };

  const handleOpenEditShiftModal = (sectionIndex, shiftIndex) => {
    const shift = sections[sectionIndex].shifts[shiftIndex];
    setEditShiftModal({ sectionIndex, shiftIndex });
    setEditShiftLabel(shift.label);
    const times = (shift.time || "").split(" - ");
    setEditShiftFrom(parse12HourTo24Hour(times[0]) || "09:00");
    setEditShiftTo(parse12HourTo24Hour(times[1]) || "17:00");
    setEditShiftRoom(shift.roomName || "");
  };

  const handleSaveEditedShift = async () => {
    if (!editShiftModal || !editShiftLabel.trim() || !editShiftFrom || !editShiftTo) return;

    const { sectionIndex, shiftIndex } = editShiftModal;
    const oldShift = sections[sectionIndex].shifts[shiftIndex];
    const timeRange = `${formatTimeTo12Hour(editShiftFrom)} - ${formatTimeTo12Hour(editShiftTo)}`;

    if (selectedStaff === "Lab Technicians" || selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const encodedSection = encodeURIComponent(sections[sectionIndex].title);
        const res = await fetch(
          `${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}&oldLabel=${encodeURIComponent(oldShift.label)}&oldTime=${encodeURIComponent(oldShift.time)}${getCategoryParams()}`, 
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              label: editShiftLabel.trim(),
              roomName: editShiftRoom.trim(),
              time: timeRange
            })
          }
        );
        if (res.ok) {
          // Update locally for all weeks view
          setSections((prev) => {
            const updated = JSON.parse(JSON.stringify(prev));
            updated[sectionIndex].shifts[shiftIndex].label = editShiftLabel.trim();
            updated[sectionIndex].shifts[shiftIndex].time = timeRange;
            updated[sectionIndex].shifts[shiftIndex].roomName = editShiftRoom.trim();
            return updated;
          });
        }
      } catch (error) {
        console.error("Error updating shift across weeks", error);
      }
    } else {
      setSections((prev) => {
        const updated = JSON.parse(JSON.stringify(prev));
        updated[sectionIndex].shifts[shiftIndex].label = editShiftLabel.trim();
        updated[sectionIndex].shifts[shiftIndex].time = timeRange;
        updated[sectionIndex].shifts[shiftIndex].roomName = editShiftRoom.trim();
        return updated;
      });
    }
    setEditShiftModal(null);
    setEditShiftLabel("");
    setEditShiftFrom("09:00");
    setEditShiftTo("17:00");
    setEditShiftRoom("");
  };

  const handleDeleteShift = (sectionIndex, shiftIndex) => {
    const shift = sections[sectionIndex].shifts[shiftIndex];
    setConfirmModal({
      message: `Delete "${shift.label}" shift row from ${getSectionShortLabel(sections[sectionIndex].title)}?`,
      onConfirm: async () => {
        if (selectedStaff === "Lab Technicians" || selectedStaff === "Nurses" || selectedStaff === "Doctors") {
          try {
            const encodedStaff = encodeURIComponent(selectedStaff);
            const encodedSection = encodeURIComponent(sections[sectionIndex].title);
            const res = await fetch(
              `${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}&label=${encodeURIComponent(shift.label)}&time=${encodeURIComponent(shift.time)}${getCategoryParams()}`,
              { method: "DELETE" }
            );
            if (res.ok) {
              setSections((prev) => {
                const updated = JSON.parse(JSON.stringify(prev));
                updated[sectionIndex].shifts.splice(shiftIndex, 1);
                return updated;
              });
            }
          } catch (error) {
            console.error("Error deleting shift across weeks", error);
          }
        } else {
          setSections((prev) => {
            const updated = JSON.parse(JSON.stringify(prev));
            updated[sectionIndex].shifts.splice(shiftIndex, 1);
            return updated;
          });
        }
        setConfirmModal(null);
      },
    });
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
  
    const handleAssignMultiple = (staffId) => {
      if (!assignMultipleModal || !staffId) return;
      const { sectionIndex, dayIndex } = assignMultipleModal;
      const tidiedStaffId = staffId.trim().toUpperCase();
      
      setSections(prev => {
        const updated = JSON.parse(JSON.stringify(prev));
        const section = updated[sectionIndex];
        if (!section || !section.shifts) return updated;

        section.shifts.forEach(shift => {
          // Robust check for active day
          const isActive = (isNurseDoctorOPD || !shift.activeDays) 
            ? true 
            : shift.activeDays.split(',').includes(String(dayIndex));
            
          if (!isActive) return;

          // If ALL or this specific shift matches
          if (selectedShiftForAssign === "ALL" || shift.label === selectedShiftForAssign) {
            if (!Array.isArray(shift.staffByDay)) {
              shift.staffByDay = Array.from({ length: 7 }, () => []);
            }
            if (!Array.isArray(shift.staffByDay[dayIndex])) {
              shift.staffByDay[dayIndex] = [];
            }
            if (!shift.staffByDay[dayIndex].includes(tidiedStaffId)) {
              shift.staffByDay[dayIndex].push(tidiedStaffId);
            }
          }
        });
        return updated;
      });
      setAssignMultipleModal(null);
    };

  return (
    <div className="w-[calc(100%+3rem)] min-h-full bg-[#F9F9F9] -mx-6 -my-6 px-6 py-6">
      
      {/* Header */}
      <div className="mb-4 px-6 pt-1 flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
          <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
          <ChevronRight size={16} />
          <h1 className="font-bold text-[#111318]">Duty Schedule</h1>
        </div>
      </div>


      {/* Duty Tables Content */}
      <div className="mt-4 px-6 pb-6 space-y-5">
        
        {/* Navigation and Actions Row */}
        <div className="flex flex-col gap-2">
          {/* Main Controls Row: Navigation (Left) and Actions (Right) */}
          <div className="flex items-center justify-between">
            {/* Navigation Group */}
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
                onClick={() => setWeekOffset(0)}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Today
              </button>
            </div>

            {/* Actions Group: Add Ward, Category, Support Staff */}
            <div className="flex items-end gap-3 -mt-8">
              {!isNurseDoctorOPD && !isNurseIPD && !isLabTech && !isDoctor && (
                <button
                  type="button"
                  onClick={() => {
                    setAddWardModal(true);
                    setNewWardName("");
                    setNewWardNumber("");
                  }}
                  className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:opacity-90 cursor-pointer mb-0.5"
                  style={{ backgroundColor: "#53B4E4" }}
                >
                  <Plus size={16} />
                  {`Add ${dynamicSectionEntityLabel}`}
                </button>
              )}


              {selectedStaff === "Nurses" && (
                <div className="relative w-[240px]">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Category</span>
                  <div
                    onClick={() => {
                      setOpenMainCategoryDropdown(!openMainCategoryDropdown);
                      setShowOpdSubMenu(false);
                      setOpenDropdown(false);
                    }}
                    className="flex items-center gap-2 border border-gray-300 rounded-md bg-[#E6EDF5] px-3 py-2 cursor-pointer"
                  >
                    <Check size={14} className="flex-shrink-0" />
                    <span className="truncate">
                      {mainCategory === "Outpatient (OPD)" ? `OPD - ${opdType}` : mainCategory}
                    </span>
                  </div>
                  
                  {openMainCategoryDropdown && (
                    <div className="absolute z-30 w-full mt-1 bg-[#E6EDF5] border border-gray-300 rounded-md shadow-lg overflow-hidden">
                      <div
                        onClick={() => {
                          setMainCategory("Inpatient (IPD)");
                          setOpenMainCategoryDropdown(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer ${mainCategory === "Inpatient (IPD)" ? 'bg-blue-50 text-blue-600 font-semibold' : ''}`}
                      >
                        {mainCategory === "Inpatient (IPD)" ? <Check size={14} /> : <span className="w-[14px]" />}
                        Inpatient (IPD)
                      </div>
                      
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowOpdSubMenu(!showOpdSubMenu);
                        }}
                        className={`flex items-center justify-between gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer ${mainCategory === "Outpatient (OPD)" ? 'bg-blue-50 text-blue-600 font-semibold' : ''}`}
                      >
                        <div className="flex items-center gap-2">
                          {mainCategory === "Outpatient (OPD)" ? <Check size={14} /> : <span className="w-[14px]" />}
                          Outpatient (OPD)
                        </div>
                        <ChevronRight size={14} className={`transition-transform ${showOpdSubMenu ? 'rotate-90' : ''}`} />
                      </div>
                      
                      {showOpdSubMenu && (
                        <div className="bg-white/50 border-t border-gray-200">
                          {["Doctor Consultation", "Nurse Service"].map((type) => (
                            <div
                              key={type}
                              onClick={() => {
                                setMainCategory("Outpatient (OPD)");
                                setOpdType(type);
                                setOpenMainCategoryDropdown(false);
                                setShowOpdSubMenu(false);
                              }}
                              className={`flex items-center gap-2 pl-8 pr-3 py-2 hover:bg-gray-200 cursor-pointer text-sm ${opdType === type && mainCategory === "Outpatient (OPD)" ? 'font-semibold text-blue-600' : ''}`}
                            >
                              {opdType === type && mainCategory === "Outpatient (OPD)" ? <Check size={12} /> : <span className="w-[12px]" />}
                              {type}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="relative w-[200px]">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">Support Staff</span>
                <div
                  onClick={() => {
                    setOpenDropdown(!openDropdown);
                    setOpenMainCategoryDropdown(false);
                    setShowOpdSubMenu(false);
                  }}
                  className="flex items-center gap-2 border border-gray-300 rounded-md bg-[#E6EDF5] px-3 py-2 cursor-pointer"
                >
                  <Check size={14} className="flex-shrink-0" />
                  <span className="truncate">
                    {selectedStaff || "Select"}
                  </span>
                </div>

                {openDropdown && (
                  <div className="absolute z-30 w-full mt-1 bg-[#E6EDF5] border border-gray-300 rounded-md shadow-lg">
                    {availableStaffTypes.map((staff) => (
                      <div
                        key={staff}
                        onClick={() => {
                          setSelectedStaff(staff);
                          setEditingSectionIndex(null);
                          setOpenDropdown(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer whitespace-nowrap ${selectedStaff === staff ? 'bg-blue-50 text-blue-600 font-semibold' : ''}`}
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

          </div>
        </div>

        {/* Main Content Area */}
        {isDirectoryLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm font-medium text-slate-500 shadow-sm mx-6">
            Loading staff directory...
          </div>
        ) : isNurseDoctorOPD ? (
          /* UNIFIED BOX FOR OPD DOCTOR CONSULTATION */
          <div className="mx-0 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            {/* 1. Selection Header Section */}
            <div className="p-4 pb-5 bg-slate-50/20 flex justify-between items-start">
              <div>
                <label className="block text-[15px] font-bold text-[#2b2b2b] mb-1.5">
                  Select Doctor
                </label>

                <div className="relative w-[300px]" ref={doctorDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsDoctorDropdownOpen((prev) => !prev)}
                    className="w-full h-[38px] rounded-md border border-[#bfc7d2] bg-[#f9fafb] px-3 pr-10 text-sm text-slate-800 outline-none flex items-center text-left cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <span className="truncate">
                      {selectedDoctor.name && selectedDoctor.specialization
                        ? `${selectedDoctor.name} - ${selectedDoctor.specialization}`
                        : "Select doctor"}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition-transform ${
                        isDoctorDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isDoctorDropdownOpen && (
                    <div className="absolute top-full left-0 z-30 mt-2 w-full max-h-[380px] overflow-y-auto rounded-2xl border border-[#d5dde8] bg-white p-4 shadow-xl ring-1 ring-black ring-opacity-5">
                      {doctorGroups.map((group) => (
                        <div key={group.title} className="mb-5 last:mb-0">
                          <h4 className="mb-2 text-[20px] font-semibold italic text-[#1f2937] underline decoration-1 underline-offset-4">
                            {group.title}
                          </h4>
                          <div className="space-y-2">
                            {group.doctors.map((doctor) => (
                              <button
                                key={`${group.title}-${doctor}`}
                                type="button"
                                onClick={() => {
                                  setSelectedDoctor({
                                    name: doctor,
                                    specialization: group.title,
                                  });
                                  setIsDoctorDropdownOpen(false);
                                }}
                                className={`block w-full text-left text-[15px] uppercase cursor-pointer transition-colors ${
                                  selectedDoctor.name === doctor &&
                                  selectedDoctor.specialization === group.title
                                    ? "font-bold text-[#53B4E4] scale-105 origin-left"
                                    : "text-[#2f343b] hover:text-[#53B4E4]"
                                }`}
                              >
                                {doctor}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Edit Button moved here for OPD Doctor view */}
              <div className="mt-7">
                {filteredSections.length > 0 && (
                  <button 
                    type="button" 
                    onClick={() => handleToggleEdit(sections.findIndex(s => s.title === filteredSections[0].title))}
                    className="p-2 hover:bg-slate-200/50 rounded-lg transition-colors cursor-pointer"
                    style={{ color: editingSectionIndex === sections.findIndex(s => s.title === filteredSections[0].title) ? '#22c55e' : '#E4A812' }}
                    aria-label={editingSectionIndex === sections.findIndex(s => s.title === filteredSections[0].title) ? "Save Schedule" : "Edit Schedule"}
                  >
                    {editingSectionIndex === sections.findIndex(s => s.title === filteredSections[0].title) ? (
                      <Check size={20} strokeWidth={2.5} />
                    ) : (
                      <Pencil size={18} />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* 2. Schedule Grid Area */}
            {isScheduleLoading ? (
              <div className="py-20 text-center animate-pulse">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#53B4E4] border-r-transparent mb-3"></div>
                <p className="text-sm font-medium text-slate-400">Loading schedule details...</p>
              </div>
            ) : filteredSections.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-sm font-medium text-slate-400">No schedule found for this doctor.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredSections.map((section, sectionIndex) => (
                  <div key={section.title} className="flex flex-col">
                    <div className="overflow-x-auto">
                      <div className="min-w-[920px]">
                        {renderScheduleContent(section, sections.findIndex(s => s.title === section.title))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* STANDARD LIST VIEW FOR OTHER MODES */
          <div className="flex flex-col gap-6">
            {isScheduleLoading ? (
              <div className="mx-6 rounded-2xl border border-slate-200 bg-white px-6 py-20 text-center text-sm font-medium text-slate-500 shadow-sm">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#53B4E4] border-r-transparent mb-3"></div>
                <p>Syncing saved schedule...</p>
              </div>
            ) : sections.length === 0 ? (
              <div className="mx-6 h-64 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-sm">
                <p className="text-slate-400 font-medium">No units found for current selection.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {sections.map((section, sectionIndex) => (
                  <article key={section.title} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mx-0">
                    <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/40">
                      <div className="flex items-center gap-3">
                        <h3 className="text-[17px] font-semibold text-slate-800">
                          {dynamicSectionEntityLabel === "Section" 
                            ? section.title.replace(/\s*\(Section\s*\d+\)$/i, "") 
                            : section.title}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                          {`${getScheduledStaffCount(section)} Staff Assigned`}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleEdit(sectionIndex)}
                          className="p-1.5 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                          style={{ color: editingSectionIndex === sectionIndex ? '#22c55e' : '#E4A812' }}
                          aria-label={editingSectionIndex === sectionIndex ? "Save Schedule" : `Edit ${section.title}`}
                        >
                          {editingSectionIndex === sectionIndex ? (
                            <Check size={20} strokeWidth={2.5} />
                          ) : (
                            <Pencil size={18} />
                          )}
                        </button>
                        {(!isNurseDoctorOPD && !isNurseIPD && !isDoctor && !isLabTech) && (
                          <button 
                            type="button" 
                            onClick={() => handleDeleteSection(sectionIndex)}
                            className="cursor-pointer"
                            style={{ color: '#C40E0E' }}
                            aria-label={`Delete ${section.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </header>
                    <div className="overflow-x-auto">
                      <div className="min-w-[920px]">
                        {renderScheduleContent(section, sectionIndex)}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {confirmModal.title || "Confirm Delete"}
            </h3>
            <p className="text-sm text-gray-600 mb-6">{confirmModal.message}</p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-white rounded-md cursor-pointer text-sm font-medium"
                style={{ backgroundColor: confirmModal.confirmColor || '#C40E0E' }}
              >
                {confirmModal.confirmText || "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Ward Modal */}
      {addWardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{`Add ${dynamicSectionEntityLabel}`}</h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">{dynamicSectionNameLabel}</label>
              <input
                type="text"
                value={newWardName}
                onChange={(e) => setNewWardName(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {!isDirectShiftView && mainCategory !== "Inpatient (IPD)" && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">{`${dynamicSectionEntityLabel} Number`}</label>
                <input
                  type="text"
                  value={newWardNumber}
                  onChange={(e) => setNewWardNumber(e.target.value)}
                  className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div className="flex gap-3 justify-end mt-6">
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
                {`Add ${dynamicSectionEntityLabel}`}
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

            {!isDirectShiftView && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Room No</label>
                <input
                  type="text"
                  value={newShiftRoom}
                  onChange={(e) => setNewShiftRoom(e.target.value)}
                  className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {(!activeRoomsBySection[addShiftModal.sectionIndex] && !isDirectShiftView) ? null : (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Shift Label</label>
                  <input
                    type="text"
                    value={newShiftLabel}
                    onChange={(e) => setNewShiftLabel(e.target.value)}
                    className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="mb-6 flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                    <input
                      type="time"
                      value={newShiftFrom}
                      onChange={(e) => setNewShiftFrom(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                    <input
                      type="time"
                      value={newShiftTo}
                      onChange={(e) => setNewShiftTo(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddShiftModal(null);
                  setNewShiftLabel("");
                  setNewShiftFrom("09:00");
                  setNewShiftTo("17:00");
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

            {!isDirectShiftView && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Room No</label>
                <input
                  type="text"
                  value={editShiftRoom}
                  onChange={(e) => setEditShiftRoom(e.target.value)}
                  className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Shift Label</label>
              <input
                type="text"
                value={editShiftLabel}
                onChange={(e) => setEditShiftLabel(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6 flex gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                <input
                  type="time"
                  value={editShiftFrom}
                  onChange={(e) => setEditShiftFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                <input
                  type="time"
                  value={editShiftTo}
                  onChange={(e) => setEditShiftTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditShiftModal(null);
                  setEditShiftLabel("");
                  setEditShiftFrom("09:00");
                  setEditShiftTo("17:00");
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
              {isNurseDoctorOPD && selectedShift && (
                <div className="text-sm font-medium text-blue-500 mt-1">
                  Shift: {selectedShift} ({
                    (addStaffModal.shiftIndex !== -1 
                      ? sections[addStaffModal.sectionIndex].shifts[addStaffModal.shiftIndex] 
                      : sections[addStaffModal.sectionIndex].shifts.find(s => s.label === selectedShift)
                    )?.time
                  })
                </div>
              )}
            </h3>
            
            {!isNurseDoctorOPD && (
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
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Staff ID</label>
              <select
                value={newStaffId}
                onChange={(e) => setNewStaffId(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                size={8}
              >
                <option value="">-- Select Staff ID --</option>
                {(staffByType[selectedStaff] || [])
                  .filter(staff => {
                    // Fallback for strings during backend reload
                    if (typeof staff !== "object" || staff === null) return true;

                    const currentSectionTitle = sections[addStaffModal.sectionIndex]?.title;
                    if (selectedStaff === "Lab Technicians") return staff.assignment === currentSectionTitle;
                    if (selectedStaff === "Nurses") {
                      // Show all nurses regardless of their current assignment as requested
                      return true;
                    }
                    return true;
                  })
                  .map((staff) => {
                    const id = typeof staff === "object" ? staff.id : staff;
                    return (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    );
                  })}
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
      {/* Edit Room Name Modal */}
      {editRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Room No</h3>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">New Room No</label>
              <input
                type="text"
                value={newRoomNameInput}
                onChange={(e) => setNewRoomNameInput(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setEditRoomModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { sectionIndex, roomName: oldRoomName } = editRoomModal;
                  const newName = newRoomNameInput.trim();
                  if (!newName) return;

                  try {
                    const encodedStaff = encodeURIComponent(selectedStaff);
                    const encodedSection = encodeURIComponent(sections[sectionIndex].title);
                    const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/rooms?sectionTitle=${encodedSection}&oldRoomName=${encodeURIComponent(oldRoomName)}&newRoomName=${encodeURIComponent(newName)}${getCategoryParams()}`, {
                      method: "PUT"
                    });

                    if (res.ok) {
                      setSections((prev) => {
                        const updated = JSON.parse(JSON.stringify(prev));
                        updated[sectionIndex].title = newName;
                        return updated;
                      });
                      // Also update active room if it was this one
                      if (activeRoomsBySection[sectionIndex] === oldRoomName) {
                        setActiveRoomsBySection(prev => ({ ...prev, [sectionIndex]: newName }));
                      }
                      setEditRoomModal(null);
                    }
                  } catch (err) {
                    console.error("Failed to rename section:", err);
                  }
                }}
                className="px-4 py-2 text-white rounded-md cursor-pointer"
                style={{ backgroundColor: "#53B4E4" }}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Multiple Modal */}
      {assignMultipleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Assign Staff for Day ({visibleDays.find(d => d.logicalIndex === assignMultipleModal.dayIndex)?.day} {visibleDays.find(d => d.logicalIndex === assignMultipleModal.dayIndex)?.date})
            </h3>
            
            {!isNurseIPD && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Target Shift</label>
                <select
                  value={selectedShiftForAssign}
                  onChange={(e) => setSelectedShiftForAssign(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="ALL">All Shifts for the Day</option>
                  {sections[assignMultipleModal.sectionIndex]?.shifts.map(shift => (
                    <option key={shift.label} value={shift.label}>
                      {shift.label} ({shift.time})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <p className="text-xs text-slate-500 mb-4 italic">
              {isNurseIPD || selectedShiftForAssign === "ALL" 
                ? `Select a ${selectedStaff.replace(/s$/, '')} to assign to ALL shifts for this day.`
                : `Select a ${selectedStaff.replace(/s$/, '')} to assign to the "${selectedShiftForAssign}" shift.`}
            </p>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Registered {selectedStaff}</label>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <select
                  className="w-full border-none focus:ring-0 text-sm"
                  size={8}
                  value={multipleStaffInput}
                  onChange={(e) => setMultipleStaffInput(e.target.value)}
                >
                  {filteredStaffForAssign.length === 0 && (
                    <option disabled className="p-3 text-slate-400 italic">No registered {selectedStaff} found for this area</option>
                  )}
                  {filteredStaffForAssign.map((staff) => {
                    const id = typeof staff === "object" ? staff.id : staff;
                    return (
                      <option 
                        key={id} 
                        value={id}
                        className="p-3 text-slate-800 font-medium checked:bg-blue-100 selection:bg-blue-100"
                      >
                        {id}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAssignMultipleModal(null)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (multipleStaffInput) {
                    handleAssignMultiple(multipleStaffInput);
                    setMultipleStaffInput("");
                  }
                }}
                disabled={!multipleStaffInput}
                className={`px-4 py-2 rounded-md text-white text-sm font-medium transition-all ${!multipleStaffInput ? 'bg-slate-300 cursor-not-allowed' : 'bg-[#53B4E4] cursor-pointer hover:opacity-90 shadow-sm'}`}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
