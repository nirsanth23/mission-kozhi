import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { validateDutyOverlap } from "../../../services/adminService";
import AdminConfirmModal from "../components/AdminConfirmModal";
import Breadcrumbs from "../components/Breadcrumbs";
import { Pagination } from "../../../utils/pagination.jsx";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Plus,
  X,
  ChevronDown,
  Bell,
  Send,
  AlertTriangle,
  Clock,
  Search,
} from "lucide-react";
import customSwal from "../../../utils/customSwal.js";

import { sendUnitWeekNotification } from "../../../services/adminService";

const SELECTED_STAFF_STORAGE_KEY = "admin-duty-schedule-selected-staff";
const MAIN_CATEGORY_STORAGE_KEY = "admin-duty-schedule-main-category";
const OPD_TYPE_STORAGE_KEY = "admin-duty-schedule-opd-type";
const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const DUTY_SCHEDULE_API_BASE_URL = `${API_HOST}/api/admin/duty-schedule`;
const STAFF_DIRECTORY_API_URL = `${API_HOST}/api/admin/staff-directory`;
const DOCTOR_SELECTION_STORAGE_KEY = "admin-duty-schedule-selected-doctor";

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};


const getInitialSelectedStaff = () => {
  if (typeof window === "undefined") return "Nurses";
  return window.localStorage.getItem(SELECTED_STAFF_STORAGE_KEY) || "Nurses";
};

const getInitialMainCategory = () => {
  if (typeof window === "undefined") return "HEAD_NURSE";
  const stored = window.localStorage.getItem(MAIN_CATEGORY_STORAGE_KEY);
  if (!stored) return "HEAD_NURSE";
  if (stored === "Head Nurse") return "HEAD_NURSE";
  if (stored === "Inpatient (IPD)") return "STAFF_NURSE";
  if (stored === "Outpatient (OPD)") return "CONSULTATION_NURSE";
  return stored;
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
      // Index 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun
      logicalIndex: i,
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
  // weekStartKey is Monday (startOfWeek, index 0 of days list)
  return toDateKey(days[0].fullDate);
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

const isPastSlot = (dateInput, timeStr = null) => {
  if (!dateInput) return false;
  const now = new Date();

  let targetDate;
  if (dateInput instanceof Date) {
    targetDate = new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
  } else if (typeof dateInput === "string") {
    const [y, m, d] = dateInput.split("-").map(Number);
    if (!y || !m || !d) return false;
    targetDate = new Date(y, m - 1, d);
  } else {
    return false;
  }

  const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (targetDate < todayDate) {
    return true;
  }

  if (targetDate.getTime() === todayDate.getTime() && timeStr) {
    const parts = String(timeStr).split("-");
    const endTimeStr = (parts.length > 1 ? parts[1] : parts[0]).trim();
    
    const parsed24 = parse12HourTo24Hour(endTimeStr);
    if (parsed24) {
      const [h, m] = parsed24.split(":").map(Number);
      const shiftEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m || 0);
      
      const startTimeStr = parts[0].trim();
      const parsedStart24 = parse12HourTo24Hour(startTimeStr);
      let isOvernight = false;
      if (parsedStart24) {
        const [sh] = parsedStart24.split(":").map(Number);
        if (h < sh) {
          isOvernight = true;
        }
      }

      if (!isOvernight && shiftEnd < now) {
        return true;
      }
    }
  }

  return false;
};

const showPastWarning = () => {
  customSwal.error("You cannot schedule or modify duty assignments for past dates or times.");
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
  const [monthOffset, setMonthOffset] = useState(0);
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
  const [unsentUnits, setUnsentUnits] = useState({}); // { [unitTitle]: true }

  const markUnitUnsent = (titleOrIndex) => {
    let title = titleOrIndex;
    if (typeof titleOrIndex === "number" && sections[titleOrIndex]) {
      title = sections[titleOrIndex].title;
    }
    if (title) {
      setUnsentUnits(prev => ({ ...prev, [title]: true }));
    }
  };
  const [selectedShiftForAssign, setSelectedShiftForAssign] = useState("");
  const [multipleStaffInput, setMultipleStaffInput] = useState("");
  const [overrides, setOverrides] = useState({});
  const [oppositeCategorySections, setOppositeCategorySections] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [removeStaffTarget, setRemoveStaffTarget] = useState(null);
  const [conflictModalData, setConflictModalData] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [wardSearchQuery, setWardSearchQuery] = useState("");

  useEffect(() => {
    setCurrentPage(1);
    setWardSearchQuery("");
  }, [selectedStaff, mainCategory, opdType, weekOffset, monthOffset]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isHeadNurse = selectedStaff === "Nurses" && (mainCategory === "HEAD_NURSE" || mainCategory === "Head Nurse");

  const getFilteredStaffForSection = (sectionIndex) => {
    const staffList = staffByType[selectedStaff] || [];
    const currentSectionTitle = sections[sectionIndex]?.title || "";
    
    return staffList.filter(staff => {
      if (typeof staff !== "object" || staff === null) return true;
      if (selectedStaff === "Nurses") {
        const cat = staff.nurseCategory || staff.nurseType || "";
        if (mainCategory === "HEAD_NURSE" || mainCategory === "Head Nurse") {
          return cat === "HEAD_NURSE" || cat === "Head Nurse";
        }
        if (mainCategory === "STAFF_NURSE" || mainCategory === "Inpatient (IPD)") {
          return cat === "STAFF_NURSE" || cat === "Normal Nurse" || cat === "Inpatient";
        }
        if (mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation")) {
          return cat === "CONSULTATION_NURSE" || cat === "OUTPATIENT_NURSE" || cat === "Doctor Consultation";
        }
        if (mainCategory === "OUTPATIENT_NURSE" || mainCategory === "Outpatient Nurse") {
          return cat === "OUTPATIENT_NURSE" || cat === "Outpatient Nurse" || cat === "Outpatient" || cat.toLowerCase().includes("outpatient");
        }
        if (mainCategory === "OT_NURSE") {
          return cat === "OT_NURSE";
        }
        if (mainCategory === "ICU_NURSE") {
          return cat === "ICU_NURSE";
        }
        if (mainCategory === "DRESSING_NURSE") {
          return cat === "DRESSING_NURSE";
        }
        return true;
      }
      return true;
    });
  };

  const filteredStaffForAssign = useMemo(() => {
    if (!assignMultipleModal) return [];
    return getFilteredStaffForSection(assignMultipleModal.sectionIndex);
  }, [assignMultipleModal, staffByType, selectedStaff, sections, mainCategory]);

  const weekStartKey = useMemo(() => {
    if (isHeadNurse) {
      const now = new Date();
      const targetMonthDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      return toDateKey(targetMonthDate);
    }
    return getWeekStartKey(weekOffset);
  }, [weekOffset, monthOffset, isHeadNurse]);
  const availableStaffTypes = useMemo(() => ["Nurses"], []);
  const skipNextAutoSaveRef = useRef(true);

  const isNurseDoctorOPD = useMemo(() => 
    selectedStaff === "Nurses" && 
    (mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation")),
    [selectedStaff, mainCategory, opdType]
  );

  const isDoctorUnit = (title) => {
    if (!title) return false;
    const lower = title.toLowerCase();
    return !lower.startsWith("room") && !lower.startsWith("ward") && !lower.startsWith("unit") && title.includes("(");
  };

  const doctorGroups = useMemo(() => {
    if (!isNurseDoctorOPD || sections.length === 0) return [];
    
    const groups = {};
    sections.filter(s => isDoctorUnit(s.title)).forEach(section => {
      // Find badge or specialization from title e.g. "Harikeshan (General Medicine)"
      let spec = section.badge || "Other";
      const match = section.title.match(/\(([^)]+)\)/);
      if (match) spec = match[1];

      // Remove General Medicine doctors from CONSULTATION_NURSE doctor list
      if (spec.toLowerCase().includes("general")) return;
      
      if (!groups[spec]) groups[spec] = [];
      const rawName = section.title.split(' (')[0];
      const normalizedName = rawName.toUpperCase().replace(/^DR\.\s*/, "").trim();
      const docName = `DR. ${normalizedName}`;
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
    if (!isNurseDoctorOPD) return sections;
    const docSections = sections.filter(s => isDoctorUnit(s.title));
    if (!selectedDoctor.name) {
      return docSections.length > 0 ? [docSections[0]] : [];
    }
    return docSections.filter(s => {
       const rawName = s.title.split(' (')[0];
       const normalizedName = rawName.toUpperCase().replace(/^DR\.\s*/, "").trim();
       const docName = `DR. ${normalizedName}`;
       return docName === selectedDoctor.name;
    });
  }, [isNurseDoctorOPD, selectedDoctor, sections]);


  const renderScheduleContent = (section, sectionIndex) => (
    <div className="animate-in fade-in slide-in-from-top-1 duration-300">
      {/* Table Header */}
      <div className={`grid ${(isNurseDoctorOPD || isDoctor) ? 'grid-cols-7' : (isDirectShiftView ? (isHeadNurse ? 'grid-cols-[240px_repeat(2,minmax(0,1fr))]' : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]') : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]')} border-b border-slate-200 bg-slate-50/50`}>
        {!(isNurseDoctorOPD || isDoctor) && (
          <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
            Time Slot
          </div>
        )}
        {columnsToRender.map((day) => {
          const dayIndex = day.logicalIndex;
          return (
            <div key={day.date} className={`px-2 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5 ${isDirectShiftView ? 'border-l border-slate-200' : ''}`}>
              <span className="flex-shrink-0">{day.day} {day.date}</span>
              {editingSectionIndex === sectionIndex && !isNurseDoctorOPD && (
                <button 
                  type="button"
                  onClick={() => {
                    if (isPastDutySlot(dayIndex)) {
                      showPastWarning();
                      return;
                    }
                    setAssignMultipleModal({ sectionIndex, dayIndex });
                    const availableShifts = sections[sectionIndex]?.shifts || [];
                    if (availableShifts.length > 0) {
                      setSelectedShiftForAssign(availableShifts[0].label);
                    } else {
                      setSelectedShiftForAssign("");
                    }
                    const filtered = getFilteredStaffForSection(sectionIndex);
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
        <div className={`grid ${(isNurseDoctorOPD || isDoctor) ? 'grid-cols-7' : (isHeadNurse ? 'grid-cols-[240px_repeat(2,minmax(0,1fr))]' : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]')} border-b border-slate-100 last:border-b-0 divide-x divide-slate-100`}>
          {columnsToRender.map((day) => {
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
                        {Array.from(new Set(((shift.staffByDay || [])[dayIndex] || []))).map((staff, staffIndex) => {
                          const { name: sName, id: sId } = getStaffDisplay(staff);
                          return (
                            <div key={`${staff}-${staffIndex}`} className={`flex items-center ${editingSectionIndex === sectionIndex ? 'justify-between' : 'justify-center'} text-[13px] font-semibold text-slate-700 bg-white/80 px-2 py-1 rounded-lg border border-slate-200/60 group/assign shadow-sm`}>
                              <div className="flex flex-col items-center justify-center leading-tight">
                                <span className="text-[12px] font-semibold text-slate-800">{sName}</span>
                                {sId && sId !== sName && (
                                  <span className="text-[10px] text-blue-600 font-medium">({sId})</span>
                                )}
                              </div>
                              {editingSectionIndex === sectionIndex && (
                                <button 
                                  onClick={() => handleRemoveStaff(sectionIndex, shift.originalIndex, dayIndex, staffIndex)}
                                  className="text-slate-500 hover:text-red-600 transition-colors cursor-pointer ml-2"
                                  aria-label={`Remove ${sName}`}
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          );
                        })}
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
              className={`grid ${(isNurseDoctorOPD || isDoctor) ? 'grid-cols-7' : (isHeadNurse ? 'grid-cols-[240px_repeat(2,minmax(0,1fr))]' : 'grid-cols-[240px_repeat(7,minmax(0,1fr))]')} border-b border-slate-200 last:border-b-0`}
            >
              {!(isNurseDoctorOPD || isDoctor) && (
                <div className="px-4 py-4 flex items-start justify-between gap-2 bg-slate-50/30">
                  <div>
                    <p className="text-[15px] font-semibold text-slate-700">{shift.label}</p>
                    {!isNurseWithFixedShifts && <p className="text-[12px] font-medium text-slate-400 mt-0.5">{shift.time}</p>}
                  </div>
                  {editingSectionIndex === sectionIndex && !isNurseWithFixedShifts && (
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

              {columnsToRender.map((day, i) => {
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
                      {Array.from(new Set(staffList)).map((staff, staffIndex) => {
                        const { name: sName, id: sId } = getStaffDisplay(staff);
                        return (
                          <div key={`${staff}-${staffIndex}`} className="inline-flex items-center gap-1">
                            <span className="inline-flex flex-col items-center justify-center rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-600 border border-blue-100 leading-tight" title={`ID: ${sId || sName}`}>
                              <span className="font-semibold text-blue-700">{sName}</span>
                              {sId && sId !== sName && (
                                <span className="text-[9px] text-blue-500 font-medium">({sId})</span>
                              )}
                            </span>
                            {editingSectionIndex === sectionIndex && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveStaff(sectionIndex, shift.originalIndex, dayIndex, staffIndex)
                                }
                                className="text-slate-400 cursor-pointer hover:text-red-500 transition-colors"
                                aria-label={`Remove ${sName}`}
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {editingSectionIndex === sectionIndex && isNurseDoctorOPD && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddModal(sectionIndex, dayIndex, shift.label, shift.originalIndex)}
                          className="mt-1 p-1 hover:bg-blue-50 rounded-md text-[#061E8A] transition-colors cursor-pointer"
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
                        className="p-1 hover:bg-blue-50 rounded-md text-[#061E8A] transition-colors cursor-pointer"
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

      {!isNurseDoctorOPD && !isDoctor && !isNurseWithFixedShifts && editingSectionIndex === sectionIndex && (
        <button
          type="button"
          onClick={() => {
            setAddShiftModal({ sectionIndex });
            setNewShiftLabel("");
            setNewShiftFrom("09:00");
            setNewShiftTo("17:00");
          }}
          className="w-full py-3 text-center text-sm font-semibold text-[#061E8A] hover:bg-blue-50 transition-colors cursor-pointer border-t border-slate-100"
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
    if (isNurseDoctorOPD && doctorGroups.length > 0) {
      const isCurrentValid = doctorGroups.some((g) =>
        g.doctors.includes(selectedDoctor.name)
      );

      if (!isCurrentValid) {
        const firstGroup = doctorGroups[0];
        if (firstGroup.doctors.length > 0) {
          setSelectedDoctor({
            name: firstGroup.doctors[0],
            specialization: firstGroup.title,
          });
        }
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
        const res = await fetch(STAFF_DIRECTORY_API_URL, { headers: getAuthHeader() });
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
        const nextStaffTypes = Object.keys(nextStaffByType).filter(type => type === "Nurses");
        if (nextStaffTypes.length === 0) {
          setSelectedStaff("Nurses");
          return;
        }
        setSelectedStaff("Nurses");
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
    let catToPass = mainCategory;
    let typeToPass = opdType;
    if (mainCategory === "CONSULTATION_NURSE") {
      catToPass = "Outpatient (OPD)";
      typeToPass = "Doctor Consultation";
    }
    let params = `&mainCategory=${encodeURIComponent(catToPass)}`;
    if (catToPass === "Outpatient (OPD)") {
      params += `&opdType=${encodeURIComponent(typeToPass || "Doctor Consultation")}`;
    }
    return params;
  };

  const upsertSchedule = async (staffType, weekStart, nextSections) => {
    const encodedStaff = encodeURIComponent(staffType);
    const encodedWeek = encodeURIComponent(weekStart);
    const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}?weekStart=${encodedWeek}${getCategoryParams()}`, {
      method: "PUT",
      headers: { ...getAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify(nextSections),
    });
    return res.ok;
  };

  const handleNotifyUnitWeek = async (unitName) => {
    try {
      // 1. Auto-save current sections state to backend database first so notifications use latest assignments
      await upsertSchedule(selectedStaff, weekStartKey, sections);
      if (editingSectionIndex !== null) {
        setEditingSectionIndex(null);
      }

      const cleanUnitName = dynamicSectionEntityLabel === "Section" 
        ? unitName.replace(/\s*\(Section\s*\d+\)$/i, "") 
        : unitName;
      await sendUnitWeekNotification(
        selectedStaff,
        cleanUnitName, 
        weekStartKey, 
        mainCategory === "CONSULTATION_NURSE" ? "Outpatient (OPD)" : mainCategory,
        (mainCategory === "Outpatient (OPD)" || mainCategory === "CONSULTATION_NURSE") ? "Doctor Consultation" : ""
      );

      // Clear jumping animation for this unit once successfully sent
      setUnsentUnits(prev => {
        const next = { ...prev };
        delete next[unitName];
        delete next[cleanUnitName];
        return next;
      });

      if (isHeadNurse) {
        customSwal.success(`Schedule notifications sent successfully to all staffs assigned in ${cleanUnitName}!`);
      } else {
        customSwal.success(`Weekly schedule notifications sent successfully to all staff assigned in ${cleanUnitName}!`);
      }
    } catch (err) {
      console.error("Error sending notifications", err);
      customSwal.error("Failed to send notifications. Make sure you saved the schedule first.");
    }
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
    const isConsultationNurse = selectedStaff === "Nurses" && (
      mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation")
    );
    const isOutpatientNurse = selectedStaff === "Nurses" && (
      mainCategory === "OUTPATIENT_NURSE" || mainCategory === "Outpatient Nurse"
    );

    if (!isConsultationNurse && !isOutpatientNurse) {
      setOppositeCategorySections([]);
      return;
    }

    let active = true;
    const fetchOppositeSchedule = async () => {
      try {
        const encoded = encodeURIComponent(selectedStaff);
        const encodedWeek = encodeURIComponent(weekStartKey);
        const oppositeParams = isConsultationNurse
          ? `&mainCategory=OUTPATIENT_NURSE`
          : `&mainCategory=Outpatient%20(OPD)&opdType=Doctor%20Consultation`;

        const url = `${DUTY_SCHEDULE_API_BASE_URL}/seed-defaults/${encoded}?weekStart=${encodedWeek}${oppositeParams}`;
        const res = await fetch(url, { method: "POST", headers: getAuthHeader() });
        if (active && res.ok) {
          const data = await res.json();
          if (Array.isArray(data.sections)) {
            setOppositeCategorySections(data.sections);
          }
        }
      } catch (e) {
        console.warn("Failed to load opposite category schedule", e);
      }
    };

    fetchOppositeSchedule();
    return () => { active = false; };
  }, [selectedStaff, mainCategory, opdType, weekStartKey, sections]);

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

        const res = await fetch(url, { method, headers: getAuthHeader() });
        if (!isActive) return;

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.sections)) {
            const isFixedShiftType = selectedStaff === "Nurses" && !(mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation"));
            const DEFAULT_SHIFTS = [
              { label: "Day Shift",   time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
              { label: "Night Shift", time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
            ];
            const normalized = isFixedShiftType
              ? data.sections.map(sec => {
                  const hasDay   = (sec.shifts || []).some(s => s.label === "Day Shift");
                  const hasNight = (sec.shifts || []).some(s => s.label === "Night Shift");
                  const baseShifts = (sec.shifts || []).filter(s => s.label === "Day Shift" || s.label === "Night Shift");
                  const shifts = [
                    hasDay   ? baseShifts.find(s => s.label === "Day Shift")   : DEFAULT_SHIFTS[0],
                    hasNight ? baseShifts.find(s => s.label === "Night Shift") : DEFAULT_SHIFTS[1],
                  ];
                  return { ...sec, shifts };
                })
              : data.sections;
            setSections(normalized);
            setIsScheduleLoading(false);
            return;
          }
        }

        if (res.status === 404) {
          const seededRes = await fetch(
            `${DUTY_SCHEDULE_API_BASE_URL}/seed-defaults/${encoded}?weekStart=${encodedWeek}${getCategoryParams()}`,
            { method: "POST", headers: getAuthHeader() }
          );

          if (!isActive) return;

          if (seededRes.ok) {
            const seededData = await seededRes.json();
            if (Array.isArray(seededData.sections)) {
              const isFixedShiftType = selectedStaff === "Nurses" && !(mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation"));
              const DEFAULT_SHIFTS = [
                { label: "Day Shift",   time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
                { label: "Night Shift", time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
              ];
              const normalized = isFixedShiftType
                ? seededData.sections.map(sec => {
                    const hasDay   = (sec.shifts || []).some(s => s.label === "Day Shift");
                    const hasNight = (sec.shifts || []).some(s => s.label === "Night Shift");
                    const baseShifts = (sec.shifts || []).filter(s => s.label === "Day Shift" || s.label === "Night Shift");
                    const shifts = [
                      hasDay   ? baseShifts.find(s => s.label === "Day Shift")   : DEFAULT_SHIFTS[0],
                      hasNight ? baseShifts.find(s => s.label === "Night Shift") : DEFAULT_SHIFTS[1],
                    ];
                    return { ...sec, shifts };
                  })
                : seededData.sections;
              setSections(normalized);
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

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncSchedule();
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      isActive = false;
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [selectedStaff, weekStartKey, mainCategory, opdType]);

  const days = useMemo(() => {
    if (isHeadNurse) {
      const now = new Date();
      const targetMonthDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      const year = targetMonthDate.getFullYear();
      const month = targetMonthDate.getMonth();
      const day1 = new Date(year, month, 1);
      const day15 = new Date(year, month, 15);
      const day16 = new Date(year, month, 16);
      const dayLast = new Date(year, month + 1, 0);

      const getDayName = (d) => d.toLocaleString("en-US", { weekday: "short" });

      return [
        { 
          day: `${getDayName(day1)} 1`, 
          date: `- ${getDayName(day15)} 15`, 
          fullDate: day1, 
          logicalIndex: 0 
        },
        { 
          day: `${getDayName(day16)} 16`, 
          date: `- ${getDayName(dayLast)} ${dayLast.getDate()}`, 
          fullDate: day16, 
          logicalIndex: 1 
        }
      ];
    }
    return getWeekDays(weekOffset);
  }, [weekOffset, monthOffset, isHeadNurse]);

  const visibleDays = useMemo(() => days, [days]);

  const columnsToRender = useMemo(() => {
    return visibleDays;
  }, [visibleDays]);

  const isPastDutySlot = (dayIndex, shiftTime = null) => {
    if (isHeadNurse) {
      const now = new Date();
      const targetMonthDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      const year = targetMonthDate.getFullYear();
      const month = targetMonthDate.getMonth();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (dayIndex === 0) {
        // Slot 1: 1st - 15th. Assigning is permitted up to and including the 15th.
        const slotEnd = new Date(year, month, 15);
        return today > slotEnd;
      } else {
        // Slot 2: 16th - End of month (e.g. 31st). Assigning is permitted up to and including the last day of the month.
        const slotEnd = new Date(year, month + 1, 0);
        return today > slotEnd;
      }
    }

    const currentDays = getWeekDays(weekOffset);
    const slotDate = currentDays[dayIndex]?.fullDate;
    return isPastSlot(slotDate, shiftTime);
  };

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
        const res = await fetch(`${API_HOST}/api/admin/doctor-duty-fee/overrides?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}&startDate=${sDate}&endDate=${eDate}`, { headers: getAuthHeader() });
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
    if (isHeadNurse) {
      const now = new Date();
      const targetMonthDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
      const year = targetMonthDate.getFullYear();
      const month = targetMonthDate.getMonth();
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0);
      const startMonth = monthStart.toLocaleString("en-US", { month: "short" });
      const endMonth = monthEnd.toLocaleString("en-US", { month: "short" });
      return `${startMonth} 1 - ${endMonth} ${monthEnd.getDate()}, ${monthEnd.getFullYear()}`;
    }

    const start = visibleDays[0]?.fullDate;
    const end = visibleDays[visibleDays.length - 1]?.fullDate;
    if (!start || !end) return "";

    const startMonth = start.toLocaleString("en-US", { month: "short" });
    const endMonth = end.toLocaleString("en-US", { month: "short" });

    if (start.getFullYear() !== end.getFullYear()) {
      return `${startMonth} ${start.getDate()}, ${start.getFullYear()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
    }

    if (startMonth === endMonth) {
      return `${startMonth} ${start.getDate()} - ${end.getDate()}, ${end.getFullYear()}`;
    }

    return `${startMonth} ${start.getDate()} - ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }, [visibleDays, isHeadNurse, monthOffset]);

  const sectionEntityLabelByStaff = {
    "Doctors": "Ward",
  };
  const sectionNameLabelByStaff = {
    "Doctors": "Ward Name",
  };
  const sectionDefaultNameByStaff = {
    "Doctors": "New Ward",
  };

  const isNurseServiceOPD = false;
  const isNurseIPD = selectedStaff === "Nurses" && (mainCategory === "STAFF_NURSE" || mainCategory === "Inpatient (IPD)");
  const isBlankNurseCategory = selectedStaff === "Nurses" && (mainCategory === "OT_NURSE" || mainCategory === "ICU_NURSE" || mainCategory === "DRESSING_NURSE" || mainCategory === "OUTPATIENT_NURSE" || mainCategory === "Outpatient Nurse");
  const isDoctor = selectedStaff === "Doctors";
  // Head Nurse, Staff Nurse, OT/ICU/Dressing Nurse — fixed Day+Night shifts (excludes Outpatient Nurse)
  const isNurseWithFixedShifts = selectedStaff === "Nurses" && !isNurseDoctorOPD;
  const isDirectShiftView = isNurseIPD || isNurseDoctorOPD || isDoctor || isHeadNurse || isBlankNurseCategory;

  const dynamicSectionEntityLabel = isNurseDoctorOPD ? "Doctor" : (isBlankNurseCategory ? "Section" : (sectionEntityLabelByStaff[selectedStaff] || "Ward"));
  const dynamicSectionNameLabel = isNurseDoctorOPD ? "Doctor Name" : (isBlankNurseCategory ? "Section Name" : (sectionNameLabelByStaff[selectedStaff] || "Ward Name"));

  const handleDeleteSection = (sectionIndex) => {
    const sectionTitle = sections[sectionIndex].title;
    setConfirmModal({
      type: 'danger',
      title: "Are you sure?",
      message: `Delete "${sectionTitle}"? This will remove all its shifts and staff assignments from ALL weeks.`,
      confirmText: "Yes, Delete",
      cancelText: "Keep It",
      onConfirm: async () => {
        try {
          const encodedStaff = encodeURIComponent(selectedStaff);
          const encodedTitle = encodeURIComponent(sectionTitle);
          const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/sections?sectionTitle=${encodedTitle}${getCategoryParams()}`, {
            method: "DELETE",
            headers: getAuthHeader()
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
    const shiftTime = shiftIndex >= 0 ? sections[sectionIndex]?.shifts[shiftIndex]?.time : "";
    if (isPastDutySlot(dayIndex, shiftTime)) {
      showPastWarning();
      return;
    }
    setAddStaffModal({ sectionIndex, dayIndex, shiftIndex });
    setNewStaffId("");
    setSelectedShift(targetShift);
  };

  const isSameNurse = (nurseA, nurseB) => {
    if (!nurseA || !nurseB) return false;

    const getCleanStr = (val) => {
      if (!val) return "";
      if (typeof val === "object") {
        return `${val.id || ''} ${val.nurseId || ''} ${val.name || ''}`.trim().toUpperCase();
      }
      return String(val).trim().toUpperCase();
    };

    const strA = getCleanStr(nurseA);
    const strB = getCleanStr(nurseB);

    if (!strA || !strB) return false;
    if (strA === strB) return true;

    const nurseList = staffByType["Nurses"] || [];

    const getNurseDetails = (inputStr) => {
      const match = nurseList.find(n => {
        if (typeof n !== "object" || !n) return false;
        const nId = (n.id || "").trim().toUpperCase();
        const nNurseId = (n.nurseId || "").trim().toUpperCase();
        const nName = (n.name || "").trim().toUpperCase();

        return (nId && inputStr === nId) ||
               (nNurseId && inputStr === nNurseId) ||
               (nName && inputStr === nName) ||
               (nId && inputStr.includes(nId)) ||
               (nName && inputStr.includes(nName));
      });

      if (match) {
        return {
          id: (match.id || "").trim().toUpperCase(),
          nurseId: (match.nurseId || "").trim().toUpperCase(),
          name: (match.name || "").trim().toUpperCase(),
        };
      }
      return { id: inputStr, nurseId: inputStr, name: inputStr };
    };

    const detailsA = getNurseDetails(strA);
    const detailsB = getNurseDetails(strB);

    if (detailsA.id && detailsB.id && detailsA.id === detailsB.id) return true;
    if (detailsA.nurseId && detailsB.nurseId && detailsA.nurseId === detailsB.nurseId) return true;
    if (detailsA.name && detailsB.name && detailsA.name === detailsB.name) return true;

    return false;
  };

  const getStaffDisplay = (staffInput) => {
    let sId = "";
    let sName = "";

    if (typeof staffInput === "object" && staffInput !== null) {
      sId = staffInput.id || staffInput.nurseId || staffInput.staffId || "";
      sName = staffInput.name || staffInput.fullName || sId;
    } else if (typeof staffInput === "string") {
      const trimmed = staffInput.trim();
      const match = trimmed.match(/^(.*?)\s*\((HMS-[A-Z]+-[^)]+)\)$/i);
      if (match) {
        sName = match[1].trim();
        sId = match[2].trim();
      } else {
        sId = trimmed;
      }
    }

    const allStaff = Object.values(staffByType || {}).flat();
    const found = allStaff.find(s => {
      if (typeof s !== "object" || !s) return false;
      const id = (s.id || s.nurseId || s.staffId || "").trim().toUpperCase();
      const name = (s.name || s.fullName || "").trim().toUpperCase();
      return (sId && id === sId.toUpperCase()) || (sName && name === sName.toUpperCase());
    });

    if (found) {
      sName = found.name || found.fullName || sName || sId;
      sId = found.id || found.nurseId || found.staffId || sId;
    }

    return {
      name: sName || sId,
      id: sId
    };
  };

  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return null;
    const clean = timeStr.trim();
    const match = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return null;
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const ampm = match[3] ? match[3].toUpperCase() : null;
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return h * 60 + m;
  };

  const doTimeRangesOverlap = (timeRange1, timeRange2) => {
    if (!timeRange1 || !timeRange2) return true;
    const parts1 = timeRange1.split(" - ");
    const parts2 = timeRange2.split(" - ");
    if (parts1.length !== 2 || parts2.length !== 2) return true;

    const start1 = parseTimeToMinutes(parts1[0]);
    const end1 = parseTimeToMinutes(parts1[1]);
    const start2 = parseTimeToMinutes(parts2[0]);
    const end2 = parseTimeToMinutes(parts2[1]);

    if (start1 === null || end1 === null || start2 === null || end2 === null) return true;

    return start1 < end2 && start2 < end1;
  };

  const checkNurseDutyConflict = (sectionIndex, dayIndex, targetStaffId, shiftToAssign, targetShiftTime) => {
    const isConsultationNurse = selectedStaff === "Nurses" && (
      mainCategory === "CONSULTATION_NURSE" || (mainCategory === "Outpatient (OPD)" && opdType === "Doctor Consultation")
    );
    const isOutpatientNurse = selectedStaff === "Nurses" && (
      mainCategory === "OUTPATIENT_NURSE" || mainCategory === "Outpatient Nurse"
    );

    const isNurseCategorySubjectToRule = selectedStaff === "Nurses" && (
      mainCategory === "STAFF_NURSE" || mainCategory === "Inpatient (IPD)" ||
      mainCategory === "OUTPATIENT_NURSE" || mainCategory === "Outpatient Nurse" ||
      mainCategory === "CONSULTATION_NURSE" || mainCategory === "Doctor Consultation" ||
      mainCategory === "OT_NURSE" ||
      mainCategory === "ICU_NURSE" ||
      mainCategory === "DRESSING_NURSE" ||
      mainCategory === "HEAD_NURSE" || mainCategory === "Head Nurse"
    );

    if (!isNurseCategorySubjectToRule || !targetStaffId) return false;

    let conflictFound = false;
    let conflictingSectionTitle = "";
    let conflictingShiftLabel = "";

    sections.forEach((sec, secIdx) => {
      // Skip deactivated sections from causing conflicts
      if (sec.isDeactivated || sec.status === "Inactive") return;

      (sec.shifts || []).forEach((sh) => {
        // Skip exact same section and shift being assigned if specific shift
        if (secIdx === sectionIndex && (shiftToAssign === "ALL" || sh.label === shiftToAssign)) {
          return;
        }

        const staffOnDay = (sh.staffByDay || [])[dayIndex] || [];
        const isAssigned = staffOnDay.some(s => isSameNurse(s, targetStaffId));

        if (isAssigned) {
          if (isConsultationNurse) {
            // For Consultation Nurse: ONLY conflict if the doctor shift times OVERLAP!
            const assignedShiftTime = sh.time;
            const currentShiftTime = targetShiftTime;
            if (doTimeRangesOverlap(currentShiftTime, assignedShiftTime)) {
              conflictFound = true;
              conflictingSectionTitle = sec.title || `Doctor ${secIdx + 1}`;
              conflictingShiftLabel = `${sh.label || "Shift"} (${assignedShiftTime || "Overlapping Time"})`;
            }
          } else {
            conflictFound = true;
            conflictingSectionTitle = isHeadNurse ? (sec.title || "Head Nurse Duty") : (sec.title || `Section ${secIdx + 1}`);
            conflictingShiftLabel = sh.label || "Shift";
          }
        }
      });
    });

    // Cross-category conflict check between CONSULTATION_NURSE and OUTPATIENT_NURSE
    if ((isConsultationNurse || isOutpatientNurse) && !conflictFound) {
      const oppositeCategoryLabel = isConsultationNurse ? "Outpatient Nurse" : "Doctor Consultation";

      (oppositeCategorySections || []).forEach((sec, secIdx) => {
        // Skip deactivated sections from causing cross-category conflicts
        if (sec.isDeactivated || sec.status === "Inactive") return;

        (sec.shifts || []).forEach((sh) => {
          const staffOnDay = (sh.staffByDay || [])[dayIndex] || [];
          const isAssigned = staffOnDay.some(s => isSameNurse(s, targetStaffId));

          if (isAssigned) {
            if (isConsultationNurse) {
              const assignedShiftTime = sh.time;
              const currentShiftTime = targetShiftTime;
              if (doTimeRangesOverlap(currentShiftTime, assignedShiftTime)) {
                conflictFound = true;
                conflictingSectionTitle = `${sec.title || `Section ${secIdx + 1}`} - ${oppositeCategoryLabel}`;
                conflictingShiftLabel = `${sh.label || "Shift"} (${assignedShiftTime || "Overlapping Time"})`;
              }
            } else {
              conflictFound = true;
              conflictingSectionTitle = `${sec.title || `Section ${secIdx + 1}`} - ${oppositeCategoryLabel}`;
              conflictingShiftLabel = sh.label || "Shift";
            }
          }
        });
      });
    }

    if (conflictFound) {
      const nurseDisplay = (typeof targetStaffId === "object" ? targetStaffId.id || targetStaffId.name : targetStaffId) || "Nurse";
      const formattedShift = conflictingShiftLabel.includes("Shift") ? conflictingShiftLabel : `${conflictingShiftLabel} shift`;

      return new Promise((resolve) => {
        setConflictModalData({
          nurseDisplay,
          conflictingSectionTitle,
          formattedShift,
          resolve
        });
      });
    }

    return Promise.resolve(false);
  };

  const handleSaveStaff = async () => {
    if (!addStaffModal) return;
    if (!newStaffId.trim()) return;
    
    const { sectionIndex, dayIndex, shiftIndex: modalShiftIndex } = addStaffModal;
    let shiftIndex = modalShiftIndex;
    
    if (shiftIndex === undefined || shiftIndex === -1) {
      shiftIndex = sections[sectionIndex]?.shifts?.findIndex(
        (shift) => shift.label === selectedShift
      );
    }
    
    if (shiftIndex !== -1 && sections[sectionIndex]?.shifts[shiftIndex]) {
      const staffIdUpper = newStaffId.trim().toUpperCase();
      const currentStaffList = sections[sectionIndex]?.shifts[shiftIndex]?.staffByDay?.[dayIndex] || [];
      if (currentStaffList.some(s => isSameNurse(s, staffIdUpper))) {
        setAddStaffModal(null);
        setNewStaffId("");
        setSelectedShift("");
        return;
      }

      const shiftTime = sections[sectionIndex].shifts[shiftIndex].time || "";
      const currentShiftLabel = selectedShift || sections[sectionIndex].shifts[shiftIndex].label || "";
      
      const isBlocked = await checkNurseDutyConflict(sectionIndex, dayIndex, staffIdUpper, currentShiftLabel, shiftTime);
      if (isBlocked) {
        return;
      }
      
      applyStaffSave(sectionIndex, shiftIndex, dayIndex, staffIdUpper);
    }
  };

  const applyStaffSave = (sectionIndex, shiftIndex, dayIndex, staffIdUpper) => {
    markUnitUnsent(sectionIndex);
    setSections((prev) => {
      const updated = JSON.parse(JSON.stringify(prev));
      const currentStaff = updated[sectionIndex]?.shifts?.[shiftIndex]?.staffByDay?.[dayIndex];
      
      if (Array.isArray(currentStaff)) {
        if (currentStaff.some(s => isSameNurse(s, staffIdUpper))) {
          return prev;
        }
        updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = [
          ...currentStaff,
          staffIdUpper,
        ];
      } else {
        updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = [staffIdUpper];
      }
      return updated;
    });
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

    if (selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const encodedSection = encodeURIComponent(sections[sectionIndex].title);
        const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}${getCategoryParams()}`, {
          method: "POST",
          headers: { ...getAuthHeader(), "Content-Type": "application/json" },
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
          const syncRes = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}?weekStart=${encodedWeek}${getCategoryParams()}`, { headers: getAuthHeader() });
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
    const fullTitle = (selectedStaff === "Doctors" || selectedStaff === "Nurses" || dynamicSectionEntityLabel === "Section" || mainCategory === "Inpatient (IPD)")
      ? wardName 
      : `${wardName} (${dynamicSectionEntityLabel} ${wardNumber})`;

    if (selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const res = await fetch(`${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/sections?${getCategoryParams().substring(1)}`, {
          method: "POST",
          headers: { ...getAuthHeader(), "Content-Type": "application/json" },
          body: JSON.stringify({ title: fullTitle, badge: "Draft Mode", dotColor: "bg-amber-400" })
        });
        if (res.ok) {
          const isFixedShiftType = selectedStaff === "Nurses" && !isNurseDoctorOPD;
          const defaultShifts = isFixedShiftType
            ? [
                { label: "Day Shift",   time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
                { label: "Night Shift", time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
              ]
            : [];
          setSections((prev) => [...prev, { title: fullTitle, badge: "Draft Mode", dotColor: "bg-amber-400", shifts: defaultShifts }]);
        }
      } catch (error) {
        console.error("Error adding section across weeks", error);
      }
    } else {
      const isFixedShiftTypeLocal = selectedStaff === "Nurses" && !isNurseDoctorOPD;
      const defaultShiftsLocal = isFixedShiftTypeLocal
        ? [
            { label: "Day Shift",   time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
            { label: "Night Shift", time: "", staffByDay: Array.from({ length: 7 }, () => []), activeDays: "1,2,3,4,5,6,0" },
          ]
        : [];
      setSections((prev) => [
        ...prev,
        {
          title: fullTitle,
          badge: "Draft Mode",
          dotColor: "bg-amber-400",
          shifts: defaultShiftsLocal,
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

    if (selectedStaff === "Nurses" || selectedStaff === "Doctors") {
      try {
        const encodedStaff = encodeURIComponent(selectedStaff);
        const encodedSection = encodeURIComponent(sections[sectionIndex].title);
        const res = await fetch(
          `${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}&oldLabel=${encodeURIComponent(oldShift.label)}&oldTime=${encodeURIComponent(oldShift.time)}${getCategoryParams()}`, 
          {
            method: "PUT",
            headers: { ...getAuthHeader(), "Content-Type": "application/json" },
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
      type: 'danger',
      title: "Are you sure?",
      message: `Delete "${shift.label}" shift row from ${getSectionShortLabel(sections[sectionIndex].title)}?`,
      confirmText: "Yes, Delete",
      cancelText: "Keep It",
      onConfirm: async () => {
        if (selectedStaff === "Nurses" || selectedStaff === "Doctors") {
          try {
            const encodedStaff = encodeURIComponent(selectedStaff);
            const encodedSection = encodeURIComponent(sections[sectionIndex].title);
            const res = await fetch(
              `${DUTY_SCHEDULE_API_BASE_URL}/${encodedStaff}/shifts?sectionTitle=${encodedSection}&label=${encodeURIComponent(shift.label)}&time=${encodeURIComponent(shift.time)}${getCategoryParams()}`,
              { method: "DELETE", headers: getAuthHeader() }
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
    const shiftTime = sections[sectionIndex]?.shifts[shiftIndex]?.time;
    if (isPastDutySlot(dayIndex, shiftTime)) {
      showPastWarning();
      return;
    }
    const staffToRemove = sections[sectionIndex]?.shifts[shiftIndex]?.staffByDay[dayIndex]?.[staffIndex] || "Staff";
    const staffDisplay = typeof staffToRemove === "object" ? staffToRemove.id || staffToRemove.name : staffToRemove;

    setRemoveStaffTarget({ sectionIndex, shiftIndex, dayIndex, staffIndex, staffDisplay });
  };

  const confirmRemoveStaffAction = () => {
    if (!removeStaffTarget) return;
    const { sectionIndex, shiftIndex, dayIndex, staffIndex, staffDisplay } = removeStaffTarget;
    setRemoveStaffTarget(null);
    markUnitUnsent(sectionIndex);
    setSections((prev) => {
      const updated = [...prev];
      const currentStaff = updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex];
      if (Array.isArray(currentStaff)) {
        updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = currentStaff.filter(
          (_, idx) => idx !== staffIndex
        );
      }
      updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex] = [...updated[sectionIndex].shifts[shiftIndex].staffByDay[dayIndex]];
      return updated;
    });
    customSwal.success(`${staffDisplay} removed from shift.`);
  };
  
    const handleAssignMultiple = async (staffId) => {
      if (!assignMultipleModal || !staffId) return;
      if (!selectedShiftForAssign) {
        customSwal.error("Please select a shift to assign");
        return;
      }
      const { sectionIndex, dayIndex } = assignMultipleModal;
      const tidiedStaffId = staffId.trim().toUpperCase();

      const shiftTime = sections[sectionIndex]?.shifts?.find(s => s.label === selectedShiftForAssign)?.time || "";
      
      const isBlocked = await checkNurseDutyConflict(sectionIndex, dayIndex, tidiedStaffId, selectedShiftForAssign, shiftTime);
      if (isBlocked) {
        return;
      }
      
      applyAssignMultiple(sectionIndex, dayIndex, tidiedStaffId);
    };

    const applyAssignMultiple = (sectionIndex, dayIndex, tidiedStaffId) => {
      markUnitUnsent(sectionIndex);
      setSections(prev => {
        const updated = JSON.parse(JSON.stringify(prev));
        const section = updated[sectionIndex];
        if (!section || !section.shifts) return updated;

        section.shifts.forEach(shift => {
          const isActive = (isNurseDoctorOPD || !shift.activeDays) 
            ? true 
            : shift.activeDays.split(',').includes(String(dayIndex));
            
          if (!isActive) return;

          if (shift.label === selectedShiftForAssign) {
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

    const triggerImmediateSave = () => {
      if (sections.length > 0 && !isScheduleLoading) {
        upsertSchedule(selectedStaff, weekStartKey, sections);
      }
    };

    const handleStaffChange = (staff) => {
      if (staff !== selectedStaff) {
        setSelectedStaff(staff);
        setSections([]);
        setSelectedDoctor({ name: "", specialization: "" });
        setEditingSectionIndex(null);
      }
      setOpenDropdown(false);
    };

    const handleCategoryChange = (cat) => {
      if (cat !== mainCategory) {
        setMainCategory(cat);
        try {
          window.localStorage.setItem(MAIN_CATEGORY_STORAGE_KEY, cat);
        } catch (e) {}
        if (cat === "CONSULTATION_NURSE") {
          setOpdType("Doctor Consultation");
          try {
            window.localStorage.setItem(OPD_TYPE_STORAGE_KEY, "Doctor Consultation");
          } catch (e) {}
        }
        setSections([]);
        setSelectedDoctor({ name: "", specialization: "" });
        setEditingSectionIndex(null);
      }
      setOpenMainCategoryDropdown(false);
    };

    const handleOpdChange = (type) => {
      if ("Outpatient (OPD)" !== mainCategory || type !== opdType) {
        setMainCategory("Outpatient (OPD)");
        setOpdType(type);
        try {
          window.localStorage.setItem(MAIN_CATEGORY_STORAGE_KEY, "Outpatient (OPD)");
          window.localStorage.setItem(OPD_TYPE_STORAGE_KEY, type);
        } catch (e) {}
        setSections([]);
        setSelectedDoctor({ name: "", specialization: "" });
        setEditingSectionIndex(null);
      }
      setOpenMainCategoryDropdown(false);
      setShowOpdSubMenu(false);
    };

    return (
    <div className="w-full min-h-full font-sans p-6 space-y-6">
      
      {/* Header */}
      <div className="mb-6 px-6 pt-2">
        <Breadcrumbs
          items={[
            { label: "Duty Schedule" },
            { label: "Staff Duty" }
          ]}
        />
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[26px] font-bold text-[#061E8A] tracking-tight mb-1.5">
              Staff Duty
            </h1>
            <p className="text-[14px] text-[#64748B] font-medium">
              Manage and assign weekly duty schedules for support staff.
            </p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
            <Clock size={18} className="text-[#061E8A]" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Current Time</p>
              <p className="text-sm font-bold text-gray-800">{currentTime.toLocaleTimeString()} <span className="text-gray-500 text-xs font-medium ml-1">{currentTime.toLocaleDateString()}</span></p>
            </div>
          </div>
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
                  onClick={() => {
                    if (isHeadNurse) {
                      setMonthOffset((prev) => prev - 1);
                    } else {
                      setWeekOffset((prev) => prev - 1);
                    }
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer text-slate-600 shadow-sm"
                  aria-label={isHeadNurse ? "Previous month" : "Previous week"}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs font-semibold text-slate-700 min-w-[140px] text-center">
                  {weekRangeLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (isHeadNurse) {
                      setMonthOffset((prev) => prev + 1);
                    } else {
                      setWeekOffset((prev) => prev + 1);
                    }
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer text-slate-600 shadow-sm"
                  aria-label={isHeadNurse ? "Next month" : "Next week"}
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isHeadNurse) {
                      setMonthOffset(0);
                    } else {
                      setWeekOffset(0);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-sm ml-2"
                >
                  Today
                </button>
              </div>

              {/* Search Bar for Staff Nurse Wards */}
              {selectedStaff === "Nurses" && (mainCategory === "STAFF_NURSE" || mainCategory === "Inpatient (IPD)") && (
                <div className="relative w-64">
                  <input
                    type="text"
                    value={wardSearchQuery}
                    onChange={(e) => {
                      setWardSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search ward..."
                    className="w-full h-8 pl-8 pr-7 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#061E8A] focus:border-[#061E8A] text-slate-700 placeholder-slate-400 shadow-sm"
                  />
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  {wardSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setWardSearchQuery("");
                        setCurrentPage(1);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                      title="Clear search"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Actions Group: Add Ward, Category, Support Staff */}
            <div className="flex items-end gap-3 -mt-8">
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
                    <span className="truncate font-medium text-slate-700">
                      {[
                        { id: "HEAD_NURSE", label: "HEAD_NURSE" },
                        { id: "STAFF_NURSE", label: "STAFF_NURSE" },
                        { id: "CONSULTATION_NURSE", label: "CONSULTATION_NURSE" },
                        { id: "OUTPATIENT_NURSE", label: "OUTPATIENT_NURSE" },
                        { id: "OT_NURSE", label: "OT_NURSE" },
                        { id: "ICU_NURSE", label: "ICU_NURSE" },
                        { id: "DRESSING_NURSE", label: "DRESSING_NURSE" }
                      ].find(c => c.id === mainCategory || (mainCategory === "Head Nurse" && c.id === "HEAD_NURSE") || (mainCategory === "Inpatient (IPD)" && c.id === "STAFF_NURSE") || ((mainCategory === "Outpatient (OPD)" || mainCategory === "Doctor Consultation") && c.id === "CONSULTATION_NURSE"))?.label || mainCategory}
                    </span>
                  </div>
                  
                  {openMainCategoryDropdown && (
                    <div className="absolute z-30 w-full mt-1 bg-[#E6EDF5] border border-gray-300 rounded-md shadow-lg overflow-hidden">
                      {[
                        { id: "HEAD_NURSE", label: "HEAD_NURSE" },
                        { id: "STAFF_NURSE", label: "STAFF_NURSE" },
                        { id: "CONSULTATION_NURSE", label: "CONSULTATION_NURSE" },
                        { id: "OUTPATIENT_NURSE", label: "OUTPATIENT_NURSE" },
                        { id: "OT_NURSE", label: "OT_NURSE" },
                        { id: "ICU_NURSE", label: "ICU_NURSE" },
                        { id: "DRESSING_NURSE", label: "DRESSING_NURSE" }
                      ].map((cat) => {
                        const isSelected = mainCategory === cat.id || (mainCategory === "Head Nurse" && cat.id === "HEAD_NURSE") || (mainCategory === "Inpatient (IPD)" && cat.id === "STAFF_NURSE") || ((mainCategory === "Outpatient (OPD)" || mainCategory === "Doctor Consultation") && cat.id === "CONSULTATION_NURSE");
                        return (
                          <div
                            key={cat.id}
                            onClick={() => {
                              handleCategoryChange(cat.id);
                              if (cat.id === "CONSULTATION_NURSE") {
                                setOpdType("Doctor Consultation");
                              }
                            }}
                            className={`flex items-center gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer ${isSelected ? 'bg-blue-50 text-blue-600 font-semibold' : ''}`}
                          >
                            {isSelected ? <Check size={14} /> : <span className="w-[14px]" />}
                            {cat.label}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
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
                                    ? "font-bold text-[#061E8A] scale-105 origin-left"
                                    : "text-[#2f343b] hover:text-[#061E8A]"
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
              <div className="mt-7 flex items-center gap-2">
                {filteredSections.length > 0 && (
                  <>
                    {selectedStaff === "Nurses" && (() => {
                      const isUnitUnsent = Boolean(unsentUnits[filteredSections[0].title]);
                      return (
                        <button
                          type="button"
                          onClick={() => handleNotifyUnitWeek(filteredSections[0].title)}
                          className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                            isUnitUnsent
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 ring-2 ring-blue-400/50 hover:brightness-110"
                              : "text-blue-500 hover:bg-blue-100/70"
                          }`}
                          title={isUnitUnsent ? "Schedule changed! Click to send notification to staff" : `Notify assigned ${selectedStaff.toLowerCase()} for the week`}
                        >
                          <Send size={18} strokeWidth={2} className={isUnitUnsent ? "animate-send-flight" : ""} />
                          {isUnitUnsent && (
                            <span className="absolute -top-1 -right-1 flex h-3 w-3 pointer-events-none">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500 border-2 border-white"></span>
                            </span>
                          )}
                        </button>
                      );
                    })()}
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
                  </>
                )}
              </div>
            </div>

            {/* 2. Schedule Grid Area */}
            {isScheduleLoading ? (
              <div className="py-20 text-center animate-pulse">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#061E8A] border-r-transparent mb-3"></div>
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
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-[#061E8A] border-r-transparent mb-3"></div>
                <p>Syncing saved schedule...</p>
              </div>
            ) : sections.length === 0 ? (
              <div className="mx-6 h-64 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-sm">
                <p className="text-slate-400 font-medium">No units found for current selection.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {(() => {
                  const isStaffNurse = selectedStaff === "Nurses" && (mainCategory === "STAFF_NURSE" || mainCategory === "Inpatient (IPD)");
                  const filteredList = (isStaffNurse && wardSearchQuery.trim())
                    ? sections.filter(sec => (sec.title || "").toLowerCase().includes(wardSearchQuery.trim().toLowerCase()))
                    : sections;

                  if (filteredList.length === 0 && wardSearchQuery.trim()) {
                    return (
                      <div className="mx-6 h-64 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-sm gap-2">
                        <p className="text-slate-500 font-medium">No wards found matching "{wardSearchQuery}"</p>
                        <button
                          type="button"
                          onClick={() => setWardSearchQuery("")}
                          className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
                        >
                          Clear Search
                        </button>
                      </div>
                    );
                  }

                  const totalItems = filteredList.length;
                  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
                  const paginatedSections = (!isHeadNurse && itemsPerPage !== -1 && itemsPerPage < totalItems)
                    ? filteredList.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                    : filteredList;

                  return (
                    <>
                      {paginatedSections.map((section) => {
                        const sectionIndex = sections.findIndex(s => s.title === section.title);
                        const isDeactivated = section.isDeactivated || section.status === "Inactive";
                        return (
                          <article key={section.title} className={`rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mx-0 ${isDeactivated ? 'bg-slate-50/50' : ''}`}>
                            <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/40">
                              <div className="flex items-center gap-3">
                                <h3 className={`text-[17px] font-semibold ${isDeactivated ? 'text-slate-500' : 'text-slate-800'}`}>
                                  {isHeadNurse && visibleDays.length > 0
                                    ? `Schedule for the month : ${visibleDays[0].fullDate.toLocaleString("en-US", { month: "long" })}`
                                    : (dynamicSectionEntityLabel === "Section" 
                                      ? section.title.replace(/\s*\(Section\s*\d+\)$/i, "") 
                                      : section.title.replace(/\s*\}\}$/, ""))}
                                </h3>
                                {isDeactivated && (
                                  <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                    Deactivated
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-2 items-center">
                                {!isDeactivated && selectedStaff === "Nurses" && (() => {
                                  const isUnitUnsent = Boolean(unsentUnits[section.title]);
                                  return (
                                    <>
                                      <style>{`
                                        @keyframes sendFlightWobble {
                                          0%, 100% {
                                            transform: translate(0, 0) rotate(0deg) scale(1);
                                          }
                                          20% {
                                            transform: translate(2px, -3px) rotate(14deg) scale(1.12);
                                          }
                                          40% {
                                            transform: translate(-2px, -1px) rotate(-10deg) scale(1.06);
                                          }
                                          60% {
                                            transform: translate(3px, -4px) rotate(12deg) scale(1.14);
                                          }
                                          80% {
                                            transform: translate(-1px, -2px) rotate(-6deg) scale(1.08);
                                          }
                                        }
                                        .animate-send-flight {
                                          animation: sendFlightWobble 1.6s ease-in-out infinite;
                                        }
                                      `}</style>
                                      <button
                                        type="button"
                                        onClick={() => handleNotifyUnitWeek(section.title)}
                                        className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                                          isUnitUnsent
                                            ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 ring-2 ring-blue-400/50 hover:brightness-110"
                                            : "text-blue-500 hover:bg-blue-100/70"
                                        }`}
                                        aria-label={`Send Notifications for ${section.title}`}
                                        title={isUnitUnsent ? "Schedule changed! Click to send notification to staff" : "Send weekly schedule notification"}
                                      >
                                        <Send size={18} className={isUnitUnsent ? "animate-send-flight" : ""} />
                                        {isUnitUnsent && (
                                          <span className="absolute -top-1 -right-1 flex h-3 w-3 pointer-events-none">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500 border-2 border-white"></span>
                                          </span>
                                        )}
                                      </button>
                                    </>
                                  );
                                })()}
                                {!isDeactivated && (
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
                                )}
                              </div>
                            </header>
                            <div className="overflow-x-auto">
                              <div className={`min-w-[920px] ${isDeactivated ? 'opacity-60 pointer-events-none select-none filter blur-[0.3px]' : ''}`}>
                                {renderScheduleContent(section, sectionIndex)}
                              </div>
                            </div>
                          </article>
                        );
                      })}

                      {/* Pagination Controls */}
                      {!isHeadNurse && totalItems > 0 && (
                        <Pagination
                          currentPage={currentPage}
                          totalPages={totalPages}
                          totalItems={totalItems}
                          itemsPerPage={itemsPerPage}
                          onPageChange={setCurrentPage}
                          onItemsPerPageChange={(newSize) => {
                            const size = newSize === "All" || Number(newSize) === -1 ? totalItems : Number(newSize);
                            setItemsPerPage(size);
                            setCurrentPage(1);
                          }}
                          pageSizeOptions={[5, 10, 20, 50]}
                          itemName={mainCategory === "STAFF_NURSE" ? "Wards" : mainCategory === "ICU_NURSE" ? "Units" : "Rooms"}
                          className="bg-white rounded-2xl border border-slate-200 shadow-sm"
                        />
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </div>




      {/* Modal Overlay */}
      {(addStaffModal || addShiftModal || confirmModal || editShiftModal || addWardModal || editRoomModal || assignMultipleModal) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40  transition-all p-4">
          
          {/* Add Staff Modal */}
          {addStaffModal && !confirmModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="mb-4 text-lg font-bold text-slate-800">Assign Staff Member</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Select Staff</label>
                  <select
                    value={newStaffId}
                    onChange={(e) => setNewStaffId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all"
                  >
                    <option value="">Select Member...</option>
                    {(() => {
                      const availableStaff = addStaffModal ? getFilteredStaffForSection(addStaffModal.sectionIndex) : (staffByType[selectedStaff] || []);
                      const { sectionIndex, dayIndex, shiftIndex: modalShiftIndex } = addStaffModal || {};
                      let shiftIndex = modalShiftIndex;
                      if (shiftIndex === undefined || shiftIndex === -1) {
                        shiftIndex = sections[sectionIndex]?.shifts?.findIndex(
                          (shift) => shift.label === selectedShift
                        );
                      }
                      const currentAssigned = (sectionIndex !== undefined && shiftIndex !== undefined && shiftIndex !== -1 && sections[sectionIndex]?.shifts?.[shiftIndex]?.staffByDay?.[dayIndex]) || [];
                      
                      return availableStaff
                        .filter((staff) => {
                          const sId = typeof staff === "object" ? staff.id : staff;
                          return !currentAssigned.some(assigned => isSameNurse(assigned, sId));
                        })
                        .map((staff) => {
                          const sId = typeof staff === "object" ? staff.id : staff;
                          const sName = typeof staff === "object" ? (staff.name || staff.fullName || sId) : sId;
                          return (
                            <option key={sId} value={sId}>
                              {sName && sName !== sId ? `${sName} (${sId})` : sId}
                            </option>
                          );
                        });
                    })()}
                  </select>
                </div>
                {!isNurseDoctorOPD && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Shift Type</label>
                    <select
                      value={selectedShift}
                      onChange={(e) => setSelectedShift(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all"
                    >
                      <option value="">Choose shift...</option>
                      {(sections[addStaffModal.sectionIndex]?.shifts || []).map((s) => (
                        <option key={s.label} value={s.label}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setAddStaffModal(null)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStaff}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md  cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
                >
                  Add Staff
                </button>
              </div>
            </div>
          )}

          {/* Add Shift Modal */}
          {addShiftModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="mb-4 text-lg font-bold text-slate-800">Add Shift Row</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">Shift Label</label>
                  <input
                    type="text"
                    value={newShiftLabel}
                    onChange={(e) => setNewShiftLabel(e.target.value)}
                    placeholder="e.g. Morning, Night"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">From</label>
                    <input
                      type="time"
                      min="06:00"
                      max="22:00"
                      value={newShiftFrom}
                      onChange={(e) => setNewShiftFrom(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    />
                  </div>
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">To</label>
                    <input
                      type="time"
                      min="06:00"
                      max="22:00"
                      value={newShiftTo}
                      onChange={(e) => setNewShiftTo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    />
                  </div>
                </div>
                {!isDirectShiftView && (
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">Room / Unit</label>
                    <input
                      type="text"
                      value={newShiftRoom}
                      onChange={(e) => setNewShiftRoom(e.target.value)}
                      placeholder="Room 101, Lab A"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    />
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setAddShiftModal(null)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddShiftRow}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md  cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
                >
                  Create Row
                </button>
              </div>
            </div>
          )}

          {/* Confirm Modal */}
          {confirmModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${confirmModal.type === 'warning' ? 'bg-amber-50 text-amber-500' : 'bg-red-50 text-red-600'}`}>
                {confirmModal.type === 'warning' ? <AlertTriangle size={24} /> : <Trash2 size={24} />}
              </div>
              <h3 className="mb-2 text-lg font-bold text-slate-800">{confirmModal.title || "Are you sure?"}</h3>
              <p className="text-sm font-medium text-slate-500 leading-relaxed">
                {confirmModal.message}
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  {confirmModal.cancelText || "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className={`flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-colors ${confirmModal.type === 'warning' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-red-500 hover:bg-red-600'}`}
                >
                  {confirmModal.confirmText || "Confirm"}
                </button>
              </div>
            </div>
          )}

          {/* Edit Shift Modal */}
          {editShiftModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="mb-4 text-lg font-bold text-slate-800">Edit Shift Settings</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">Name</label>
                  <input
                    type="text"
                    value={editShiftLabel}
                    onChange={(e) => setEditShiftLabel(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#E4A812] transition-all font-medium"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">From</label>
                    <input
                      type="time"
                      min="06:00"
                      max="22:00"
                      value={editShiftFrom}
                      onChange={(e) => setEditShiftFrom(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#E4A812] transition-all font-medium"
                    />
                  </div>
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">To</label>
                    <input
                      type="time"
                      min="06:00"
                      max="22:00"
                      value={editShiftTo}
                      onChange={(e) => setEditShiftTo(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#E4A812] transition-all font-medium"
                    />
                  </div>
                </div>
                {!isDirectShiftView && (
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">Room</label>
                    <input
                      type="text"
                      value={editShiftRoom}
                      onChange={(e) => setEditShiftRoom(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#E4A812] transition-all font-medium"
                    />
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setEditShiftModal(null)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedShift}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-90 cursor-pointer"
                  style={{ backgroundColor: "#E4A812" }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* Add Ward Modal */}
          {addWardModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="mb-4 text-lg font-bold text-slate-800">{`Add New ${dynamicSectionEntityLabel}`}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">{dynamicSectionNameLabel}</label>
                  <input
                    type="text"
                    value={newWardName}
                    onChange={(e) => setNewWardName(e.target.value)}
                    placeholder={`e.g. ICU, General ${dynamicSectionEntityLabel}`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                  />
                </div>
                {mainCategory !== "Inpatient (IPD)" && !isDoctor && selectedStaff !== "Nurses" && (
                   <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 ml-1">{`${dynamicSectionEntityLabel} Number`}</label>
                    <input
                      type="text"
                      value={newWardNumber}
                      onChange={(e) => setNewWardNumber(e.target.value)}
                      placeholder="e.g. 1, 2"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium"
                    />
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setAddWardModal(false)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddWard}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md  cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
                >
                  Add {dynamicSectionEntityLabel}
                </button>
              </div>
            </div>
          )}

           {/* Assign Multiple Support Staff Modal */}
           {assignMultipleModal && !confirmModal && (
            <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
              <h3 className="mb-4 text-lg font-bold text-slate-800">Assign Support Staff</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Staff Member</label>
                  <select
                    value={multipleStaffInput}
                    onChange={(e) => setMultipleStaffInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all"
                  >
                    <option value="">Select Member...</option>
                    {filteredStaffForAssign.map((staff) => {
                      const sId = typeof staff === "object" ? staff.id : staff;
                      const sName = typeof staff === "object" ? (staff.name || staff.fullName || sId) : sId;
                      return (
                        <option key={sId} value={sId}>
                          {sName && sName !== sId ? `${sName} (${sId})` : sId}
                        </option>
                      );
                    })}
                  </select>
                </div>
                
                {selectedStaff !== "Doctors" && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Assign To Shift</label>
                    <select
                      value={selectedShiftForAssign}
                      onChange={(e) => setSelectedShiftForAssign(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all"
                    >
                      <option value="">Select Shift...</option>
                      {(sections[assignMultipleModal.sectionIndex]?.shifts || []).map((s) => (
                        <option key={s.label} value={s.label}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setAssignMultipleModal(null)}
                  className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleAssignMultiple(multipleStaffInput)}
                  className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md  cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all"
                >
                  Confirm
                </button>
              </div>
            </div>
          )}

        </div>
      )}

      <AdminConfirmModal
        open={!!removeStaffTarget}
        title="Remove Staff Assignment"
        message={`Are you sure you want to remove ${removeStaffTarget?.staffDisplay} from this shift assignment?`}
        confirmText="Yes, Remove"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616]"
        iconType="danger"
        onConfirm={confirmRemoveStaffAction}
        onCancel={() => setRemoveStaffTarget(null)}
      />

      <AdminConfirmModal
        open={!!conflictModalData}
        title="Schedule Conflict Warning"
        message={
          conflictModalData ? (
            <div className="text-left text-slate-600 text-xs space-y-2">
              <p>
                Staff <strong>{conflictModalData.nurseDisplay}</strong> is currently assigned to <strong>{conflictModalData.conflictingSectionTitle}</strong> for the <strong>{conflictModalData.formattedShift}</strong> on this date.
              </p>
            </div>
          ) : ""
        }
        confirmText="OK"
        hideCancel={true}
        confirmColor="bg-[#061E8A] hover:bg-[#04155f]"
        iconType="warning"
        onConfirm={() => {
          if (conflictModalData?.resolve) conflictModalData.resolve(true);
          setConflictModalData(null);
        }}
        onCancel={() => {
          if (conflictModalData?.resolve) conflictModalData.resolve(true);
          setConflictModalData(null);
        }}
      />
    </div>
  );
}
