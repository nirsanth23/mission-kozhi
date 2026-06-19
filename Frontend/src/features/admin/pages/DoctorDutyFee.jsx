import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ChevronLeft, Plus, X, Pencil, Trash, Check } from "lucide-react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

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

export default function DutySchedule() {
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
  const [newSlotFrom, setNewSlotFrom] = useState("");
  const [newSlotTo, setNewSlotTo] = useState("");
  const [newSlotMaxSlots, setNewSlotMaxSlots] = useState("");
  const doctorDropdownRef = useRef(null);
  const skipNextScheduleSyncRef = useRef(true);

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

  const getDateStringForDayIndex = useCallback((index) => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + index);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, [currentWeekStart]);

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
        // Map the overrides into a format that's easy to check during rendering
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
          schedule: nextSchedule,
        }),
      }
    );

    return res.ok;
  }, [selectedDoctor.name, selectedDoctor.specialization]);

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
        if (!isActive || groups.length === 0) {
          return;
        }

        setDoctorGroups(groups);
        setSelectedDoctor((prev) => {
          const hasSelectedDoctor = groups.some(
            (group) =>
              group.title === prev.specialization &&
              Array.isArray(group.doctors) &&
              group.doctors.some((d) => d.name === prev.name)
          );

          if (hasSelectedDoctor) {
            return prev;
          }

          const firstDoctor = groups[0].doctors[0];
          return {
            id: firstDoctor.id,
            name: firstDoctor.name,
            specialization: groups[0].title,
          };
        });
      } catch {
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

        const nextSchedule = Array.isArray(data.schedule) ? data.schedule : [];

        skipNextScheduleSyncRef.current = true;
        setSavedFees(nextFees);
        setDraftFees(nextFees);
        setSchedule(nextSchedule);
      } catch {
        if (isActive) {
          setSavedFees(EMPTY_FEES);
          setDraftFees(EMPTY_FEES);
          setSchedule([]);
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
  }, [schedule, isConfigLoading, savedFees, upsertDoctorConfig]);

  const handleRemoveSlot = (dayIndex, slotIndex) => {
    setSchedule((prev) =>
      prev.map((item, index) => {
        if (index !== dayIndex) return item;

        const updatedSlots = item.slots.filter((_, i) => i !== slotIndex);
        return {
          ...item,
          slots: updatedSlots,
          offDuty: updatedSlots.length === 0,
          active: updatedSlots.length > 0 ? item.active : false,
        };
      })
    );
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
    Swal.fire({
      title: "Are you sure?",
      text: "Do you really want to delete this time slot?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#808080",
      confirmButtonText: "Yes, delete it!"
    }).then((result) => {
      if (result.isConfirmed) {
        handleRemoveSlot(dayIndex, slotIndex);
      }
    });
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

  const handleSaveAddedSlot = () => {
    if (!addSlotModal || !newSlotFrom || !newSlotTo || newSlotFrom >= newSlotTo)
      return;

    const { dayIndex, slotIndex } = addSlotModal;
    const newSlot = {
      from: formatTimeTo12Hour(newSlotFrom),
      to: formatTimeTo12Hour(newSlotTo),
      maxSlots: parseInt(newSlotMaxSlots, 10) || 10,
      active: true,
    };

    setSchedule((prev) =>
      prev.map((item, index) => {
        if (index !== dayIndex) return item;

        const updatedSlots = [...item.slots];
        if (slotIndex !== undefined) {
            updatedSlots[slotIndex] = newSlot;
        } else {
            updatedSlots.push(newSlot);
        }

        return {
          ...item,
          slots: updatedSlots,
          offDuty: false,
          active: true,
        };
      })
    );

    setAddSlotModal(null);
    setNewSlotFrom("");
    setNewSlotTo("");
    setNewSlotMaxSlots("");
  };

  const activeDutyDays = schedule.filter((day) => !day.offDuty).length;
  const offDutyDays = schedule.filter((day) => day.offDuty).length;
  const totalDutySlots = schedule.reduce((count, day) => count + day.slots.length, 0);

  return (
    <div className="w-[calc(100%+3rem)] min-h-full bg-[#F9F9F9] -mx-6 -my-6 px-6 py-6">
      {/* Header */}
      <div className="mb-3 px-6 -pt-1">
        <div className="mb-4 flex items-center gap-2.5 text-[17px] font-semibold text-[#9097a1]">
          <Link to="/admin/settings" className="transition hover:text-[#57b6e6]">Settings</Link>
          <ChevronRight size={16} />
          <h1 className="font-bold text-[#111318]">Doctor Duty & Fee Settings</h1>
        </div>
      </div>

      {/* Doctor Selection */}
      {/* SECTION 1: DOCTOR SELECTION DROPDOWN */}
      <div className="px-6 mb-4">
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
                  className="w-full h-[42px] rounded-md border border-[#bfc7d2] bg-[#eef3f8] px-3 pr-10 text-sm text-slate-800 outline-none flex items-center text-left cursor-pointer"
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
                    {doctorGroups.map((group) => (
                      <div key={group.title} className="mb-5 last:mb-0">
                        <h4 className="mb-2 text-[20px] font-semibold italic text-[#1f2937] underline decoration-1 underline-offset-4">
                          {group.title}
                        </h4>
                        <div className="space-y-2">
                          {group.doctors.map((doctor) => (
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
                              className={`block w-full text-left text-[15px] uppercase cursor-pointer transition-colors ${
                                selectedDoctor.name === doctor.name &&
                                selectedDoctor.specialization === group.title
                                  ? "font-semibold text-[#53B4E4]"
                                  : "text-[#2f343b] hover:text-[#53B4E4]"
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

            <div className="rounded-xl border border-[#d9e2ee] bg-[#f7fbff] px-4 py-3 min-w-[300px]">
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
      <div className="grid grid-cols-[220px_1fr] gap-10 px-6 pb-6 items-start">
        {/* SECTION 2: FEE CONFIGURATION (CONSULTATION, FOLLOW-UP, EMERGENCY) */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5">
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

          <div className="mb-4">
            <label className="block mb-2 text-sm text-[#242424] font-medium">
              Emergency
            </label>
            <input
              type="text"
              value={draftFees.emergency}
              onChange={(e) => handleFeeInputChange("emergency", e.target.value)}
              onBlur={() => handleFeeInputBlur("emergency")}
              className="w-full h-[38px] rounded-md border border-[#cfcfcf] bg-white px-3 text-[13px] text-[#444]"
            />
          </div>

          <p className="mt-4 mb-4 text-[11px] leading-[1.4] text-[#5f6368]">
            Price include local taxes. Changes will apply immediately to new
            bookings
          </p>

          <button
            type="button"
            onClick={handleSaveFees}
            className="w-full h-10 rounded-xl text-[15px] font-semibold text-white mb-3 cursor-pointer"
            style={{ backgroundColor: "#52b7f0" }}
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
                  className="text-[#425a75] hover:text-[#53B4E4] transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} className="stroke-[2px]" />
                </button>
                <span className="text-[13px] font-semibold text-[#425a75] tracking-wide">
                  {getWeekRangeStr(currentWeekStart)}
                </span>
                <button
                  type="button"
                  onClick={goToNextWeek}
                  className="text-[#425a75] hover:text-[#53B4E4] transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} className="stroke-[2px]" />
                </button>
              </div>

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
                      {item.slots.map((slot, slotIndex) => {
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
                                      backgroundColor: !isSlotOff ? "#53B4E4" : "#cbd5e1",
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]">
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
                className="px-4 py-2 text-white rounded-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ backgroundColor: "#53B4E4" }}
              >
                {addSlotModal.slotIndex !== undefined ? "Save Slot" : "Add Slot"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}