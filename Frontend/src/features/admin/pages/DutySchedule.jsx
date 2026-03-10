import React, { useState, useMemo } from "react";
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

const nursePool = [
  "N03",
  "N05",
  "N07",
  "N09",
  "N11",
  "N12",
  "N14",
  "N15",
  "N18",
  "N19",
  "N20",
  "N22",
  "N54",
];

const getRandomStaffByDay = () => {
  return Array.from({ length: 6 }, () => {
    const count = Math.floor(Math.random() * 3) + 1;
    return Array.from({ length: count }, () => {
      const randomIndex = Math.floor(Math.random() * nursePool.length);
      return nursePool[randomIndex];
    });
  });
};

const getSectionShortLabel = (title) => {
  if (title.includes("OPD")) return "OPD";
  const wardMatch = title.match(/Ward\s*\d+/i);
  if (wardMatch) return wardMatch[0];
  return title;
};

const scheduleSections = [
  {
    title: "Outpatient Department (OPD)",
    badge: "8 Staff Assigned",
    dotColor: "bg-emerald-500",
    shifts: [
      {
        label: "Morning Shift",
        time: "07:00 AM - 03:00 PM",
        staffByDay: getRandomStaffByDay(),
      },
      {
        label: "Evening Shift",
        time: "03:00 PM - 11:00 PM",
        staffByDay: getRandomStaffByDay(),
      },
    ],
  },
  {
    title: "Intensive Care (Ward 1)",
    badge: "12 Staff Assigned",
    dotColor: "bg-blue-500",
    shifts: [
      {
        label: "Night Shift",
        time: "11:00 PM - 07:00 AM",
        staffByDay: getRandomStaffByDay(),
      },
    ],
  },
  {
    title: "Pediatric Ward (Ward 2)",
    badge: "Draft Mode",
    dotColor: "bg-amber-400",
    shifts: [
      {
        label: "General Shift",
        time: "09:00 AM - 05:00 PM",
        staffByDay: getRandomStaffByDay(),
      },
    ],
  },
];

export default function DutySchedule() {
  const [selectedStaff, setSelectedStaff] = useState("Nurses");
  const [openDropdown, setOpenDropdown] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [sections, setSections] = useState(scheduleSections);
  const [editingSectionIndex, setEditingSectionIndex] = useState(null);
  const [addStaffModal, setAddStaffModal] = useState(null);
  const [newStaffId, setNewStaffId] = useState("");
  const [selectedShift, setSelectedShift] = useState("");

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

  const handleDeleteSection = (sectionIndex) => {
    setSections((prev) => prev.filter((_, idx) => idx !== sectionIndex));
    if (editingSectionIndex === sectionIndex) {
      setEditingSectionIndex(null);
    }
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
    <div className="w-full h-full bg-[#F9F9F9] p-0 m-0">
      
      {/* Header */}
      <div className="flex justify-between items-start px-6 pt-6">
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
      <div className="mt-8 px-6 pb-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekOffset((prev) => prev - 1)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              aria-label="Previous week"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="text-sm font-semibold text-slate-500 min-w-[180px] text-center">{weekRangeLabel}</div>
            <button
              type="button"
              onClick={() => setWeekOffset((prev) => prev + 1)}
              className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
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
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Today
          </button>
        </div>

        {sections.map((section, sectionIndex) => (
          <article key={section.title} className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <header className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/40">
              <div className="flex items-center gap-3">
                <span className={`h-2.5 w-2.5 rounded-full ${section.dotColor}`} />
                <h3 className="text-[17px] font-semibold text-slate-800">{section.title}</h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                  {section.badge}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  type="button" 
                  onClick={() => handleToggleEdit(sectionIndex)}
                  style={{ color: '#E4A812' }}
                  aria-label={`Edit ${section.title}`}
                >
                  <Pencil size={15} />
                </button>
                <button 
                  type="button" 
                  onClick={() => handleDeleteSection(sectionIndex)}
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
                          className="text-slate-400"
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
                    <div className="px-4 py-4">
                      <p className="text-[15px] font-semibold text-slate-700">{shift.label}</p>
                      <p className="text-[12px] font-medium text-slate-400 mt-0.5">{shift.time}</p>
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
                                    className="text-slate-400"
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

                <div className="py-3 text-center text-sm font-semibold text-[#53B4E4]">+ Add Shift Row</div>
              </div>
            </div>
          </article>
        ))}
      </div>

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
              <input
                type="text"
                value={newStaffId}
                onChange={(e) => setNewStaffId(e.target.value)}
                placeholder="e.g., N18"
                className="w-[320px] max-w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setAddStaffModal(null);
                  setNewStaffId("");
                  setSelectedShift("");
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  handleSaveStaff();
                }}
                className="px-4 py-2 text-white rounded-md"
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
