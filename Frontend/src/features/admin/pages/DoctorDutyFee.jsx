import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ChevronLeft, Plus, X, Pencil, Trash, Check, Send, Clock, Search } from "lucide-react";
import { Link } from "react-router-dom";
import customSwal from "../../../utils/customSwal.js";
import AdminConfirmModal from "../components/AdminConfirmModal";
import Breadcrumbs from "../components/Breadcrumbs";
import { Pagination } from "../../../utils/pagination.jsx";
import { createReceptionistNotification } from "../../receiptionist/services/receptionistNotificationService.js";
import { sendDoctorConsultationNotification, sendDoctorUnitNotification } from "../../../services/adminService.js";

const API_HOST = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const DOCTOR_DUTY_FEE_API_BASE_URL = `${API_HOST}/api/admin/doctor-duty-fee`;

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch (e) {
    return {};
  }
};

const EMPTY_DOCTOR = {
  id: null,
  name: "",
  specialization: "",
};

const EMPTY_FEES = {
  consultation: "Rs 0.00",
  followUp: "Rs 0.00",
  emergency: "Rs 0.00",
};

const parse12HourTo24Hour = (time12h) => {
  if (!time12h) return "";
  const m = String(time12h).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return String(time12h);
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ampm = m[3] ? m[3].toUpperCase() : "";
  if (ampm === "PM" && h < 12) h += 12;
  if (ampm === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
};

export default function DoctorDutyFee() {
  const [doctorGroups, setDoctorGroups] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(EMPTY_DOCTOR);
  const [isDoctorDropdownOpen, setIsDoctorDropdownOpen] = useState(false);
  const [schedule, setSchedule] = useState([]);
  const [savedFees, setSavedFees] = useState(EMPTY_FEES);
  const [draftFees, setDraftFees] = useState(EMPTY_FEES);
  const [overrides, setOverrides] = useState({});
  const [isDoctorGroupsLoading, setIsDoctorGroupsLoading] = useState(true);
  const [isConfigLoading, setIsConfigLoading] = useState(true);
  const [addSlotModal, setAddSlotModal] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [unsentConsultation, setUnsentConsultation] = useState({});
  const [newSlotFrom, setNewSlotFrom] = useState("");
  const [newSlotTo, setNewSlotTo] = useState("");
  const [newSlotMaxSlots, setNewSlotMaxSlots] = useState("");
  const doctorDropdownRef = useRef(null);
  const skipNextScheduleSyncRef = useRef(true);

  // Room Management State
  const [currentRoom, setCurrentRoom] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [isManageRoomsModalOpen, setIsManageRoomsModalOpen] = useState(false);
  const [newRoomNumber, setNewRoomNumber] = useState("");
  const [isRoomsLoading, setIsRoomsLoading] = useState(false);
  const [deleteRoomTarget, setDeleteRoomTarget] = useState(null);
  const [unassignRoomTarget, setUnassignRoomTarget] = useState(null);
  const [deleteSlotTarget, setDeleteSlotTarget] = useState(null);

  // Calculate the Start of the Current Week (Monday)
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const today = new Date();
    const day = today.getDay();
    // Adjust to get the Monday of the current week
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  });

  const getWeekRangeStr = (monday) => {
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return `${monday.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })} - ${sunday.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`;
  };

  const goToPreviousWeek = () => {
    setCurrentWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() - 7);
      return next;
    });
  };

  const goToNextWeek = () => {
    setCurrentWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + 7);
      return next;
    });
  };

  const goToCurrentWeek = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    setCurrentWeekStart(monday);
  };

  const getDateStringForDayIndex = useCallback((index) => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + index);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [currentWeekStart]);

  // View toggle: 'consultation' | 'ward' (persisted in localStorage across refreshes)
  const [activeView, setActiveView] = useState(() => {
    try {
      return localStorage.getItem("admin-doctordutyfee-activeview") || "consultation";
    } catch {
      return "consultation";
    }
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  const [wardSearchQuery, setWardSearchQuery] = useState("");

  useEffect(() => {
    setWardSearchQuery("");
  }, [activeView, currentWeekStart]);

  useEffect(() => {
    try {
      localStorage.setItem("admin-doctordutyfee-activeview", activeView);
    } catch {}
  }, [activeView]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [openCategoryDropdown, setOpenCategoryDropdown] = useState(false);
  const categoryDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target)
      ) {
        setOpenCategoryDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Ward View & ICU View & OPD View & OT View State
  const [wards, setWards] = useState([]);
  const [icuUnits, setIcuUnits] = useState([]);
  const [opdRooms, setOpdRooms] = useState([]);
  const [otRooms, setOtRooms] = useState([]);
  const [isWardsLoading, setIsWardsLoading] = useState(false);
  const [generalDoctors, setGeneralDoctors] = useState([]);
  const [surgeonDoctors, setSurgeonDoctors] = useState([]);
  const [wardEditingIndex, setWardEditingIndex] = useState(null);
  const [icuEditingIndex, setIcuEditingIndex] = useState(null);
  const [opdEditingIndex, setOpdEditingIndex] = useState(null);
  const [otEditingIndex, setOtEditingIndex] = useState(null);
  // wardAssignments: { [wardId]: { dayShift: { [dayIndex]: [doctorName, ...] }, nightShift: { [dayIndex]: [doctorName, ...] } } }
  const [wardAssignments, setWardAssignments] = useState({});
  const [wardAddModal, setWardAddModal] = useState(null); // { wardId, shift, dayIndex }
  const [wardDoctorSearch, setWardDoctorSearch] = useState("");


  const fetchRooms = async () => {
    setIsRoomsLoading(true);
    try {
      let existingRooms = [];
      try {
        const res = await fetch(`${API_HOST}/api/admin/consultation-rooms`, { headers: getAuthHeader() });
        if (res.ok) {
          existingRooms = await res.json();
        }
      } catch (e) {}

      // Fetch departments to check inactive departments
      let inactiveDeptIds = new Set();
      let inactiveDeptNames = new Set();
      try {
        const deptsRes = await fetch(`${API_HOST}/api/admin/departments`, { headers: getAuthHeader() });
        if (deptsRes.ok) {
          const allDepts = await deptsRes.json();
          if (Array.isArray(allDepts)) {
            inactiveDeptIds = new Set(allDepts.filter(d => d.status === "Inactive").map(d => d.id));
            inactiveDeptNames = new Set(allDepts.filter(d => d.status === "Inactive").map(d => (d.name || "").toLowerCase()));
          }
        }
      } catch (dErr) {
        console.warn("Failed to fetch departments for inactive check", dErr);
      }

      const roomList = [];

      // Fetch Consultation Rooms created as beds/rooms in Ward Management
      try {
        const bedsRes = await fetch(`${API_HOST}/api/admin/beds`, { headers: getAuthHeader() });
        if (bedsRes.ok) {
          const allBeds = await bedsRes.json();
          if (Array.isArray(allBeds)) {
            allBeds.forEach(bed => {
              const cat = (bed.roomCategory || "").toUpperCase();
              if (cat === "CONSULTATION_ROOM" || cat === "CONSULTATION") {
                let rNum = String(bed.bedNumber || "");
                if (!rNum.toLowerCase().startsWith("room")) {
                  rNum = `Room ${rNum}`;
                }
                const match = existingRooms.find(r => r.roomNumber?.toLowerCase() === rNum.toLowerCase());
                const isParentDeptInactive = (bed.departmentId && inactiveDeptIds.has(bed.departmentId)) ||
                                             (bed.wardUnit && inactiveDeptNames.has(bed.wardUnit.toLowerCase())) ||
                                             (match?.departmentId && inactiveDeptIds.has(match.departmentId));
                const isDeactivated = isParentDeptInactive || match?.status === "Inactive" || bed.status === "Inactive";
                const roomStatus = isDeactivated ? "Inactive" : (match?.status || bed.status || "Active");

                roomList.push({
                  id: bed.id,
                  roomNumber: rNum,
                  // Carry the occupancy details from the consultation-room record. Without
                  // these the card rendered "Occupied by undefined" (or plain "Available")
                  // for every room that also exists as a Ward Management bed, which is why
                  // the hosted site never showed which rooms were already taken.
                  doctorId: match?.doctorId ?? null,
                  doctorName: match?.doctorName ?? "Unassigned",
                  assignedDoctor: match?.assignedDoctor ?? match?.doctorName ?? null,
                  departmentId: match?.departmentId ?? bed.departmentId ?? null,
                  status: roomStatus,
                  isDeactivated,
                  isWardRoom: true,
                  persistedInConsultationDb: !!match
                });
              }
            });
          }
        }
      } catch (e) {}

      // Add database-only consultation rooms
      existingRooms.forEach(room => {
        if (!roomList.some(r => r.roomNumber?.toLowerCase() === room.roomNumber?.toLowerCase())) {
          const isParentDeptInactive = room.departmentId && inactiveDeptIds.has(room.departmentId);
          const isDeactivated = isParentDeptInactive || room.status === "Inactive";
          const roomStatus = isDeactivated ? "Inactive" : (room.status || "Active");

          roomList.push({
            ...room,
            status: roomStatus,
            isDeactivated
          });
        }
      });

      // Sort rooms naturally by room number
      roomList.sort((a, b) => (a.roomNumber || "").localeCompare(b.roomNumber || "", undefined, { numeric: true }));
      setRooms(roomList);
    } catch (err) {
      console.error("Error loading rooms:", err);
    } finally {
      setIsRoomsLoading(false);
    }
  };

  const handleCreateRoom = async () => {
    if (!newRoomNumber.trim()) return;
    try {
      const res = await fetch(`${API_HOST}/api/admin/consultation-rooms`, {
        method: "POST",
        headers: { ...getAuthHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({ roomNumber: newRoomNumber.trim() })
      });
      if (res.ok) {
        setNewRoomNumber("");
        fetchRooms();
        customSwal.success("Room created successfully");
      } else {
        const err = await res.json();
        customSwal.error(err.message || "Failed to create room");
      }
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to create room");
    }
  };

  const handleDeleteRoom = (roomId) => {
    setDeleteRoomTarget(roomId);
  };

  const executeDeleteRoom = async () => {
    if (!deleteRoomTarget) return;
    const roomId = deleteRoomTarget;
    setDeleteRoomTarget(null);

    try {
      const res = await fetch(`${API_HOST}/api/admin/consultation-rooms/${roomId}`, {
        method: "DELETE",
        headers: getAuthHeader()
      });
      if (res.ok) {
        fetchRooms();
        customSwal.success("Room deleted successfully");
      } else {
        const err = await res.json();
        customSwal.error(err.message || "Failed to delete room");
      }
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to delete room");
    }
  };

  const handleUnassignRoom = () => {
    setUnassignRoomTarget(true);
  };

  const executeUnassignRoom = () => {
    setUnassignRoomTarget(null);
    handleShiftRoom(null);
  };

  const handleShiftRoom = async (roomNumber) => {
    setCurrentRoom(roomNumber);
    setIsManageRoomsModalOpen(false);
    customSwal.success(roomNumber ? "Room assigned successfully" : "Room unassigned successfully");
  };

  useEffect(() => {
    if (!selectedDoctor.name || !selectedDoctor.specialization) return;

    let isActive = true;
    // Fetch any temporary schedule changes (overrides) for the selected week.
    // Overrides are used to mark a doctor as 'Off' on specific dates.
    const loadOverrides = async () => {
      const sDate = getDateStringForDayIndex(0);
      const eDate = getDateStringForDayIndex(6);
      
      const encodedDoctor = encodeURIComponent(selectedDoctor.name);
      const encodedSpecialization = encodeURIComponent(selectedDoctor.specialization);
      
      try {
        const res = await fetch(
          `${DOCTOR_DUTY_FEE_API_BASE_URL}/overrides?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}&startDate=${sDate}&endDate=${eDate}`,
          { headers: getAuthHeader() }
        );
        if (!isActive || !res.ok) return;
        
        const data = await res.json();
        const nextOverrides = {};
        if (Array.isArray(data)) {
          data.forEach(o => {
             const key = `${o.date}_${o.startTime}_${o.endTime}`;
             nextOverrides[key] = o.isOff;
          });
        }
        setOverrides(nextOverrides);
      } catch (err) {
        console.error("Failed to load overrides", err);
      }
    };
    
    loadOverrides();
    
    return () => { isActive = false; };
  }, [selectedDoctor.name, selectedDoctor.specialization, currentWeekStart, getDateStringForDayIndex]);

  const formatDoctorLabel = (doctorName, specialization) =>
    doctorName && specialization
      ? `${doctorName} - ${specialization}`
      : "Select doctor";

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

  const normalizeCurrencyValue = (value, fallbackValue) => {
    const cleaned = value.replace(/rs/gi, "").replace(/,/g, "").trim();

    if (!cleaned) return fallbackValue;

    const amount = Number(cleaned);
    if (Number.isNaN(amount)) return fallbackValue;

    return `Rs ${amount.toFixed(2)}`;
  };

  const toFeeLabel = (fee) => {
    const amount = Number(fee);
    if (Number.isNaN(amount)) {
      return "Rs 0.00";
    }
    return `Rs ${amount.toFixed(2)}`;
  };

  const toFeeNumber = (labelValue, fallbackNumber = 0) => {
    const cleaned = String(labelValue || "")
      .replace(/rs/gi, "")
      .replace(/,/g, "")
      .trim();

    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? fallbackNumber : parsed;
  };

  // Function to save the doctor's configuration (fees and schedule) to the backend.
  const upsertDoctorConfig = useCallback(async (fees, nextSchedule) => {
    if (!selectedDoctor.name || !selectedDoctor.specialization) {
      return false;
    }

    const encodedDoctor = encodeURIComponent(selectedDoctor.name);
    const encodedSpecialization = encodeURIComponent(selectedDoctor.specialization);

    const res = await fetch(
      `${DOCTOR_DUTY_FEE_API_BASE_URL}/config?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}`,
      {
        method: "PUT",
        headers: {
          ...getAuthHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          consultationFee: toFeeNumber(fees.consultation, 2000),
          followUpFee: toFeeNumber(fees.followUp, 1500),
          emergencyFee: toFeeNumber(fees.emergency, 5000),
          roomNumber: currentRoom,
          schedule: nextSchedule,
        }),
      }
    );

    return res.ok;
  }, [selectedDoctor.name, selectedDoctor.specialization, currentRoom]);

  useEffect(() => {
    let isActive = true;

    const loadDoctorGroups = async () => {
      setIsDoctorGroupsLoading(true);

      try {
        const res = await fetch(`${DOCTOR_DUTY_FEE_API_BASE_URL}/doctors`, {
          headers: getAuthHeader(),
        });
        if (!isActive || !res.ok) {
          return;
        }

        const data = await res.json();
        const groups = Array.isArray(data.doctorGroups) ? data.doctorGroups : [];

        // Exclude General Medicine and General Surgeon from Consultation category
        const filteredGroups = groups.filter((group) => {
          const title = (group.title || "").toLowerCase().trim();
          return !title.includes("general medicine") && !title.includes("general surgeon");
        });

        const targetGroups = filteredGroups;

        if (!isActive || targetGroups.length === 0) {
          setDoctorGroups([]);
          setSelectedDoctor(EMPTY_DOCTOR);
          return;
        }

        setDoctorGroups(targetGroups);

        const firstGroup = targetGroups.find(g => Array.isArray(g.doctors) && g.doctors.length > 0) || targetGroups[0];
        const firstDoctor = firstGroup?.doctors?.[0];

        setSelectedDoctor((prev) => {
          const hasSelectedDoctor = targetGroups.some(
            (group) =>
              group.title === prev.specialization &&
              Array.isArray(group.doctors) &&
              group.doctors.some((d) => d.name === prev.name)
          );

          if (hasSelectedDoctor) {
            return prev;
          }

          if (!firstDoctor) return EMPTY_DOCTOR;

          return {
            id: firstDoctor.id || null,
            name: firstDoctor.name || "",
            specialization: firstGroup.title || "",
          };
        });
      } catch (err) {
        console.error("Error loading doctor groups", err);
        if (isActive) {
          setDoctorGroups([]);
          setSelectedDoctor(EMPTY_DOCTOR);
        }
      } finally {
        if (isActive) {
          setIsDoctorGroupsLoading(false);
        }
      }
    };

    void loadDoctorGroups();

    return () => {
      isActive = false;
    };
  }, []);

  // Fetch wards/ICU units and general doctors when switching to Ward/ICU view or on window focus
  useEffect(() => {
    if (activeView !== "ward" && activeView !== "icu" && activeView !== "opd" && activeView !== "ot") return;
    let active = true;

    const fetchWardData = async () => {
      setIsWardsLoading(true);
      try {
        // Fetch departments first to know which departments are Inactive
        let inactiveDeptIds = new Set();
        let inactiveDeptNames = new Set();
        try {
          const deptsRes = await fetch(`${API_HOST}/api/admin/departments`, { headers: getAuthHeader() });
          if (deptsRes.ok) {
            const allDepts = await deptsRes.json();
            if (Array.isArray(allDepts)) {
              inactiveDeptIds = new Set(allDepts.filter(d => d.status === "Inactive").map(d => d.id));
              inactiveDeptNames = new Set(allDepts.filter(d => d.status === "Inactive").map(d => (d.name || "").toLowerCase()));
            }
          }
        } catch (dErr) {
          console.warn("Failed to fetch departments for inactive check", dErr);
        }

        // Fetch wards from Ward Management API
        const wardsRes = await fetch(`${API_HOST}/api/admin/wards`, { headers: getAuthHeader() });
        if (active && wardsRes.ok) {
          const data = await wardsRes.json();
          const allWards = Array.isArray(data) ? data : [];
          const inactiveWardIds = new Set(allWards.filter(w => w.status === "Inactive").map(w => w.id));
          const inactiveWardNames = new Set(allWards.filter(w => w.status === "Inactive").map(w => (w.name || "").toLowerCase()));

          // Strictly filter ONLY wards created under "Inpatient Wards" in Ward Management
          const inpatientWards = allWards.filter(w => !w.clinicalAreaType || w.clinicalAreaType === "INPATIENT_WARD");
          setWards(inpatientWards);

          // Strictly filter ONLY ICU units created under "ICU Units" in Ward Management
          const icuWards = allWards.filter(w => w.clinicalAreaType === "ICU_UNIT");
          setIcuUnits(icuWards);

          // OPD Rooms from Wards table
          const opdFromWards = allWards.filter(w => w.clinicalAreaType === "OPD_ROOM" || w.clinicalAreaType === "OPD");
          const opdList = opdFromWards.map(w => ({
            id: w.id || `ward_${w.name}`,
            name: w.name,
            status: w.status,
            isDeactivated: w.status === "Inactive"
          }));

          // OT Rooms from Wards table
          const otFromWards = allWards.filter(w => w.clinicalAreaType === "OPERATION_THEATRE_ROOM" || w.clinicalAreaType === "OT_ROOM" || w.clinicalAreaType === "OT");
          const otList = otFromWards.map(w => ({
            id: w.id || `ward_${w.name}`,
            name: w.name,
            status: w.status,
            isDeactivated: w.status === "Inactive"
          }));

          // Service Rooms created as beds
          try {
            const bedsRes = await fetch(`${API_HOST}/api/admin/beds`, { headers: getAuthHeader() });
            if (active && bedsRes.ok) {
              const allBeds = await bedsRes.json();
              if (Array.isArray(allBeds)) {
                allBeds.forEach(bed => {
                  const cat = (bed.roomCategory || "").toUpperCase();
                  const roomName = `Room ${bed.bedNumber}`;
                  const isParentDeptInactive = (bed.departmentId && inactiveDeptIds.has(bed.departmentId)) ||
                                               (bed.wardUnit && inactiveDeptNames.has(bed.wardUnit.toLowerCase()));
                  const isParentWardInactive = (bed.wardId && inactiveWardIds.has(bed.wardId)) ||
                                               (bed.wardName && inactiveWardNames.has(bed.wardName.toLowerCase()));
                  const isDeactivated = isParentDeptInactive || isParentWardInactive || bed.status === "Inactive";
                  const roomStatus = isDeactivated ? "Inactive" : (bed.status || "Available");

                  if (cat === "OPD_ROOM" || cat === "OPD") {
                    if (!opdList.some(r => r.name === roomName)) {
                      opdList.push({ id: `bed_${bed.id || bed.bedNumber}`, name: roomName, status: roomStatus, isDeactivated });
                    }
                  } else if (cat === "OPERATION_THEATRE_ROOM" || cat === "OT_ROOM" || cat === "OT") {
                    if (!otList.some(r => r.name === roomName)) {
                      otList.push({ id: `bed_${bed.id || bed.bedNumber}`, name: roomName, status: roomStatus, isDeactivated });
                    }
                  }
                });
              }
            }
          } catch (bErr) {
            console.warn("Failed to fetch beds for service rooms", bErr);
          }

          if (active) {
            setOpdRooms(opdList);
            setOtRooms(otList);
          }
        }
        
        // Fetch registered doctors
        let docs = [];
        try {
          const apiDocsRes = await fetch(`${API_HOST}/api/doctors`, { headers: getAuthHeader() });
          if (active && apiDocsRes.ok) {
            const apiDocsData = await apiDocsRes.json();
            if (Array.isArray(apiDocsData)) {
              docs = apiDocsData;
            }
          }
        } catch (e) {}

        if (docs.length === 0) {
          const docRes = await fetch(`${DOCTOR_DUTY_FEE_API_BASE_URL}/doctors`, { headers: getAuthHeader() });
          if (active && docRes.ok) {
            const docData = await docRes.json();
            const groups = Array.isArray(docData.doctorGroups) ? docData.doctorGroups : [];
            docs = groups.flatMap(g =>
              (g.doctors || []).map(d => ({
                id: d.id,
                name: typeof d === "string" ? d : d.name,
                specialization: g.title
              }))
            );
          }
        }

        // Filter ONLY General Medicine / General Practice doctors
        const generalDocs = docs.filter(d => {
          const spec = (d.specialization || "").toLowerCase();
          return (spec.includes("general") && !spec.includes("surgeon")) || spec.includes("medicine") || spec.includes("gp");
        });

        // Filter ONLY General Surgeon / Surgery doctors
        const surgeonDocs = docs.filter(d => {
          const spec = (d.specialization || "").toLowerCase();
          return spec.includes("surgeon") || spec.includes("surgery");
        });

        if (active) {
          setGeneralDoctors(generalDocs.length > 0 ? generalDocs : docs);
          setSurgeonDoctors(surgeonDocs.length > 0 ? surgeonDocs : docs);
        }
      } catch (e) {
        console.error("Ward data fetch error", e);
      } finally {
        if (active) setIsWardsLoading(false);
      }
    };

    fetchWardData();

    // Auto re-fetch when returning to the page
    const handleFocus = () => {
      fetchWardData();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [activeView]);

  // Sync UI state whenever the selected doctor changes.
  // This loads the correct fees and schedule for the current selection.
  useEffect(() => {
    if (!selectedDoctor.name || !selectedDoctor.specialization) {
      if (!isDoctorGroupsLoading) {
        setIsConfigLoading(false);
      }
      return;
    }

    let isActive = true;

    const syncDoctorConfig = async () => {
      setIsConfigLoading(true);
      const encodedDoctor = encodeURIComponent(selectedDoctor.name);
      const encodedSpecialization = encodeURIComponent(selectedDoctor.specialization);

      try {
        const res = await fetch(
          `${DOCTOR_DUTY_FEE_API_BASE_URL}/config?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}`,
          { headers: getAuthHeader() }
        );

        if (!isActive || !res.ok) {
          return;
        }

        const data = await res.json();

        const nextFees = {
          consultation: toFeeLabel(data.consultationFee),
          followUp: toFeeLabel(data.followUpFee),
          emergency: toFeeLabel(data.emergencyFee),
        };

        const rawSchedule = Array.isArray(data.schedule) ? data.schedule : [];
        const nextSchedule = rawSchedule.map(item => {
          if (item.slots && Array.isArray(item.slots)) {
            return item;
          }
          let fromStr = "10:00 AM";
          let toStr = "03:00 PM";
          if (item.timeRange && item.timeRange.includes(" TO ")) {
            const parts = item.timeRange.split(" TO ");
            fromStr = parts[0].trim();
            toStr = parts[1].trim();
          }
          const isOffDay = Boolean(item.isOff) || !item.timeRange || !item.timeRange.includes(" TO ");
          return {
            day: item.day,
            offDuty: isOffDay,
            slots: isOffDay ? [] : [{ from: fromStr, to: toStr, maxSlots: item.slotsCount || 20, active: true }]
          };
        });

        skipNextScheduleSyncRef.current = true;
        setSavedFees(nextFees);
        setDraftFees(nextFees);
        setSchedule(nextSchedule);
        setCurrentRoom(data.roomNumber || null);
      } catch {
        if (isActive) {
          setSavedFees(EMPTY_FEES);
          setDraftFees(EMPTY_FEES);
          setSchedule([]);
          setCurrentRoom(null);
        }
      } finally {
        if (isActive) {
          setIsConfigLoading(false);
        }
      }
    };

    void syncDoctorConfig();

    return () => {
      isActive = false;
    };
  }, [selectedDoctor.name, selectedDoctor.specialization, isDoctorGroupsLoading]);

  // Auto-Save: Automatically save schedule changes after a 600ms delay 
  // to reduce unnecessary network requests.
  useEffect(() => {
    if (isConfigLoading) {
      return;
    }

    if (skipNextScheduleSyncRef.current) {
      skipNextScheduleSyncRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      try {
        await upsertDoctorConfig(savedFees, schedule);
      } catch {
        // Keep UI responsive even if autosave fails.
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [schedule, currentRoom, isConfigLoading, savedFees, upsertDoctorConfig]);

  const handleRemoveSlot = async (dayIndex, slotIndex) => {
    const nextSchedule = (schedule || []).map((item, index) => {
      if (index !== dayIndex) return item;

      const updatedSlots = (item.slots || []).filter((_, i) => i !== slotIndex);
      return {
        ...item,
        slots: updatedSlots,
        offDuty: updatedSlots.length === 0,
        active: updatedSlots.length > 0 ? item.active : false,
      };
    });

    setSchedule(nextSchedule);
    setUnsentConsultation(prev => ({ ...prev, [selectedDoctor?.name]: true }));

    const normalizedFees = {
      consultation: normalizeCurrencyValue(
        draftFees.consultation,
        savedFees.consultation
      ),
      followUp: normalizeCurrencyValue(draftFees.followUp, savedFees.followUp),
      emergency: normalizeCurrencyValue(draftFees.emergency, savedFees.emergency),
    };

    await upsertDoctorConfig(normalizedFees, nextSchedule);
    customSwal.success("Time slot removed successfully");

    // Send notification to Receptionist
    try {
      const dayName = schedule[dayIndex]?.day || "Day";
      const docName = selectedDoctor?.name || "Doctor";
      createReceptionistNotification({
        title: `Doctor Slot Removed: Dr. ${docName}`,
        message: `Dr. ${docName} (${selectedDoctor?.specialization || "General"}) - ${dayName} consultation duty slot was removed.`,
        type: "DOCTOR_SCHEDULE",
        link: "/receptionist/doctor-schedule"
      });
      window.dispatchEvent(new Event("receptionist_notifications_updated"));
    } catch (err) {
      console.warn("Failed to notify receptionist on slot removal", err);
    }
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
    customSwal.error("You cannot schedule or modify duty fee assignments for past dates or past times.");
  };

  // Handle Marking a Slot as 'Off Duty' for a specific date (Slot Override).
  const handleToggleSlotStatus = async (dayIndex, slotIndex) => {
    const item = schedule[dayIndex];
    if (!item) return;
    const slot = item.slots[slotIndex];
    if (!slot) return;
    
    const dateStr = getDateStringForDayIndex(dayIndex);

    const key = `${dateStr}_${slot.from}_${slot.to}`;
    
    const currentlyOff = overrides[key] !== undefined ? overrides[key] : (slot.active === false);
    const setOff = !currentlyOff;

    // Optimistic UI update: Change UI immediately before waiting for the server.
    setOverrides(prev => ({ ...prev, [key]: setOff }));
    setUnsentConsultation(prev => ({ ...prev, [selectedDoctor?.name]: true }));

    try {
      const params = new URLSearchParams({
        doctorName: selectedDoctor.name,
        specialization: selectedDoctor.specialization,
        date: dateStr,
        startTime: slot.from,
        endTime: slot.to,
        isOff: setOff
      });
      
      const res = await fetch(`${DOCTOR_DUTY_FEE_API_BASE_URL}/override`, {
        method: "POST",
        headers: {
          ...getAuthHeader(),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params
      });
      
      if (!res.ok) {
        console.error("Failed to save override");
        // Revert UI on failure
        setOverrides(prev => ({ ...prev, [key]: currentlyOff }));
      }
    } catch (e) {
      console.error("Network error overriding slot", e);
      // Revert UI on failure
      setOverrides(prev => ({ ...prev, [key]: currentlyOff }));
    }
  };

  const handleOpenAddSlotModal = (dayIndex) => {
    const dateStr = getDateStringForDayIndex(dayIndex);
    setAddSlotModal({ dayIndex });
    setNewSlotFrom("");
    setNewSlotTo("");
    setNewSlotMaxSlots(10);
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
    return `${String(h).padStart(2, '0')}:${min}`;
  };

  const handleOpenEditSlotModal = (dayIndex, slotIndex, slot) => {
    setAddSlotModal({ dayIndex, slotIndex });
    setNewSlotFrom(parse12HourTo24Hour(slot.from));
    setNewSlotTo(parse12HourTo24Hour(slot.to));
    setNewSlotMaxSlots(slot.maxSlots || 10);
  };

  const confirmRemoveSlot = (dayIndex, slotIndex) => {
    setDeleteSlotTarget({ dayIndex, slotIndex });
  };

  const executeRemoveSlot = () => {
    if (!deleteSlotTarget) return;
    const { dayIndex, slotIndex } = deleteSlotTarget;
    setDeleteSlotTarget(null);
    handleRemoveSlot(dayIndex, slotIndex);
  };

  const handleFeeInputChange = (field, value) => {
    setDraftFees((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleFeeInputBlur = (field) => {
    setDraftFees((prev) => ({
      ...prev,
      [field]: normalizeCurrencyValue(prev[field], savedFees[field]),
    }));
  };

  const handleSaveFees = async () => {
    const normalizedFees = {
      consultation: normalizeCurrencyValue(
        draftFees.consultation,
        savedFees.consultation
      ),
      followUp: normalizeCurrencyValue(draftFees.followUp, savedFees.followUp),
      emergency: normalizeCurrencyValue(draftFees.emergency, savedFees.emergency),
    };

    const isSaved = await upsertDoctorConfig(normalizedFees, schedule);
    if (!isSaved) {
      return;
    }

    setSavedFees(normalizedFees);
    setDraftFees(normalizedFees);
  };

  const handleCancelFeeChanges = () => {
    setDraftFees(savedFees);
  };

  const handleSaveAddedSlot = async () => {
    if (!addSlotModal || !newSlotFrom || !newSlotTo || newSlotFrom >= newSlotTo)
      return;

    const { dayIndex, slotIndex } = addSlotModal;
    const fromStr = formatTimeTo12Hour(newSlotFrom);
    const toStr = formatTimeTo12Hour(newSlotTo);
    const mSlots = parseInt(newSlotMaxSlots, 10) || 10;

    const currentDaySlots = schedule[dayIndex]?.slots || [];
    const isDuplicate = currentDaySlots.some((s, idx) => idx !== slotIndex && s.from === fromStr && s.to === toStr);
    if (isDuplicate) {
      customSwal.error("This time range slot already exists for this day!");
      return;
    }

    const newSlot = {
      from: fromStr,
      to: toStr,
      maxSlots: mSlots,
      active: true,
    };

    const nextSchedule = (schedule || []).map((item, index) => {
      if (index !== dayIndex) return item;

      const updatedSlots = [...(item.slots || [])];
      if (slotIndex !== undefined) {
        updatedSlots[slotIndex] = newSlot;
      } else {
        updatedSlots.push(newSlot);
      }

      return {
        ...item,
        timeRange: `${fromStr} TO ${toStr}`,
        slots: updatedSlots,
        slotsCount: mSlots,
        offDuty: false,
        active: true,
      };
    });

    setSchedule(nextSchedule);
    setUnsentConsultation(prev => ({ ...prev, [selectedDoctor?.name]: true }));
    try {
      await upsertDoctorConfig(savedFees, nextSchedule);

      // Send notification to Receptionist with detailed change tracking
      const dayName = schedule[dayIndex]?.day || "Day";
      const docName = selectedDoctor?.name || "Doctor";
      const spec = selectedDoctor?.specialization || "General";
      const oldSlot = slotIndex !== undefined ? currentDaySlots[slotIndex] : null;
      const oldTimeStr = oldSlot ? `${oldSlot.from} - ${oldSlot.to}` : "";
      const newTimeStr = `${fromStr} - ${toStr}`;
      const oldSlotsNum = oldSlot ? Number(oldSlot.maxSlots || 10) : null;
      const newSlotsNum = mSlots;

      const isTimeChanged = oldSlot && (oldSlot.from !== fromStr || oldSlot.to !== toStr);
      const isSlotsChanged = oldSlot && (oldSlotsNum !== newSlotsNum);

      let notifTitle = "";
      let notifMsg = "";

      if (isTimeChanged && isSlotsChanged) {
        notifTitle = `Doctor Schedule Time & Slots Updated: Dr. ${docName}`;
        notifMsg = `Dr. ${docName} (${spec}) - ${dayName} shift time changed from ${oldTimeStr} to ${newTimeStr}, and slots changed from ${oldSlotsNum} to ${newSlotsNum}.`;
      } else if (isTimeChanged) {
        notifTitle = `Doctor Schedule Time Updated: Dr. ${docName}`;
        notifMsg = `Dr. ${docName} (${spec}) - ${dayName} shift time changed from ${oldTimeStr} to ${newTimeStr} (${newSlotsNum} slots).`;
      } else if (isSlotsChanged) {
        notifTitle = `Doctor Schedule Slots Updated: Dr. ${docName}`;
        notifMsg = `Dr. ${docName} (${spec}) - ${dayName} shift slots changed from ${oldSlotsNum} to ${newSlotsNum} (${newTimeStr}).`;
      } else if (!oldSlot) {
        notifTitle = `Doctor Schedule Added: Dr. ${docName}`;
        notifMsg = `Dr. ${docName} (${spec}) - ${dayName} consultation duty slot added for ${newTimeStr} (${newSlotsNum} slots).`;
      } else {
        notifTitle = `Doctor Schedule Updated: Dr. ${docName}`;
        notifMsg = `Dr. ${docName} (${spec}) - ${dayName} consultation duty slot set to ${newTimeStr} (${newSlotsNum} slots).`;
      }

      createReceptionistNotification({
        title: notifTitle,
        message: notifMsg,
        type: "DOCTOR_SCHEDULE",
        link: "/receptionist/doctor-schedule"
      });
      window.dispatchEvent(new Event("receptionist_notifications_updated"));
    } catch (e) {
      console.warn("Failed to notify receptionist on slot save", e);
    }

    setAddSlotModal(null);
    setNewSlotFrom("");
    setNewSlotTo("");
    setNewSlotMaxSlots("");
  };

  const handleNotifyConsultation = async () => {
    if (!selectedDoctor?.name) return;
    try {
      if (isEditMode) {
        const normalizedFees = {
          consultation: normalizeCurrencyValue(draftFees.consultation, savedFees.consultation),
          followUp: normalizeCurrencyValue(draftFees.followUp, savedFees.followUp),
          emergency: normalizeCurrencyValue(draftFees.emergency, savedFees.emergency),
        };
        await upsertDoctorConfig(normalizedFees, schedule);
        setIsEditMode(false);
      }
      const weekStartStr = currentWeekStart ? currentWeekStart.toISOString().split("T")[0] : "";
      
      await sendDoctorConsultationNotification(
        selectedDoctor.name,
        selectedDoctor.specialization || "",
        weekStartStr
      );
      customSwal.success("Notification Sent!", `Consultation duty notification sent to Dr. ${selectedDoctor.name}.`);
      setUnsentConsultation(prev => ({ ...prev, [selectedDoctor.name]: false }));
    } catch (err) {
      console.error("Failed to notify consultation doctor:", err);
      customSwal.error("Failed to send notification.");
    }
  };

  const activeDutyDays = Array.isArray(schedule) ? schedule.filter((day) => !day.offDuty && !day.isOff).length : 0;
  const offDutyDays = Array.isArray(schedule) ? schedule.filter((day) => day.offDuty || day.isOff).length : 0;
  const totalDutySlots = Array.isArray(schedule) ? schedule.reduce((count, day) => count + (Array.isArray(day.slots) ? day.slots.length : 0), 0) : 0;

  return (
    <div className="w-full min-h-full font-sans p-6 space-y-6">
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
      {/* Header */}
      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: "Duty Schedule" },
            { label: "Doctor Duty & Fees" }
          ]}
        />
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[26px] font-bold text-[#061E8A] tracking-tight mb-1.5">
              Doctor Duty & Fee Settings
            </h1>
            <p className="text-[14px] text-[#64748B] font-medium">
              {activeView === "ward"
                ? "Assign doctors to inpatient wards across Day and Night shifts."
                : activeView === "opd"
                ? "Manage Outpatient Department (OPD) doctor duty schedules."
                : activeView === "icu"
                ? "Manage Intensive Care Unit (ICU) doctor duty schedules."
                : activeView === "ot"
                ? "Manage Operation Theater (OT) doctor duty schedules."
                : "Manage doctor consultation fees, weekly duty schedules, and room assignments."}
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

      {/* Navigation and Actions Row */}
      <div className="mb-5">
        <div className="flex items-center justify-between">
          {/* Navigation Group (Left) */}
          {activeView !== "consultation" ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goToPreviousWeek}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 cursor-pointer"
                  aria-label="Previous week"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="text-sm font-semibold text-slate-500 min-w-[180px] text-center">
                  {getWeekRangeStr(currentWeekStart)}
                </div>
                <button
                  type="button"
                  onClick={goToNextWeek}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 cursor-pointer"
                  aria-label="Next week"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={goToCurrentWeek}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Today
              </button>

              {/* Search Bar for Inpatient Wards */}
              {activeView === "ward" && (
                <div className="relative w-64">
                  <input
                    type="text"
                    value={wardSearchQuery}
                    onChange={(e) => setWardSearchQuery(e.target.value)}
                    placeholder="Search ward..."
                    className="w-full h-8 pl-8 pr-7 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#061E8A] focus:border-[#061E8A] text-slate-700 placeholder-slate-400 shadow-sm"
                  />
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  {wardSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setWardSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                      title="Clear search"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div />
          )}

          {/* Actions Group: Category (Right) */}
          <div className="flex items-end gap-3 -mt-8">
            <div className="relative w-[200px]" ref={categoryDropdownRef}>
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 ml-1">CATEGORY</span>
              <div
                onClick={() => setOpenCategoryDropdown(!openCategoryDropdown)}
                className="flex items-center gap-2 border border-gray-300 rounded-md bg-[#E6EDF5] px-3 py-2 cursor-pointer shadow-xs hover:bg-[#dbe4f0] transition-colors"
              >
                <Check size={14} className="flex-shrink-0 text-slate-600" />
                <span className="truncate font-medium text-slate-700 text-sm">
                  {[
                    { id: "consultation", label: "Consultation" },
                    { id: "ward", label: "Ward" },
                    { id: "opd", label: "OPD" },
                    { id: "icu", label: "ICU" },
                    { id: "ot", label: "Operation Theater" },
                  ].find((c) => c.id === activeView)?.label || "Consultation"}
                </span>
              </div>

              {openCategoryDropdown && (
                <div className="absolute z-30 w-full mt-1 bg-[#E6EDF5] border border-gray-300 rounded-md shadow-lg overflow-hidden">
                  {[
                    { id: "consultation", label: "Consultation" },
                    { id: "ward", label: "Ward" },
                    { id: "opd", label: "OPD" },
                    { id: "icu", label: "ICU" },
                    { id: "ot", label: "Operation Theater" },
                  ].map((cat) => {
                    const isSelected = activeView === cat.id;
                    return (
                      <div
                        key={cat.id}
                        onClick={() => {
                          setActiveView(cat.id);
                          setOpenCategoryDropdown(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 hover:bg-gray-200 cursor-pointer text-sm ${
                          isSelected ? "bg-blue-50 text-blue-600 font-semibold" : "text-slate-700"
                        }`}
                      >
                        {isSelected ? <Check size={14} /> : <span className="w-[14px]" />}
                        {cat.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── CONSULTATION VIEW ── */}
      {activeView === "consultation" && (
        <>

      {/* Doctor Selection */}
      {/* SECTION 1: DOCTOR SELECTION DROPDOWN */}
      <div className="mb-4">
        <div className="w-full rounded-2xl bg-white px-6 py-5 shadow-sm border border-slate-200">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <label className="block text-[15px] font-bold text-[#2b2b2b] mb-3">
                Select Doctor
              </label>

              <div className="relative w-[300px]" ref={doctorDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDoctorDropdownOpen((prev) => !prev)}
                  className="w-full h-[42px] rounded-md border border-[#061E8A]/10 bg-[#061E8A]/[0.04] px-3 pr-10 text-sm text-slate-800 outline-none flex items-center text-left cursor-pointer transition-colors hover:bg-[#061E8A]/[0.06]"
                >
                  <span className="truncate">
                    {formatDoctorLabel(
                      selectedDoctor.name,
                      selectedDoctor.specialization
                    )}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition-transform ${
                      isDoctorDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isDoctorDropdownOpen && (
                  <div className="absolute top-full left-0 z-30 mt-2 w-[360px] max-h-[380px] overflow-y-auto rounded-2xl border border-[#d5dde8] bg-white p-4 shadow-xl">
                    {(doctorGroups || []).map((group) => (
                      <div key={group.title} className="mb-5 last:mb-0">
                        <h4 className="mb-2 text-[20px] font-semibold italic text-[#1f2937] underline decoration-1 underline-offset-4">
                          {group.title}
                        </h4>
                        <div className="space-y-2">
                          {(group.doctors || []).map((doctor) => (
                            <button
                              key={`${group.title}-${doctor.id}`}
                              type="button"
                              onClick={() => {
                                setSelectedDoctor({
                                  id: doctor.id,
                                  name: doctor.name,
                                  specialization: group.title,
                                });
                                setIsDoctorDropdownOpen(false);
                              }}
                              className={`block w-full text-left text-[15px] uppercase cursor-pointer transition-all px-2 py-1.5 -ml-2 rounded-md ${
                                selectedDoctor.name === doctor.name &&
                                selectedDoctor.specialization === group.title
                                  ? "font-bold text-[#061E8A] bg-[#eef3f8]"
                                  : "text-[#2f343b] hover:text-[#061E8A] hover:bg-slate-50"
                              }`}
                            >
                              {doctor.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Room Assignment Display */}
            {selectedDoctor.name && (
              <div className="px-4 bg-[#061E8A]/[0.04] rounded-lg border border-[#061E8A]/10 flex items-center justify-between min-w-[220px] gap-6 h-[74px]">
                <div>
                  <p className="text-[12px] font-semibold text-[#6b7280] uppercase tracking-[0.08em] mb-1">Assigned Room</p>
                  <p className="text-[14px] font-bold text-[#0F172A]">{currentRoom ? currentRoom : "-"}</p>
                </div>
                <button 
                  onClick={() => { fetchRooms(); setIsManageRoomsModalOpen(true); }} 
                  className="px-3 py-1.5 bg-white border border-[#CBD5E1] rounded text-[12px] font-bold text-[#334155] hover:bg-slate-50 transition cursor-pointer shadow-sm"
                >
                  {currentRoom ? "Shift Room" : "Assign Room"}
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#061E8A]/10 bg-[#061E8A]/[0.04] px-4 min-w-[300px] h-[74px] flex flex-col justify-center">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6b7280] mb-2">
                Weekly Snapshot
              </p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-white border border-[#d9e2ee] px-2.5 py-1 text-[12px] font-medium text-[#1f2937]">
                  Active Days: {activeDutyDays}
                </span>
                <span className="rounded-md bg-white border border-[#d9e2ee] px-2.5 py-1 text-[12px] font-medium text-[#1f2937]">
                  Off Days: {offDutyDays}
                </span>
                <span className="rounded-md bg-white border border-[#d9e2ee] px-2.5 py-1 text-[12px] font-medium text-[#1f2937]">
                  Total Shifts: {totalDutySlots}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {/* MAIN CONTAINER FOR FEES AND SCHEDULE */}
      <div className="grid grid-cols-[220px_1fr] gap-10 pb-6 items-stretch">
        {/* SECTION 2: FEE CONFIGURATION (CONSULTATION, FOLLOW-UP, EMERGENCY) */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 flex flex-col justify-between h-full">
          <div>
            <h3 className="text-[16px] font-bold text-[#2a2a2a] mb-4">
              Fee Configuration
            </h3>

            <div className="mb-4">
              <label className="block mb-2 text-sm text-[#242424] font-medium">
                Consultation
              </label>
              <input
                type="text"
                value={draftFees.consultation}
                onChange={(e) =>
                  handleFeeInputChange("consultation", e.target.value)
                }
                onBlur={() => handleFeeInputBlur("consultation")}
                className="w-full h-[38px] rounded-md border border-[#cfcfcf] bg-white px-3 text-[13px] text-[#444]"
              />
            </div>

            <div className="mb-4">
              <label className="block mb-2 text-sm text-[#242424] font-medium">
                Follow-up
              </label>
              <input
                type="text"
                value={draftFees.followUp}
                onChange={(e) => handleFeeInputChange("followUp", e.target.value)}
                onBlur={() => handleFeeInputBlur("followUp")}
                className="w-full h-[38px] rounded-md border border-[#cfcfcf] bg-white px-3 text-[13px] text-[#444]"
              />
            </div>

            <p className="mt-4 text-[11px] leading-[1.5] text-[#5f6368]">
              Price include local taxes. Changes will apply immediately to new
              bookings
            </p>
          </div>

          <div className="mt-auto pt-6">
            <button
              type="button"
              onClick={handleSaveFees}
              className="w-full h-10 rounded-xl text-[15px] font-semibold text-white mb-3 cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all shadow-lg shadow-blue-900/10"
            >
              Save Changes
            </button>

            <button
              type="button"
              onClick={handleCancelFeeChanges}
              className="w-full h-10 rounded-xl text-[15px] font-semibold border border-[#bdbdbd] bg-white text-[#1f1f1f] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>

        {/* Manage Duty Schedule */}
        {/* SECTION 3: WEEKLY DUTY SCHEDULE TABLE */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex justify-between items-center px-6 pt-5 mb-4">
            <h3 className="text-[16px] font-bold text-[#2a2a2a]">
              Manage Duty Schedule
            </h3>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-between w-[210px] rounded-[10px] border border-[#dfe5ec] px-3 py-1.5 bg-white">
                <button
                  type="button"
                  onClick={goToPreviousWeek}
                  className="text-[#425a75] hover:text-[#061E8A] transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} className="stroke-[2px]" />
                </button>
                <span className="text-[13px] font-semibold text-[#425a75] tracking-wide">
                  {getWeekRangeStr(currentWeekStart)}
                </span>
                <button
                  type="button"
                  onClick={goToNextWeek}
                  className="text-[#425a75] hover:text-[#061E8A] transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} className="stroke-[2px]" />
                </button>
              </div>

              {/* Send Notification Button on the left of Edit Icon */}
              {(() => {
                const isDocUnsent = Boolean(unsentConsultation[selectedDoctor?.name]);
                return (
                  <button
                    type="button"
                    onClick={handleNotifyConsultation}
                    className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                      isDocUnsent
                        ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 ring-2 ring-blue-400/50 hover:brightness-110"
                        : "text-blue-500 hover:bg-blue-100/70"
                    }`}
                    aria-label={`Send Notifications for Dr. ${selectedDoctor?.name}`}
                    title={isDocUnsent ? "Schedule changed! Click to send notification to doctor" : `Send weekly consultation duty notification to Dr. ${selectedDoctor?.name}`}
                  >
                    <Send size={18} className={isDocUnsent ? "animate-send-flight" : ""} />
                    {isDocUnsent && (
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
                onClick={() => setIsEditMode(!isEditMode)}
                className={`p-2 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer ${isEditMode ? 'text-green-600' : 'text-[#E4A812]'}`}
                title={isEditMode ? "Save Changes" : "Edit Duty Schedule"}
              >
                {isEditMode ? <Check size={20} strokeWidth={2.5} /> : <Pencil size={18} />}
              </button>
            </div>
          </div>

          {/* Table Header */}
          <div className="mx-6 rounded-2xl bg-[#f2f2f2] h-[34px] grid grid-cols-[105px_1fr] items-center px-6 text-[13px] font-semibold text-[#666]">
            <div>Day</div>
            <div>Shift Time Slots</div>
          </div>

          {/* Rows */}
          <div className="px-6 pt-2 max-h-[380px] overflow-y-auto custom-scrollbar">
            {schedule.map((item, dayIndex) => (
              <div
                key={item.day}
                className={`grid grid-cols-[105px_1fr] items-center min-h-[58px] px-2 ${
                  dayIndex === schedule.length - 1
                    ? ""
                    : "border-b border-gray-300"
                } ${item.offDuty ? "bg-[#fbfcfd]" : "bg-transparent"}`}
              >
                {/* Day */}
                <div
                  className={`text-sm font-bold ${
                    item.offDuty ? "text-[#a7b2c0]" : "text-[#2f3640]"
                  }`}
                >
                  {item.day}
                </div>

                {/* Slots */}
                {/* rendering list of time slots for this day */}
                <div className="py-2">
                  {item.offDuty ? (
                    <div className="flex items-center gap-3">
                      <span className="text-[13px] font-bold tracking-[0.4px] text-[#bcc7d3]">
                        OFF DUTY
                      </span>
                      {isEditMode && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddSlotModal(dayIndex)}
                          className="h-8 px-3 border border-dashed border-[#ccd6e0] bg-white rounded text-[12px] font-semibold text-[#7d8a98] flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={14} />
                          Add Duty
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {((item && item.slots) || []).map((slot, slotIndex) => {
                        const dateStr = getDateStringForDayIndex(dayIndex);
                        const key = `${dateStr}_${slot.from}_${slot.to}`;
                        const isSlotOff = overrides[key] !== undefined ? overrides[key] : (slot.active === false);

                        return (
                          <div
                            key={`${item.day}-${slotIndex}`}
                            className={`border border-[#dfe5ec] rounded bg-white flex items-center p-2 text-[13px] text-slate-600 gap-3 ${isSlotOff ? 'opacity-60 bg-slate-50' : ''}`}
                          >
                            <div className="flex flex-col border-r pr-3 border-[#dfe5ec]">
                              <div className="flex items-center gap-1 font-semibold text-slate-700">
                                <span>{slot.from}</span>
                                <span className="text-[11px] font-bold text-[#bcc3ca]">
                                  TO
                                </span>
                                <span>{slot.to}</span>
                              </div>
                            </div>
                            
                            <div className={`flex flex-col items-center ${isEditMode ? 'border-r pr-3' : ''} border-[#dfe5ec] min-w-[40px]`}>
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">slots</span>
                              <span className="font-bold text-slate-700">{slot.maxSlots || 10}</span>
                            </div>
                            
                            {isEditMode && (
                              <div className="flex items-center gap-2 pl-2">
                                {/* Slot Toggle */}
                                <label className="relative inline-block w-[30px] h-[16px] mr-2">
                                  <input
                                    type="checkbox"
                                    checked={!isSlotOff}
                                    onChange={() => handleToggleSlotStatus(dayIndex, slotIndex)}
                                    className="opacity-0 w-0 h-0"
                                  />
                                  <span
                                    className="absolute inset-0 rounded-full cursor-pointer transition-colors"
                                    style={{
                                      backgroundColor: !isSlotOff ? "#061E8A" : "#cbd5e1",
                                    }}
                                  >
                                    <span
                                      className="absolute top-[2px] w-3 h-3 rounded-full bg-white transition-all shadow-sm"
                                      style={{
                                        left: !isSlotOff ? "15px" : "2px",
                                      }}
                                    />
                                  </span>
                                </label>
                                
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditSlotModal(dayIndex, slotIndex, slot)}
                                  className="cursor-pointer text-[#f59e0b] hover:text-[#d97706] transition-colors"
                                >
                                  <Pencil size={15} strokeWidth={2} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => confirmRemoveSlot(dayIndex, slotIndex)}
                                  className="cursor-pointer text-[#dc2626] hover:text-[#991b1b] transition-colors"
                                >
                                  <Trash size={15} strokeWidth={2} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {isEditMode && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddSlotModal(dayIndex)}
                          className="w-8 h-8 border border-dashed border-[#ccd6e0] bg-white rounded grid place-items-center text-[#91a0af] cursor-pointer"
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </div>


              </div>
            ))}
          </div>
        </div>
      </div>

      {addSlotModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 ">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-[80%] max-w-[400px] border border-slate-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {addSlotModal.slotIndex !== undefined ? "Edit" : "Add"} Time Slot ({schedule[addSlotModal.dayIndex].day})
            </h3>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                From
              </label>
              <input
                type="time"
                value={newSlotFrom}
                onChange={(e) => setNewSlotFrom(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To
              </label>
              <input
                type="time"
                value={newSlotTo}
                onChange={(e) => setNewSlotTo(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Slots Count
              </label>
              <input
                type="number"
                value={newSlotMaxSlots}
                min="1"
                max="999"
                onChange={(e) => setNewSlotMaxSlots(e.target.value)}
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddSlotModal(null);
                  setNewSlotFrom("");
                  setNewSlotTo("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAddedSlot}
                disabled={!newSlotFrom || !newSlotTo || newSlotFrom >= newSlotTo}
                className="px-4 py-2 text-white rounded-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed bg-[#061E8A] hover:bg-[#04155f] transition-all"
              >
                {addSlotModal.slotIndex !== undefined ? "Save Slot" : "Add Slot"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Manage Rooms Modal */}
      {isManageRoomsModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50  flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[950px] max-h-[85vh] overflow-hidden flex flex-col relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <h3 className="text-[16px] font-bold text-[#0F172A]">Manage Consultation Rooms</h3>
              </div>
              <button
                onClick={() => setIsManageRoomsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
              {isRoomsLoading ? (
                <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div></div>
              ) : rooms.length === 0 ? (
                <div className="text-center py-10 text-[#64748B] text-sm">No consultation rooms found. Create consultation rooms in Ward Management.</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {rooms.map(room => (
                    <div key={room.id} className="border border-[#E2E8F0] rounded-xl p-3 flex flex-col justify-between bg-white hover:shadow-sm transition hover:border-[#CBD5E1]">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="text-[14px] font-bold text-[#0F172A] truncate" title={room.roomNumber}>{room.roomNumber}</h4>
                          {room.status === 'Inactive' ? (
                            <p className="text-[11px] font-semibold mt-1 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded inline-block text-rose-700">
                              Deactivated
                            </p>
                          ) : room.status === 'Occupied' ? (
                            <p className="text-[11px] text-[#BA1A1A] font-medium mt-1 bg-[#FFDAD6] px-1.5 py-0.5 rounded inline-block whitespace-normal break-words" title={`Occupied by ${room.assignedDoctor || "another doctor"}`}>
                              Occupied by {room.assignedDoctor || "another doctor"}
                            </p>
                          ) : (
                            <p className="text-[11px] text-[#15803D] font-medium mt-1 bg-[#DCFCE7] px-1.5 py-0.5 rounded inline-block">
                              Available
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {room.status === 'Available' && currentRoom !== room.roomNumber && (
                        <button 
                          onClick={() => handleShiftRoom(room.roomNumber)}
                          className="w-full py-2 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] text-[13px] font-bold rounded-lg transition cursor-pointer mt-2 border border-[#CBD5E1]"
                        >
                          {currentRoom ? "Shift Here" : "Assign Here"}
                        </button>
                      )}
                      
                      {currentRoom === room.roomNumber && (
                        <button 
                          onClick={handleUnassignRoom}
                          className="w-full py-2 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-[13px] font-bold rounded-lg mt-2 transition cursor-pointer border border-[#FECACA] flex items-center justify-center gap-1.5"
                          title="Remove doctor from this room"
                        >
                          <X size={14} /> Unassign Room
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* ── WARD VIEW ── */}
      {activeView === "ward" && (
        <WardDutyView
          wards={wards}
          isWardsLoading={isWardsLoading}
          generalDoctors={generalDoctors}
          wardEditingIndex={wardEditingIndex}
          setWardEditingIndex={setWardEditingIndex}
          wardAssignments={wardAssignments}
          setWardAssignments={setWardAssignments}
          wardAddModal={wardAddModal}
          setWardAddModal={setWardAddModal}
          wardDoctorSearch={wardDoctorSearch}
          setWardDoctorSearch={setWardDoctorSearch}
          wardSearchQuery={wardSearchQuery}
          setWardSearchQuery={setWardSearchQuery}
          getAuthHeader={getAuthHeader}
          API_HOST={API_HOST}
          currentWeekStart={currentWeekStart}
          getWeekRangeStr={getWeekRangeStr}
          goToPreviousWeek={goToPreviousWeek}
          goToNextWeek={goToNextWeek}
          getDateStringForDayIndex={getDateStringForDayIndex}
          isPastSlot={isPastSlot}
          showPastWarning={showPastWarning}
        />
      )}

      {/* ── OPD VIEW ── */}
      {activeView === "opd" && (
        <WardDutyView
          wards={opdRooms}
          isWardsLoading={isWardsLoading}
          generalDoctors={generalDoctors}
          wardEditingIndex={opdEditingIndex}
          setWardEditingIndex={setOpdEditingIndex}
          wardAssignments={wardAssignments}
          setWardAssignments={setWardAssignments}
          wardAddModal={wardAddModal}
          setWardAddModal={setWardAddModal}
          wardDoctorSearch={wardDoctorSearch}
          setWardDoctorSearch={setWardDoctorSearch}
          getAuthHeader={getAuthHeader}
          API_HOST={API_HOST}
          unitType="OPD"
          currentWeekStart={currentWeekStart}
          getWeekRangeStr={getWeekRangeStr}
          goToPreviousWeek={goToPreviousWeek}
          goToNextWeek={goToNextWeek}
          getDateStringForDayIndex={getDateStringForDayIndex}
          isPastSlot={isPastSlot}
          showPastWarning={showPastWarning}
        />
      )}

      {/* ── ICU VIEW ── */}
      {activeView === "icu" && (
        <WardDutyView
          wards={icuUnits}
          isWardsLoading={isWardsLoading}
          generalDoctors={generalDoctors}
          wardEditingIndex={icuEditingIndex}
          setWardEditingIndex={setIcuEditingIndex}
          wardAssignments={wardAssignments}
          setWardAssignments={setWardAssignments}
          wardAddModal={wardAddModal}
          setWardAddModal={setWardAddModal}
          wardDoctorSearch={wardDoctorSearch}
          setWardDoctorSearch={setWardDoctorSearch}
          getAuthHeader={getAuthHeader}
          API_HOST={API_HOST}
          unitType="ICU"
          currentWeekStart={currentWeekStart}
          getWeekRangeStr={getWeekRangeStr}
          goToPreviousWeek={goToPreviousWeek}
          goToNextWeek={goToNextWeek}
          getDateStringForDayIndex={getDateStringForDayIndex}
          isPastSlot={isPastSlot}
          showPastWarning={showPastWarning}
        />
      )}

      {/* ── OPERATION THEATER VIEW ── */}
      {activeView === "ot" && (
        <WardDutyView
          wards={otRooms}
          isWardsLoading={isWardsLoading}
          generalDoctors={surgeonDoctors}
          wardEditingIndex={otEditingIndex}
          setWardEditingIndex={setOtEditingIndex}
          wardAssignments={wardAssignments}
          setWardAssignments={setWardAssignments}
          wardAddModal={wardAddModal}
          setWardAddModal={setWardAddModal}
          wardDoctorSearch={wardDoctorSearch}
          setWardDoctorSearch={setWardDoctorSearch}
          getAuthHeader={getAuthHeader}
          API_HOST={API_HOST}
          unitType="OT"
          currentWeekStart={currentWeekStart}
          getWeekRangeStr={getWeekRangeStr}
          goToPreviousWeek={goToPreviousWeek}
          goToNextWeek={goToNextWeek}
          getDateStringForDayIndex={getDateStringForDayIndex}
          isPastSlot={isPastSlot}
          showPastWarning={showPastWarning}
        />
      )}

      <AdminConfirmModal
        open={!!deleteSlotTarget}
        title="Delete Time Slot"
        message="Are you sure you want to delete this duty time slot?"
        confirmText="Yes, Delete"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616]"
        iconType="danger"
        onConfirm={executeRemoveSlot}
        onCancel={() => setDeleteSlotTarget(null)}
      />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ──────────────────────────────────────────────────────────────
// WARD DUTY VIEW COMPONENT
// ──────────────────────────────────────────────────────────────
const SHIFTS = ["Day Shift", "Night Shift"];
const WARD_DOCTOR_ASSIGNMENTS_KEY = "hms_ward_doctor_assignments";

function WardDutyView({
  wards, isWardsLoading, generalDoctors,
  wardEditingIndex, setWardEditingIndex,
  wardAssignments, setWardAssignments,
  wardAddModal, setWardAddModal,
  wardDoctorSearch, setWardDoctorSearch,
  wardSearchQuery = "", setWardSearchQuery,
  unitType = "Ward",
  currentWeekStart, getWeekRangeStr,
  goToPreviousWeek, goToNextWeek,
  getDateStringForDayIndex, isPastSlot, showPastWarning,
}) {
  const getDayDateStr = (dayIndex) => {
    if (typeof getDateStringForDayIndex === "function") {
      return getDateStringForDayIndex(dayIndex);
    }
    const start = new Date(currentWeekStart || new Date());
    start.setDate(start.getDate() + dayIndex);
    const y = start.getFullYear();
    const m = String(start.getMonth() + 1).padStart(2, '0');
    const d = String(start.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [removeDoctorTarget, setRemoveDoctorTarget] = useState(null);
  const [conflictDoctorTarget, setConflictDoctorTarget] = useState(null);
  const [unsentWards, setUnsentWards] = useState({});

  const handleNotifyWard = async (wardKey, wardName) => {
    try {
      const isEditing = wardEditingIndex === wards.findIndex(w => (w.name || w.id) === (wardName || wardKey));
      await handleSaveWard(wardKey, wardName);
      if (isEditing) {
        setWardEditingIndex(null);
      }
      const weekStartStr = currentWeekStart ? currentWeekStart.toISOString().split("T")[0] : "";
      
      await sendDoctorUnitNotification(
        unitType || "ward",
        wardName || wardKey,
        weekStartStr
      );
      customSwal.success("Notification Sent!", `Duty schedule notification sent to doctors assigned to ${wardName || wardKey}.`);
      setUnsentWards(prev => ({ ...prev, [wardKey]: false, [wardName]: false }));
    } catch (err) {
      console.error("Failed to notify ward doctors:", err);
      customSwal.error("Failed to send notification.");
    }
  };

  const checkPastSlot = (dateStr) => {
    if (typeof isPastSlot === "function") {
      return isPastSlot(dateStr);
    }
    if (!dateStr) return false;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return dateStr < todayStr;
  };

  // Generate Mon-Sun days with dates for current week
  const weekDays = useMemo(() => {
    const startOfWeek = new Date(currentWeekStart || new Date());
    const dayNames = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
    return dayNames.map((name, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return {
        day: name,
        date: d.getDate(),
        logicalIndex: i,
      };
    });
  }, [currentWeekStart]);

  // Load assignments from PostgreSQL database tables (doctor_duty_ward, doctor_duty_icu, etc.)
  useEffect(() => {
    const fetchAssignments = async () => {
      const dbCategory = (unitType || "ward").toLowerCase();
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const res = await fetch(`/api/admin/doctor-duty/${dbCategory}`, { headers });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const fetchedMap = {};
            data.forEach(row => {
              const uKey = String(row.unitName || row.unitId);
              const sName = row.shiftName || "Day Shift";
              const dateKey = row.dutyDate;
              if (!dateKey) return;

              const docItem = {
                doctorId: row.doctorId || row.doctor_id || "HMS-DOC-001",
                doctorName: row.doctorName || row.doctor_name || row.doctorId || "Doctor",
                day: row.day,
                dutyDate: row.dutyDate
              };

              if (!fetchedMap[uKey]) fetchedMap[uKey] = { "Day Shift": {}, "Night Shift": {} };
              if (!fetchedMap[uKey][sName]) fetchedMap[uKey][sName] = {};
              if (!fetchedMap[uKey][sName][dateKey]) fetchedMap[uKey][sName][dateKey] = [];
              if (!fetchedMap[uKey][sName][dateKey].some(d => (typeof d === "string" ? d : d.doctorId) === docItem.doctorId)) {
                fetchedMap[uKey][sName][dateKey].push(docItem);
              }
            });
            setWardAssignments(prev => ({ ...prev, ...fetchedMap }));
            return;
          }
        }
      } catch (e) {}

      try {
        const stored = localStorage.getItem(WARD_DOCTOR_ASSIGNMENTS_KEY);
        if (stored) {
          setWardAssignments(JSON.parse(stored));
        }
      } catch (e) {}
    };
    fetchAssignments();
  }, [unitType, setWardAssignments]);

  const getAssignedCount = (wardId) => {
    const wardData = wardAssignments[wardId] || {};
    let count = 0;
    Object.values(wardData).forEach(shiftObj => {
      if (shiftObj) {
        Object.values(shiftObj).forEach(docList => {
          if (Array.isArray(docList)) {
            count += docList.length;
          }
        });
      }
    });
    return count;
  };

  const handleAddDoctor = (doctorName) => {
    if (!wardAddModal) return;
    const { wardId, shift, dayIndex } = wardAddModal;
    const dateStr = getDayDateStr(dayIndex);
    if (checkPastSlot(dateStr)) {
      if (typeof showPastWarning === "function") showPastWarning();
      return;
    }
    setWardAssignments(prev => {
      const ward = prev[wardId] || { "Day Shift": {}, "Night Shift": {} };
      const shiftData = ward[shift] || {};
      const existing = shiftData[dateStr] || [];
      if (existing.includes(doctorName)) return prev;
      const updatedWard = {
        ...prev,
        [wardId]: {
          ...ward,
          [shift]: { ...shiftData, [dateStr]: [...existing, doctorName] },
        },
      };
      setUnsentWards(u => ({ ...u, [wardId]: true }));
      try {
        localStorage.setItem(WARD_DOCTOR_ASSIGNMENTS_KEY, JSON.stringify(updatedWard));
      } catch (e) {}
      return updatedWard;
    });
    setWardAddModal(null);
    setWardDoctorSearch("");
  };

  const handleRemoveDoctor = (wardId, shift, dayIndex, doctorTarget) => {
    const dateStr = getDayDateStr(dayIndex);
    if (checkPastSlot(dateStr)) {
      if (typeof showPastWarning === "function") showPastWarning();
      return;
    }

    const targetId = typeof doctorTarget === "string" ? doctorTarget : doctorTarget.doctorId;
    const targetName = typeof doctorTarget === "string" ? doctorTarget : (doctorTarget.doctorName || targetId);

    setRemoveDoctorTarget({ wardId, shift, dayIndex, doctorTarget, targetName, targetId, dateStr });
  };

  const confirmRemoveDoctorAction = () => {
    if (!removeDoctorTarget) return;
    const { wardId, shift, dayIndex, targetId, targetName, dateStr } = removeDoctorTarget;
    setRemoveDoctorTarget(null);

    setWardAssignments(prev => {
      const ward = prev[wardId] || {};
      const shiftData = ward[shift] || {};
      const currentList = shiftData[dateStr] || shiftData[dayIndex] || [];
      const updated = currentList.filter(d => (typeof d === "string" ? d : d.doctorId) !== targetId && (typeof d === "string" ? d : d.doctorName) !== targetName);
      const updatedShift = { ...shiftData, [dateStr]: updated };
      delete updatedShift[dayIndex];
      const updatedWard = {
        ...prev,
        [wardId]: { ...ward, [shift]: updatedShift },
      };
      setUnsentWards(u => ({ ...u, [wardId]: true }));
      try {
        localStorage.setItem(WARD_DOCTOR_ASSIGNMENTS_KEY, JSON.stringify(updatedWard));
      } catch (e) {}
      return updatedWard;
    });
    customSwal.success(`${targetName} removed from shift assignment.`);
  };

  const handleSaveWard = async (wardKey, wardName) => {
    const targetUnitName = String(wardName || wardKey);
    const dbCategory = (unitType || "ward").toLowerCase();
    try {
      localStorage.setItem(WARD_DOCTOR_ASSIGNMENTS_KEY, JSON.stringify(wardAssignments));
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
      
      // Delete existing assignments for targetUnitName first
      await fetch(`/api/admin/doctor-duty/${dbCategory}/${encodeURIComponent(targetUnitName)}`, {
        method: 'DELETE',
        headers,
      });

      // Prepare batch payload for doctor_duty_ward / doctor_duty_icu / opd / ot table
      const wardData = wardAssignments[wardKey] || wardAssignments[targetUnitName] || {};
      const batchRows = [];
      Object.entries(wardData).forEach(([shiftName, dateObj]) => {
        Object.entries(dateObj || {}).forEach(([dateKey, docList]) => {
          (docList || []).forEach(docItem => {
            const dId = typeof docItem === "string" ? docItem : (docItem.doctorId || docItem.doctor_id || "HMS-DOC-001");
            const dName = typeof docItem === "string" ? docItem : (docItem.doctorName || docItem.doctor_name || dId);
            
            let dayName = "Monday";
            let dDate = dateKey;
            if (typeof dateKey === "string" && dateKey.includes("-")) {
              const parts = dateKey.split("-").map(Number);
              const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
              dayName = dObj.toLocaleDateString("en-US", { weekday: "long" });
            }

            batchRows.push({
              unitName: targetUnitName,
              shiftName: shiftName,
              day: dayName,
              dutyDate: dDate,
              doctorId: dId,
              doctorName: dName,
              specialization: "General Medicine"
            });
          });
        });
      });

      if (batchRows.length > 0) {
        await fetch(`/api/admin/doctor-duty/${dbCategory}/batch`, {
          method: 'POST',
          headers,
          body: JSON.stringify(batchRows),
        });
      }
    } catch (e) {}
    setWardEditingIndex(null);
    customSwal.success(`${unitType} doctor assignments updated successfully.`);
  };

  const filteredDoctors = generalDoctors.filter(d =>
    (d.name || "").toLowerCase().includes((wardDoctorSearch || "").toLowerCase())
  );

  const filteredWards = useMemo(() => {
    if (unitType === "Ward" && wardSearchQuery?.trim()) {
      const q = wardSearchQuery.trim().toLowerCase();
      return wards.filter(w => (w.name || w.roomNumber || String(w.id || "")).toLowerCase().includes(q));
    }
    return wards;
  }, [wards, unitType, wardSearchQuery]);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  const totalItems = filteredWards.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  useEffect(() => {
    setCurrentPage(1);
  }, [unitType, currentWeekStart, wardSearchQuery]);

  if (isWardsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-8 h-8 border-2 border-[#061E8A] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!wards.length) {
    return (
      <div className="mx-6 h-64 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-sm">
        <p className="text-slate-400 font-medium">
          {unitType === "ICU"
            ? "No ICU units found. Create ICU units in Ward Management to assign doctors here."
            : unitType === "OPD"
            ? "No OPD rooms found. Create OPD rooms in Ward Management to assign doctors here."
            : unitType === "OT"
            ? "No Operation Theater rooms found. Create Operation Theater rooms in Ward Management to assign doctors here."
            : "No wards found. Create wards in Ward Management to assign doctors here."}
        </p>
      </div>
    );
  }

  if (filteredWards.length === 0 && wardSearchQuery?.trim()) {
    return (
      <div className="mx-6 h-64 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-100 shadow-sm gap-2">
        <p className="text-slate-500 font-medium">No wards found matching "{wardSearchQuery}"</p>
        <button
          type="button"
          onClick={() => setWardSearchQuery && setWardSearchQuery("")}
          className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
        >
          Clear Search
        </button>
      </div>
    );
  }

  const paginatedWards = itemsPerPage === -1 || itemsPerPage >= totalItems
    ? filteredWards
    : filteredWards.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="flex flex-col gap-6">
      {paginatedWards.map((ward, pageIdx) => {
        const wi = (currentPage - 1) * itemsPerPage + pageIdx;
        const wardKey = String(ward.name || ward.roomNumber || ward.id);
        const wardName = String(ward.name || ward.roomNumber || wardKey);
        const isDeactivated = ward.status === "Inactive" || ward.isDeactivated;
        const isEditing = wardEditingIndex === wi;
        const wardData = wardAssignments[wardKey] || wardAssignments[ward.id] || {};
        const deptCode = ward.departmentCode || ward.wardCode || `DEP-${String(ward.id || (wi + 1)).padStart(3, '0')}`;

        return (
          <article key={wardKey} className={`rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden mx-0 ${isDeactivated ? 'bg-slate-50/50' : ''}`}>
            {/* Ward Header Bar */}
            <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/40">
              <div className="flex items-center gap-3">
                <h3 className={`text-[17px] font-semibold ${isDeactivated ? 'text-slate-500' : 'text-slate-800'}`}>
                  {wardName}
                </h3>
                {isDeactivated && (
                  <span className="rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    Deactivated
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!isDeactivated && (
                  <>
                    {(() => {
                      const isUnitUnsent = Boolean(unsentWards[wardKey] || unsentWards[wardName]);
                      return (
                        <button
                          type="button"
                          onClick={() => handleNotifyWard(wardKey, wardName)}
                          className={`relative p-2 rounded-xl transition-all cursor-pointer ${
                            isUnitUnsent
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 ring-2 ring-blue-400/50 hover:brightness-110"
                              : "text-blue-500 hover:bg-blue-100/70"
                          }`}
                          aria-label={`Send Notifications for ${wardName}`}
                          title={isUnitUnsent ? "Schedule changed! Click to send notification to assigned doctors" : `Send weekly duty notification for ${wardName}`}
                        >
                          <Send size={18} className={isUnitUnsent ? "animate-send-flight" : ""} />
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
                      onClick={() => isEditing ? handleSaveWard(wardKey, wardName) : setWardEditingIndex(wi)}
                      className="p-1.5 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                      style={{ color: isEditing ? '#22c55e' : '#E4A812' }}
                      aria-label={isEditing ? "Save Schedule" : `Edit ${wardName}`}
                      title={isEditing ? "Save Schedule" : "Edit Schedule"}
                    >
                      {isEditing ? (
                        <Check size={20} strokeWidth={2.5} />
                      ) : (
                        <Pencil size={18} />
                      )}
                    </button>
                  </>
                )}
              </div>
            </header>

            {/* Grid Table */}
            <div className="overflow-x-auto">
              <div className={`min-w-[920px] ${isDeactivated ? 'opacity-60 pointer-events-none select-none filter blur-[0.3px]' : ''}`}>
                {/* Table Header: TIME SLOT | MON 10 + | TUE 11 + ... */}
                <div className="grid grid-cols-[240px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50/50">
                  <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                    TIME SLOT
                  </div>
                  {weekDays.map((day) => (
                    <div
                      key={day.logicalIndex}
                      className="px-2 py-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5 border-l border-slate-200"
                    >
                      <span className="flex-shrink-0">{day.day} {day.date}</span>
                      {isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            const dateStr = getDayDateStr(day.logicalIndex);
                            if (checkPastSlot(dateStr)) {
                              if (typeof showPastWarning === "function") showPastWarning();
                              return;
                            }
                            setWardAddModal({ wardId: wardKey, shift: "Day Shift", dayIndex: day.logicalIndex });
                            setWardDoctorSearch("");
                          }}
                          className="p-1 hover:bg-slate-200 rounded-md text-blue-500 transition-colors cursor-pointer"
                          title={`Assign doctor for ${day.day} ${day.date}`}
                        >
                          <Plus size={12} strokeWidth={2.5} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Shift Rows */}
                {SHIFTS.map((shift) => (
                  <div
                    key={shift}
                    className="grid grid-cols-[240px_repeat(7,minmax(0,1fr))] border-b border-slate-200 last:border-b-0"
                  >
                    {/* Shift Label */}
                    <div className="px-4 py-4 flex items-start justify-between gap-2 bg-slate-50/30">
                      <div>
                        <p className="text-[15px] font-semibold text-slate-700">{shift}</p>
                      </div>
                    </div>

                    {/* Day Columns */}
                    {weekDays.map((day) => {
                      const di = day.logicalIndex;
                      const dateStr = getDayDateStr(di);
                      const shiftObj = wardData[shift] || {};
                      const doctors = shiftObj[dateStr] || [];
                      return (
                        <div
                          key={di}
                          className="px-2 py-4 text-center border-l border-slate-100"
                        >
                          <div className="flex flex-col items-center gap-1">
                            {doctors.map((doc, docIdx) => {
                              let dId = "";
                              let dName = "";

                              if (typeof doc === "object" && doc !== null) {
                                dId = doc.doctorId || doc.doctor_id || "";
                                dName = doc.doctorName || doc.doctor_name || doc.name || dId;
                              } else if (typeof doc === "string") {
                                const match = doc.match(/^(.*?)\s*\((HMS-DOC-[^)]+)\)$/i);
                                if (match) {
                                  dName = match[1].trim();
                                  dId = match[2].trim();
                                } else {
                                  dName = doc.trim();
                                  dId = "";
                                }
                              }

                              if (!dId) {
                                const found = (generalDoctors || []).find(g => getDocName(g) === dName || getDocId(g) === dName);
                                if (found) {
                                  dName = getDocName(found);
                                  dId = getDocId(found);
                                }
                              }

                              return (
                                <div key={`${dId || dName}-${docIdx}`} className="inline-flex items-center gap-1">
                                  <span className="inline-flex flex-col items-center justify-center rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-600 border border-blue-100 leading-tight" title={`ID: ${dId || dName}`}>
                                    <span className="font-semibold text-blue-700">{dName}</span>
                                    {dId && (
                                      <span className="text-[9px] text-blue-500 font-medium">({dId})</span>
                                    )}
                                  </span>
                                  {isEditing && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDoctor(wardKey, shift, di, doc)}
                                      className="text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                                      aria-label={`Remove ${dName}`}
                                    >
                                      <X size={12} />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                            {doctors.length === 0 && (
                              <span className="text-[12px] italic text-slate-300">No staff</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </article>
        );
      })}

      {/* Pagination Controls */}
      {totalItems > 0 && (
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
          itemName={unitType === "ICU" ? "Units" : unitType === "OPD" || unitType === "OT" ? "Rooms" : "Wards"}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm"
        />
      )}

      {/* Assign Doctor Modal (Choose Doctor & Time Slot) */}
      {wardAddModal && (
        <WardAssignDoctorModal
          wardAddModal={wardAddModal}
          setWardAddModal={setWardAddModal}
          generalDoctors={generalDoctors}
          wardAssignments={wardAssignments}
          setWardAssignments={setWardAssignments}
          setUnsentWards={setUnsentWards}
          WARD_DOCTOR_ASSIGNMENTS_KEY={WARD_DOCTOR_ASSIGNMENTS_KEY}
          unitType={unitType}
          wards={wards}
          currentWeekStart={currentWeekStart}
          getDateStringForDayIndex={getDateStringForDayIndex}
          checkPastSlot={checkPastSlot}
          showPastWarning={showPastWarning}
        />
      )}

      <AdminConfirmModal
        open={!!removeDoctorTarget}
        title="Remove Doctor Assignment"
        message={`Are you sure you want to remove ${removeDoctorTarget?.targetName} from this shift assignment?`}
        confirmText="Yes, Remove"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616]"
        iconType="danger"
        onConfirm={confirmRemoveDoctorAction}
        onCancel={() => setRemoveDoctorTarget(null)}
      />
    </div>
  );
}

function WardAssignDoctorModal({
  wardAddModal, setWardAddModal, generalDoctors,
  wardAssignments, setWardAssignments, setUnsentWards, WARD_DOCTOR_ASSIGNMENTS_KEY, unitType, wards,
  currentWeekStart, getDateStringForDayIndex, checkPastSlot, showPastWarning,
}) {
  const getDocId = (doc) => {
    if (!doc) return "HMS-DOC-001";
    if (typeof doc === "string") return doc;
    return doc.doctorId || doc.doctor_id || (doc.id ? `HMS-DOC-00${doc.id}` : doc.name);
  };

  const getDocName = (doc) => {
    if (!doc) return "";
    if (typeof doc === "string") return doc;
    return doc.name || doc.doctorName || doc.fullName || doc.doctor_name || getDocId(doc);
  };

  const getDayDateStr = (dayIndex) => {
    if (typeof getDateStringForDayIndex === "function") {
      return getDateStringForDayIndex(dayIndex);
    }
    const start = new Date(currentWeekStart || new Date());
    start.setDate(start.getDate() + dayIndex);
    const y = start.getFullYear();
    const m = String(start.getMonth() + 1).padStart(2, '0');
    const d = String(start.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [selectedDoctorId, setSelectedDoctorId] = useState(
    generalDoctors.length > 0 ? getDocId(generalDoctors[0]) : ""
  );
  const [selectedShift, setSelectedShift] = useState(wardAddModal?.shift || "Day Shift");
  const [conflictDoctorTarget, setConflictDoctorTarget] = useState(null);

  const handleAssign = () => {
    if (!selectedDoctorId) return;
    const { wardId, dayIndex } = wardAddModal;
    const dateStr = getDayDateStr(dayIndex);

    if (checkPastSlot && checkPastSlot(dateStr)) {
      if (typeof showPastWarning === "function") showPastWarning();
      setWardAddModal(null);
      return;
    }

    const foundDoc = generalDoctors.find(d => getDocId(d) === selectedDoctorId) || { doctorId: selectedDoctorId, doctorName: selectedDoctorId };
    const doctorRecord = {
      doctorId: getDocId(foundDoc),
      doctorName: getDocName(foundDoc)
    };

    const shiftsToAssign = selectedShift === "ALL" ? ["Day Shift", "Night Shift"] : [selectedShift];

    const ALL_SHIFTS = ["Day Shift", "Night Shift"];
    let conflictFound = false;
    let conflictingRoomName = "";
    let conflictingShift = "";

    const isSameDoc = (d, targetDoc) => {
      if (!d || !targetDoc) return false;
      const dId = typeof d === "string" ? d : (d.doctorId || d.doctor_id || d.id || "");
      const dName = typeof d === "string" ? d : (d.doctorName || d.doctor_name || d.name || "");
      const tId = targetDoc.doctorId || targetDoc.doctor_id || targetDoc.id || "";
      const tName = targetDoc.doctorName || targetDoc.doctor_name || targetDoc.name || "";
      
      if (tId && dId && String(dId).trim().toLowerCase() === String(tId).trim().toLowerCase()) return true;
      if (tName && dName && String(dName).trim().toLowerCase() === String(tName).trim().toLowerCase()) return true;
      if (typeof d === "string") {
        if (tId && d.includes(tId)) return true;
        if (tName && d.includes(tName)) return true;
      }
      return false;
    };

    Object.entries(wardAssignments || {}).forEach(([targetWardId, wardObj]) => {
      const matchingRoom = (wards || []).find(w => String(w.id || w.name || w.roomNumber) === String(targetWardId));
      // Skip deactivated rooms from triggering conflict warnings
      if (matchingRoom && (matchingRoom.status === "Inactive" || matchingRoom.isDeactivated)) {
        return;
      }
      ALL_SHIFTS.forEach(sName => {
        const docList = (wardObj[sName] || {})[dateStr] || (wardObj[sName] || {})[dayIndex] || [];
        if (docList.some(d => isSameDoc(d, doctorRecord))) {
          conflictFound = true;
          conflictingRoomName = matchingRoom ? (matchingRoom.name || matchingRoom.roomNumber || matchingRoom.id) : targetWardId;
          conflictingShift = sName;
        }
      });
    });

    const executeAssign = () => {
      setWardAssignments(prev => {
        const ward = prev[wardId] || { "Day Shift": {}, "Night Shift": {} };
        let updatedShifts = { ...ward };

        shiftsToAssign.forEach(sName => {
          const shiftData = updatedShifts[sName] || {};
          const existing = shiftData[dateStr] || shiftData[dayIndex] || [];
          if (!existing.some(d => isSameDoc(d, doctorRecord))) {
            updatedShifts[sName] = {
              ...shiftData,
              [dateStr]: [...existing, doctorRecord],
            };
          }
        });

        const nextData = { ...prev, [wardId]: updatedShifts };
        try {
          localStorage.setItem(WARD_DOCTOR_ASSIGNMENTS_KEY, JSON.stringify(nextData));
        } catch (e) {}
        return nextData;
      });

      if (typeof setUnsentWards === "function") {
        setUnsentWards(u => ({ ...u, [wardId]: true }));
      }

      setWardAddModal(null);
    };

    if (conflictFound) {
      setConflictDoctorTarget({
        doctorRecord,
        conflictingRoomName,
        conflictingShift,
        executeAssign
      });
      return;
    }

    executeAssign();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
        <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-800">Assign Doctor</h3>
            <button
              type="button"
              onClick={() => setWardAddModal(null)}
              className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="space-y-4">
            {/* Doctor Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Select Doctor
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all cursor-pointer"
              >
                <option value="">Choose Doctor...</option>
                {generalDoctors.map((doc, idx) => {
                  const dId = getDocId(doc);
                  const dName = getDocName(doc);
                  return (
                    <option key={doc.id || idx} value={dId}>
                      {dName} ({dId})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Time Slot (Shift) Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                Time Slot (Shift)
              </label>
              <select
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#061E8A] transition-all cursor-pointer"
              >
                <option value="Day Shift">Day Shift</option>
                <option value="Night Shift">Night Shift</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => setWardAddModal(null)}
              className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssign}
              disabled={!selectedDoctorId}
              className="flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-md cursor-pointer bg-[#061E8A] hover:bg-[#04155f] transition-all disabled:opacity-50"
            >
              Assign Doctor
            </button>
          </div>
        </div>
      </div>

      <AdminConfirmModal
        open={!!conflictDoctorTarget}
        title="Schedule Conflict Warning"
        message={
          conflictDoctorTarget ? (
            <div className="text-left text-slate-600 text-xs space-y-2">
              <p>
                Doctor <strong>{conflictDoctorTarget.doctorRecord?.doctorName} ({conflictDoctorTarget.doctorRecord?.doctorId})</strong> is currently assigned to <strong>{conflictDoctorTarget.conflictingRoomName}</strong> for the <strong>{conflictDoctorTarget.conflictingShift}</strong> on this date.
              </p>
            </div>
          ) : ""
        }
        confirmText="OK"
        hideCancel={true}
        confirmColor="bg-[#061E8A] hover:bg-[#04155f]"
        iconType="warning"
        onConfirm={() => setConflictDoctorTarget(null)}
        onCancel={() => setConflictDoctorTarget(null)}
      />
    </>
  );
}
