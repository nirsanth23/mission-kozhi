import React, { useState, useEffect, useMemo } from "react";
import { 
  Search, Calendar, User, Clock, CheckCircle, ChevronLeft, 
  ChevronRight, ArrowRight, UserPlus, LogIn, Printer, HelpCircle,
  Stethoscope, Heart, AlertCircle, Info, ChevronDown, Check, X,
  MapPin, Phone, Hash, DollarSign, FileText, RefreshCw, Save
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { getAuthHeaders } from "../services/receptionistService";
import Swal from "../../../utils/customSwal.js";

const getLocalDateString = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function AppointmentScheduling() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  
  // State for Flow
  const [patientSearch, setPatientSearch] = useState("");
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showPatientResults, setShowPatientResults] = useState(false);
  
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorConfig, setDoctorConfig] = useState(null);
  
  const [consultationType, setConsultationType] = useState("New Consultation");
  const [priority, setPriority] = useState("Normal");
  
  // Initialize selectedDate with a clean local date (midnight)
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [selectedTime, setSelectedTime] = useState(null);
  const [notes, setNotes] = useState("");
  const [remainingSlots, setRemainingSlots] = useState(null);
  const [availableShifts, setAvailableShifts] = useState([]);
  const [isShiftsLoading, setIsShiftsLoading] = useState(false);
  const [nextAppNo, setNextAppNo] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);

  // Handle pre-filled patient from navigation state
  useEffect(() => {
    const targetId = state.prefillId || state.autoPatientId || state.patientId || state.patient?.patientId || state.patient?.id || state.selectedPatient?.patientId || state.selectedPatient?.id;
    const targetName = state.prefillName || state.autoPatientName || state.patientName || state.patient?.name || state.selectedPatient?.name;

    if (targetId || targetName) {
      const prefPatient = state.patient || state.selectedPatient || {
        patientId: targetId || "",
        name: targetName || "",
      };
      
      const fetchPrefillPatient = async () => {
        try {
          if (targetId) {
            const res = await fetch(`/api/patients/${targetId}`, {
              headers: getAuthHeaders()
            });
            if (res.ok) {
              const fullPatient = await res.json();
              setSelectedPatient(fullPatient);
              setPatientSearch(fullPatient.name || targetName || "");
              return;
            }
          }
          setSelectedPatient(prefPatient);
          setPatientSearch(targetName || targetId || "");
        } catch (err) {
          console.error("Error fetching prefill patient", err);
          setSelectedPatient(prefPatient);
          setPatientSearch(targetName || targetId || "");
        }
      };
      
      fetchPrefillPatient();
    }
  }, [state.prefillId, state.prefillName, state.autoPatientId, state.patientId, state.selectedPatient, state.patient]);

  // Data Fetching
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // Fetch Patients
      const pRes = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      if (pRes.ok) setPatients(await pRes.json());

      // Fetch Doctors
      const dRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
      if (dRes.ok) {
        const data = await dRes.json();
        const appointmentDoctors = (data || []).filter(d => {
          const spec = (d.specialization || d.department || "").toLowerCase();
          return !spec.includes("general medicine") && !spec.includes("general surgeon") && !spec.includes("general practice");
        });
        setDoctors(appointmentDoctors);
        const depts = Array.from(new Set(appointmentDoctors.map(d => d.specialization).filter(Boolean)));
        setDepartments(depts);
        if (depts.length > 0) setSelectedDept(depts[0]);
      }
    } catch (err) { console.error("Initial fetch error:", err); }
  };

  // Fetch Doctor Config (Fees) when doctor changes
  useEffect(() => {
    if (selectedDoctor) {
      setDoctorConfig(null);
      setAvailableShifts([]);
      setSelectedTime(null);
      fetchDoctorConfig(selectedDoctor);
    } else {
      setDoctorConfig(null);
      setAvailableShifts([]);
      setSelectedTime(null);
    }
  }, [selectedDoctor]);

  const fetchDoctorConfig = async (doc) => {
    try {
      const res = await fetch(`/api/admin/doctor-duty-fee/config?doctorName=${encodeURIComponent(doc.name)}&specialization=${encodeURIComponent(doc.specialization)}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) setDoctorConfig(await res.json());
    } catch (err) { console.error("Config fetch error:", err); }
  };

  const isShiftTimePassed = (shiftEndTimeStr, targetDate = selectedDate) => {
    if (!shiftEndTimeStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0, 0);

    if (checkDate < today) return true;
    if (checkDate > today) return false;

    const parts = shiftEndTimeStr.trim().split(/\s+/);
    if (parts.length < 2) return false;
    let [hStr, mStr] = parts[0].split(":");
    let hours = parseInt(hStr, 10);
    const minutes = parseInt(mStr || "0", 10);
    const ampm = parts[1].toUpperCase();

    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;

    const now = new Date();
    const shiftEndTime = new Date();
    shiftEndTime.setHours(hours, minutes, 0, 0);

    return now > shiftEndTime;
  };

  useEffect(() => {
    let isActive = true;

    const loadDoctorShifts = async () => {
      setIsShiftsLoading(true);
      try {
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const dayName = days[selectedDate.getDay()];
        const daySchedule = doctorConfig?.schedule?.find(s => s.day === dayName);
        
        if (!daySchedule || daySchedule.offDuty || daySchedule.isOff) {
          if (isActive) {
            setAvailableShifts([]);
            setSelectedTime(null);
            setIsShiftsLoading(false);
          }
          return;
        }
        
        const slots = daySchedule.slots || [];
        const dateStr = getLocalDateString(selectedDate);
        
        // Fetch overrides for this date
        const overridesRes = await fetch(`/api/admin/doctor-duty-fee/overrides?doctorName=${encodeURIComponent(selectedDoctor.name)}&specialization=${encodeURIComponent(selectedDoctor.specialization)}&startDate=${dateStr}&endDate=${dateStr}`, {
          headers: getAuthHeaders()
        });
        const overridesData = overridesRes.ok ? await overridesRes.json() : [];
        const inactiveKeys = new Set(
          overridesData.filter(o => o.isOff).map(o => `${o.startTime}_${o.endTime}`)
        );
        
        // Filter out overridden shifts
        const activeShifts = slots.filter(s => s.active && !inactiveKeys.has(`${s.from}_${s.to}`));
        
        // For each active shift, fetch the remaining slots
        const shiftsWithSlots = await Promise.all(
          activeShifts.map(async (shift) => {
            const timeStr = formatTimeToBackend(shift.from);
            try {
              const res = await fetch(`/api/appointments/remaining-slots?doctorName=${encodeURIComponent(selectedDoctor.name)}&date=${dateStr}&time=${timeStr}`, {
                headers: getAuthHeaders()
              });
              const remaining = res.ok ? await res.json() : shift.maxSlots;
              return {
                ...shift,
                timeRange: `${shift.from} - ${shift.to}`,
                remainingSlots: remaining
              };
            } catch (e) {
              return {
                ...shift,
                timeRange: `${shift.from} - ${shift.to}`,
                remainingSlots: shift.maxSlots
              };
            }
          })
        );
        
        if (isActive) {
          setAvailableShifts(shiftsWithSlots);
          if (shiftsWithSlots.length === 1) {
            const single = shiftsWithSlots[0];
            const isOutOfSlots = single.remainingSlots <= 0;
            const isPassed = isShiftTimePassed(single.to || single.from, selectedDate);
            if (!isOutOfSlots && !isPassed) {
              setSelectedTime(single.from);
            } else {
              setSelectedTime(null);
            }
          } else if (selectedTime && !shiftsWithSlots.some(s => s.from === selectedTime)) {
            setSelectedTime(null);
          }
        }
      } catch (err) {
        console.error("Error loading doctor shifts", err);
        if (isActive) {
          setAvailableShifts([]);
          setSelectedTime(null);
        }
      } finally {
        if (isActive) setIsShiftsLoading(false);
      }
    };

    if (selectedDoctor && selectedDate && doctorConfig && doctorConfig.doctorName === selectedDoctor.name) {
      loadDoctorShifts();
    } else {
      setAvailableShifts([]);
      setSelectedTime(null);
    }

    return () => {
      isActive = false;
    };
  }, [selectedDoctor, selectedDate, doctorConfig]);

  useEffect(() => {
    if (availableShifts.length === 1) {
      const single = availableShifts[0];
      const isOutOfSlots = single.remainingSlots <= 0;
      const isPassed = isShiftTimePassed(single.to || single.from, selectedDate);
      if (!isOutOfSlots && !isPassed && selectedTime !== single.from) {
        setSelectedTime(single.from);
      }
    }
  }, [availableShifts, selectedDate]);

  useEffect(() => {
    if (selectedTime && availableShifts.length > 0) {
      const activeShift = availableShifts.find(s => s.from === selectedTime);
      setRemainingSlots(activeShift ? activeShift.remainingSlots : null);
    } else {
      setRemainingSlots(null);
    }
  }, [selectedTime, availableShifts]);

  const formatTimeToBackend = (time) => {
    if (!time) return "";
    const [t, modifier] = time.split(" ");
    let [h, m] = t.split(":");
    if (modifier === "PM" && h !== "12") h = String(Number(h) + 12);
    if (modifier === "AM" && h === "12") h = "00";
    return `${h}.${m}`;
  };

  useEffect(() => {
    if (selectedDoctor && selectedDate && selectedTime) {
      const fetchNextAppNo = async () => {
        try {
          const dateStr = getLocalDateString(selectedDate);
          const timeStr = formatTimeToBackend(selectedTime);
          const res = await fetch(`/api/appointments/next-no?doctorName=${encodeURIComponent(selectedDoctor.name)}&date=${dateStr}&time=${timeStr}`, {
            headers: getAuthHeaders()
          });
          if (res.ok) {
            const num = await res.json();
            setNextAppNo(num);
          } else {
            setNextAppNo(null);
          }
        } catch (err) {
          console.error("Error fetching next appointment number", err);
          setNextAppNo(null);
        }
      };
      fetchNextAppNo();
    } else {
      setNextAppNo(null);
    }
  }, [selectedDoctor, selectedDate, selectedTime]);

  // Check if patient already has an appointment with the same doctor on the selected date
  useEffect(() => {
    if (!selectedPatient || !selectedDoctor || !selectedDate) {
      setDuplicateWarning(null);
      return;
    }

    let isMounted = true;
    const checkDuplicate = async () => {
      try {
        const dateStr = getLocalDateString(selectedDate);
        const patId = selectedPatient.patientId || selectedPatient.id || "";
        const patName = selectedPatient.name || "";
        const docName = (selectedDoctor.name || "").replace(/^Dr\.\s*/i, "").trim();

        const res = await fetch(`/api/appointments/check-duplicate?patientId=${encodeURIComponent(patId)}&patientName=${encodeURIComponent(patName)}&doctorName=${encodeURIComponent(docName)}&date=${encodeURIComponent(dateStr)}`, {
          headers: getAuthHeaders()
        });

        if (res.ok) {
          const data = await res.json();
          if (!isMounted) return;
          if (data.duplicate) {
            const warningMsg = `Patient ${selectedPatient.name} already has an appointment with Dr. ${docName} on ${dateStr}.`;
            setDuplicateWarning(warningMsg);
            Swal.fire({
              title: "Appointment Already Exists!",
              html: `
                <div class="text-left text-sm space-y-2">
                  <p class="text-gray-700">Patient <b class="text-[#061E8A]">${selectedPatient.name}</b> already has an active appointment scheduled with <b class="text-[#061E8A]">Dr. ${docName}</b> on <b class="text-[#0F172A]">${dateStr}</b>.</p>
                  <p class="text-xs text-amber-700 font-semibold bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                    A patient cannot be scheduled with the same doctor more than once on the same day. Please choose another date or doctor.
                  </p>
                </div>
              `,
              icon: "warning",
              confirmButtonColor: "#061E8A",
              confirmButtonText: "OK",
              borderRadius: "15px"
            });
          } else {
            setDuplicateWarning(null);
          }
        }
      } catch (err) {
        console.error("Error checking duplicate appointment:", err);
      }
    };

    checkDuplicate();
    return () => {
      isMounted = false;
    };
  }, [selectedPatient, selectedDoctor, selectedDate]);

  const filteredPatients = useMemo(() => {
    if (!patientSearch || selectedPatient) return [];
    return patients.filter(p => 
      p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.patientId?.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.nic?.includes(patientSearch)
    );
  }, [patientSearch, patients, selectedPatient]);

  const filteredDoctors = useMemo(() => {
    const list = doctors.filter(d => d.specialization === selectedDept);
    return list;
  }, [selectedDept, doctors]);

  const selectedShiftRange = useMemo(() => {
    if (!selectedTime || availableShifts.length === 0) return selectedTime || "--:-- --";
    const found = availableShifts.find(s => s.from === selectedTime);
    return found ? found.timeRange : selectedTime;
  }, [selectedTime, availableShifts]);

  // Set first doctor of dept when dept changes
  useEffect(() => {
    if (filteredDoctors.length > 0) {
      setSelectedDoctor(filteredDoctors[0]);
    } else {
      setSelectedDoctor(null);
    }
  }, [selectedDept, filteredDoctors]);

  // Calendar Logic
  const daysInMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  
  const calendarDays = useMemo(() => {
    const days = [];
    const totalDays = daysInMonth(selectedDate);
    const firstDay = firstDayOfMonth(selectedDate);
    
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  }, [selectedDate]);

  const changeMonth = (offset) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + offset);
    const today = new Date();
    const firstOfTargetMonth = new Date(newDate.getFullYear(), newDate.getMonth(), 1);
    const firstOfCurrentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    if (firstOfTargetMonth < firstOfCurrentMonth) {
      Swal.fire({
        title: "Invalid Month",
        text: "You cannot navigate to a past month for appointment scheduling.",
        icon: "warning",
        confirmButtonColor: "#061E8A",
        borderRadius: "15px"
      });
      return;
    }
    setSelectedDate(newDate);
  };

  const isToday = (day) => {
    const today = new Date();
    return day === today.getDate() && today.getMonth() === selectedDate.getMonth() && today.getFullYear() === selectedDate.getFullYear();
  };

  const isPastDate = (day) => {
    if (!day) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day, 0, 0, 0, 0);
    return checkDate < today;
  };



  const timeSlots = {
    "Morning (08:00 AM - 12:00 PM)": [
      { slot: "08:00 AM", available: true },
      { slot: "08:30 AM", available: true },
      { slot: "09:00 AM", available: true },
      { slot: "09:30 AM", available: false },
      { slot: "10:00 AM", available: true },
      { slot: "10:30 AM", available: false },
      { slot: "11:00 AM", available: true },
      { slot: "11:30 AM", available: true },
    ],
    "Afternoon (12:00 PM - 04:00 PM)": [
      { slot: "12:00 PM", available: true },
      { slot: "12:30 PM", available: false },
      { slot: "01:00 PM", available: true },
      { slot: "01:30 PM", available: true },
      { slot: "02:00 PM", available: true },
      { slot: "02:30 PM", available: false },
      { slot: "03:00 PM", available: true },
      { slot: "03:30 PM", available: true },
      { slot: "04:00 PM", available: false },
    ],
    "Evening (04:00 PM - 08:00 PM)": [
      { slot: "04:30 PM", available: true },
      { slot: "05:00 PM", available: false },
      { slot: "05:30 PM", available: true },
      { slot: "06:00 PM", available: true },
      { slot: "06:30 PM", available: false },
      { slot: "07:00 PM", available: true },
    ],
  };

  const currentFee = useMemo(() => {
    if (!doctorConfig) return "2,000.00";
    if (consultationType === "Follow-up") return doctorConfig.followUpFee?.toFixed(2) || "1,000.00";
    return doctorConfig.consultationFee?.toFixed(2) || "2,000.00";
  }, [doctorConfig, consultationType]);

  const handleConfirm = async () => {
    if (!selectedPatient || !selectedDoctor || !selectedTime) {
      Swal.fire({
        title: "Incomplete details",
        text: "Please select a patient, doctor, and time slot.",
        icon: "warning",
        confirmButtonColor: "#061E8A",
        borderRadius: "15px"
      });
      return;
    }

    if (duplicateWarning) {
      Swal.fire({
        title: "Duplicate Appointment",
        html: `
          <div class="text-left text-sm space-y-2">
            <p class="text-gray-700">${duplicateWarning}</p>
            <p class="text-xs text-red-600 font-semibold bg-red-50 p-2.5 rounded-lg border border-red-200">
              Multiple appointments for the same doctor on the same day are not permitted.
            </p>
          </div>
        `,
        icon: "error",
        confirmButtonColor: "#061E8A",
        borderRadius: "15px"
      });
      return;
    }

    if (remainingSlots === 0) {
      Swal.fire({
        title: "No slots available",
        text: "The selected doctor is full for this time slot. Please choose another time.",
        icon: "error",
        confirmButtonColor: "#061E8A"
      });
      return;
    }

    // Map priority string to backend state if needed, but for now we'll just save it in notes or use standard status.
    const payload = {
      patient: { nic: selectedPatient.nic },
      doctor: { id: Number(selectedDoctor.id) },
      
      // Flat fields matching backend entity PatientAppointment
      patientId: selectedPatient.patientId,
      patientName: selectedPatient.name,
      doctorName: selectedDoctor.name,
      department: selectedDept,
      
      appointmentDate: getLocalDateString(selectedDate),
      appointmentTime: formatTimeToBackend(selectedTime),
      status: "Scheduled",
      bookingType: "Walk-in",
      consultationType: consultationType,
      priority: priority,
      notes: notes,
      arrived: true // Dashboard defaults walk-ins to arrived
    };

    try {
      const res = await fetch("/api/appointments/create", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Swal.fire({
          title: "Booked!",
          text: "Appointment has been scheduled successfully.",
          icon: "success",
          timer: 2000,
          showConfirmButton: false,
          borderRadius: "15px"
        });
        navigate("/receptionist/appointments");
      } else {
        const errData = await res.text();
        Swal.fire("Error", errData || "Failed to book appointment", "error");
      }
    } catch (err) {
      console.error("Booking error:", err);
      Swal.fire("Error", "Server connection failed", "error");
    }
  };

  const handleCancel = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 font-['Poppins',sans-serif]">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-[12px] text-gray-500 mb-2 font-['Poppins',sans-serif] font-medium">
        <span className="cursor-pointer hover:text-[#061E8A]" onClick={() => navigate("/receptionist/appointments")}>Appointments</span>
        <span className="text-gray-300 mx-1">›</span>
        <span className="text-gray-400">Appointments Scheduling</span>
      </div>

      <div className="flex justify-between items-start mb-10">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Poppins',sans-serif]">Appointments Scheduling</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Poppins',sans-serif]">Book consultations efficiently and manage patient appointments.</p>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4 mb-10 items-start">
        {/* 1. Patient Lookup */}
        <div className="space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">1. Patient Lookup</label>
          <div className="relative">
            <div className={`flex items-center gap-2 bg-white border ${showPatientResults ? 'border-[#061E8A]/20' : 'border-gray-200'} rounded-lg p-[10px] shadow-sm transition h-[62px]`}>
              <Search size={22} className="text-gray-400 shrink-0 self-center" />
              <input 
                type="text"
                placeholder="Patient Name or ID"
                className="flex-1 text-[14px] outline-none bg-transparent text-[#0F172A] placeholder:text-[#6B7280] font-['Poppins',sans-serif] font-normal leading-normal h-full"
                value={patientSearch}
                onChange={(e) => {
                  setPatientSearch(e.target.value);
                  setShowPatientResults(true);
                  if (selectedPatient) setSelectedPatient(null);
                }}
                onFocus={() => setShowPatientResults(true)}
              />
            </div>

            {showPatientResults && filteredPatients.length > 0 && (
              <div className="absolute z-50 w-full mt-2 bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden max-h-64 overflow-y-auto">
                {filteredPatients.map(p => (
                  <div 
                    key={p.id} 
                    className="flex items-center gap-3 p-4 hover:bg-[#F0F4FF] cursor-pointer transition border-b border-gray-50 last:border-0"
                    onClick={() => {
                      setSelectedPatient(p);
                      setShowPatientResults(false);
                      setPatientSearch(p.name);
                    }}
                  >
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden">
                      <User className="text-gray-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{p.name}</p>
                      <p className="text-[11px] text-gray-500">MRN: {p.patientId}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {selectedPatient && (
            <div className="bg-white border border-[#E0E7FF] rounded-2xl p-4 flex items-center gap-4 shadow-sm animate-in fade-in duration-300">
              <div className="w-11 h-11 bg-[#F0F4FF] text-[#061E8A] rounded-full flex items-center justify-center shrink-0">
                <User size={22} className="text-[#061E8A]" />
              </div>
              <div className="flex-1">
                <p className="text-[15px] font-bold text-[#061E8A] leading-tight">{selectedPatient.name}</p>
                <p className="text-[11px] text-gray-400 font-bold mt-0.5">MRN: {selectedPatient.patientId} • <br/>{selectedPatient.gender}, {selectedPatient.age} Y</p>
              </div>
              <button onClick={() => setSelectedPatient(null)} className="text-gray-300 hover:text-[#061E8A] transition self-start pt-1 cursor-pointer">
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">2. Department</label>
          <div className="relative">
            <div className="w-full h-[62px] bg-white border border-gray-200 rounded-lg p-[10px] flex items-center gap-2 shadow-sm hover:border-[#061E8A]/20 transition cursor-pointer relative">
              <div className="w-9 h-9 rounded-full bg-[#E1F7ED] flex items-center justify-center text-[#22C55E] shrink-0">
                <Heart size={18} className="text-[#22C55E]" />
              </div>
              <p className="flex-1 text-[14px] font-semibold text-gray-700 font-['Poppins',sans-serif] leading-tight truncate">
                {selectedDept}
              </p>
              <ChevronDown size={18} className="text-gray-300 pointer-events-none shrink-0" />
              <select 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
              >
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Doctor */}
        <div className="space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">3. Doctor</label>
          <div className="relative">
            <div className="flex items-center gap-2 h-[62px] bg-white border border-gray-200 rounded-lg p-[10px] shadow-sm hover:border-[#061E8A]/20 transition cursor-pointer relative">
              <div className="w-9 h-9 bg-[#2EB67D]/10 rounded-full overflow-hidden flex items-center justify-center ring-1 ring-gray-50 shrink-0">
                <img 
                  src={selectedDoctor?.profilePic || selectedDoctor?.image || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + encodeURIComponent(selectedDoctor?.name || "doctor") + "&radius=50"} 
                  alt="" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="flex-1 overflow-hidden leading-tight">
                <p className="text-[14px] font-bold text-gray-900 truncate font-['Poppins',sans-serif]">
                  {selectedDoctor?.name ? (selectedDoctor.name.startsWith("Dr.") ? selectedDoctor.name : `Dr. ${selectedDoctor.name}`) : "Dr. Nimal Perera"}
                </p>
                <p className="text-[9px] text-[#9CA3AF] font-normal leading-[20px] truncate">
                  {selectedDoctor?.specialization ? `Consultant ${selectedDoctor.specialization}` : "Consultant Cardiologist"}
                </p>
              </div>
              <ChevronDown size={18} className="text-gray-300 pointer-events-none shrink-0" />
              {/* Hidden select for real functionality */}
              <select 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                value={selectedDoctor?.id || ""}
                onChange={(e) => setSelectedDoctor(doctors.find(d => d.id === Number(e.target.value)))}
              >
                {filteredDoctors.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.name.startsWith("Dr.") ? d.name : `Dr. ${d.name}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 4. Consultation Type */}
        <div className="space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">4. Consultation Type</label>
          <div className="relative">
            <div className="flex items-center gap-2 h-[62px] bg-white border border-gray-200 rounded-lg p-[10px] shadow-sm hover:border-[#061E8A]/20 transition cursor-pointer relative">
               <div className="w-9 h-9 rounded-full bg-[#F0F4FF] flex items-center justify-center text-[#061E8A] shrink-0">
                <User size={18} />
              </div>
              <p className="flex-1 text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif] leading-tight">
                {consultationType}
              </p>
              <ChevronDown size={18} className="text-gray-300 pointer-events-none shrink-0" />
              <select 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value)}
              >
                <option>New Consultation</option>
                <option>Follow-up</option>
              </select>
            </div>
          </div>
        </div>

        {/* 5. Priority */}
        <div className="space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">5. Priority</label>
          <div className="flex gap-2 h-[62px] items-start">
            {[
              { 
                label: "Low", 
                activeStyles: "bg-[#F1F5F9] border-[#CBD5E1] text-[#0F172A]", 
                inactiveStyles: "bg-white border-[#E2E8F0] text-[#1F2937]" 
              },
              { 
                label: "Normal", 
                activeStyles: "bg-[#061E8A] border-[#061E8A] text-white", 
                inactiveStyles: "bg-white border-[#E2E8F0] text-[#1F2937]" 
              },
              { 
                label: "High", 
                activeStyles: "bg-[#EF4444] border-[#EF4444] text-white", 
                inactiveStyles: "bg-[#FEF2F2] border-[#FECACA] text-[#EF4444]" 
              }
            ].map(p => (
              <button
                key={p.label}
                onClick={() => setPriority(p.label)}
                className={`flex-1 h-[34px] rounded-lg text-[12px] font-semibold transition border cursor-pointer
                  ${priority === p.label ? p.activeStyles : p.inactiveStyles}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8 items-stretch">
        {/* Left Column - Form */}
        <div className="col-span-12 lg:col-span-8 flex flex-col space-y-4">
          <label className="text-[14px] font-semibold text-[#374151] font-['Poppins',sans-serif]">6. Select Date & Time</label>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-10 flex-1 flex flex-col justify-between">
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                {/* Calendar column */}
                <div>
                  {/* Calendar Header */}
                  <div className="flex items-center justify-between mb-6">
                    <button onClick={() => changeMonth(-1)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 transition">
                      <ChevronLeft size={22} />
                    </button>
                    <div className="flex items-center gap-2">
                      <Calendar size={18} className="text-[#061E8A]" />
                      <span className="text-[16px] font-bold text-[#061E8A] font-['Poppins',sans-serif]">
                        {selectedDate.toLocaleString('default', { month: 'long' })} {selectedDate.getFullYear()}
                      </span>
                    </div>
                    <button onClick={() => changeMonth(1)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 transition">
                      <ChevronRight size={22} />
                    </button>
                  </div>

                  {/* Day Grid */}
                  <div className="grid grid-cols-7 gap-y-2 text-center">
                    {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(day => (
                      <span key={day} className="text-[12px] font-semibold text-gray-400 mb-2 font-['Poppins',sans-serif]">{day}</span>
                    ))}
                    {calendarDays.map((day, idx) => {
                      const isPast = isPastDate(day);
                      const isSel = day === selectedDate.getDate();
                      return (
                        <div 
                          key={idx} 
                          className={`h-10 w-10 mx-auto flex items-center justify-center text-[14px] font-semibold rounded-full transition relative
                            ${!day ? 'invisible' : ''}
                            ${isPast ? 'text-gray-300 bg-gray-50 cursor-not-allowed opacity-50' : isSel ? 'bg-[#061E8A] text-white shadow-md cursor-pointer' : 'text-gray-800 hover:bg-[#F0F4FF] cursor-pointer'}
                            ${isToday(day) && !isSel ? 'text-[#061E8A] font-bold' : ''}`}
                          onClick={() => {
                            if (day) {
                              if (isPast) {
                                Swal.fire({
                                  title: "Invalid Date",
                                  text: "You cannot select a past date or time for scheduling an appointment.",
                                  icon: "warning",
                                  confirmButtonColor: "#061E8A",
                                  borderRadius: "15px"
                                });
                                return;
                              }
                              const newD = new Date(selectedDate);
                              newD.setDate(day);
                              setSelectedDate(newD);
                              setSelectedTime(null);
                            }
                          }}
                        >
                          {day}
                          {isToday(day) && !isSel && (
                            <div className="absolute -bottom-1 w-1 h-1 bg-[#061E8A] rounded-full"></div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Time Shifts */}
                <div className="space-y-6">
                  <p className="text-[12px] font-bold text-[#9CA3AF] uppercase tracking-wider mb-3 font-['Poppins',sans-serif]">
                    Available Work Shifts
                  </p>
                  {isShiftsLoading ? (
                    <div className="flex flex-col items-center justify-center py-10">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#061E8A] border-t-transparent" />
                      <span className="text-xs text-gray-400 mt-2 font-medium">Fetching shifts...</span>
                    </div>
                  ) : availableShifts.length === 0 ? (
                    <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 text-center">
                      <AlertCircle className="mx-auto text-amber-500 mb-2" size={24} />
                      <p className="text-sm font-bold text-amber-800">No shifts scheduled</p>
                      <p className="text-xs text-amber-600 mt-1">This doctor is not on duty on the selected date.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {availableShifts.map((shift) => {
                        const isSelected = selectedTime === shift.from;
                        const isOutOfSlots = shift.remainingSlots <= 0;
                        const isPassed = isShiftTimePassed(shift.to || shift.from);
                        const isDisabled = isOutOfSlots || isPassed;
                        return (
                          <div key={shift.timeRange} className="flex flex-col gap-1.5 animate-in fade-in duration-300">
                            <button
                              type="button"
                              onClick={() => {
                                if (isPassed) {
                                  Swal.fire({
                                    title: "Shift Time Passed",
                                    text: "You cannot select a shift time that has already passed for today.",
                                    icon: "warning",
                                    confirmButtonColor: "#061E8A",
                                    borderRadius: "15px"
                                  });
                                  return;
                                }
                                if (isOutOfSlots) return;
                                setSelectedTime(shift.from);
                              }}
                              className={`w-full py-4 px-6 rounded-2xl border text-left transition-all relative flex justify-between items-center ${
                                isDisabled
                                  ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                                  : isSelected
                                  ? "bg-[#EEF2FF] border-2 border-[#061E8A] text-[#061E8A] font-bold shadow-md shadow-indigo-50/50 cursor-pointer"
                                  : "bg-white border-gray-200 text-gray-700 hover:border-[#061E8A]/30 hover:bg-slate-50/50 cursor-pointer"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-xl transition-colors ${
                                  isDisabled 
                                    ? 'bg-gray-200 text-gray-400' 
                                    : isSelected 
                                    ? 'bg-[#061E8A]/10 text-[#061E8A]' 
                                    : 'bg-gray-100 text-gray-500'
                                }`}>
                                  <Clock size={16} />
                                </div>
                                <span className="text-sm font-semibold">{shift.timeRange}</span>
                              </div>
                              
                              {isSelected && !isDisabled && (
                                <div className="w-5 h-5 rounded-full bg-[#061E8A] flex items-center justify-center text-white">
                                  <Check size={12} strokeWidth={3} />
                                </div>
                              )}
                            </button>
                            
                            {/* Remaining slots count under selection */}
                            <div className="px-1 flex items-center justify-between text-xs">
                              <span className="text-gray-400 font-medium">Shift Slots Left:</span>
                              <span className={`font-bold ${isPassed ? 'text-amber-600' : shift.remainingSlots > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                {isPassed ? "Time Passed" : shift.remainingSlots <= 0 ? "Fully Booked" : `${shift.remainingSlots} / ${shift.maxSlots} slots available`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons Section */}
            <div className="mt-10 pt-6 border-t border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => navigate("/receptionist/doctors-schedule")}
                  className="flex items-center gap-1.5 px-4 h-[38px] justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#061E8A] font-bold text-[13px] transition hover:bg-[#DBEAFE] cursor-pointer"
                >
                  <RefreshCw size={16} />
                  Check Availability
                </button>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={handleConfirm}
                  className="flex items-center gap-1.5 px-6 h-[38px] rounded-lg bg-[#061E8A] text-white font-bold text-[13px] hover:opacity-90 transition shadow-sm cursor-pointer"
                >
                  <Calendar size={16} />
                  Confirm Appointment
                </button>
              </div>
            </div>

          </div>
        </div>
        {/* Right Column - Summary */}
        <div className="col-span-12 lg:col-span-4 pt-[38px]">
          <div className="bg-white rounded-xl border border-[#F3F4F6] p-6 sticky top-8 h-fit">
             <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 bg-[#F0F4FF] rounded-full flex items-center justify-center">
                <FileText size={20} className="text-[#061E8A]" />
              </div>
              <h2 className="text-[18px] font-semibold text-gray-900 font-['Poppins',sans-serif]">Appointment Summary</h2>
            </div>

            {duplicateWarning && (
              <div className="mb-4 p-3.5 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-2.5 text-amber-900 animate-in fade-in">
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[12px] leading-tight">
                  <p className="font-bold text-amber-800">Duplicate Appointment Warning</p>
                  <p className="text-[11px] text-amber-700 mt-1">{duplicateWarning}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 mb-0">
              {/* Appointment No */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full bg-[#F0F4FF] flex items-center justify-center text-[#061E8A] shrink-0">
                  <Hash size={18} className="text-[#061E8A]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Appointment No</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">
                    {nextAppNo !== null ? nextAppNo : "--"}
                  </p>
                </div>
              </div>

              {/* Patient */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 bg-[#F0F4FF] rounded-full flex items-center justify-center text-[#061E8A] shrink-0">
                  <User size={18} className="text-[#061E8A]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Patient</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">{selectedPatient?.name || "No patient selected"}</p>
                  {selectedPatient && (
                    <p className="text-[10px] text-[#6B7280] font-normal leading-[15px] font-['Poppins',sans-serif] truncate">
                      MRN: {selectedPatient.patientId} • {selectedPatient.gender}, {selectedPatient.age} Y
                    </p>
                  )}
                </div>
              </div>

              {/* Doctor */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                  <img 
                    src={selectedDoctor?.profilePic || selectedDoctor?.image || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + encodeURIComponent(selectedDoctor?.name || "doctor") + "&radius=50"} 
                    alt="" 
                    className="w-full h-full object-cover" 
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Doctor</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">
                    {selectedDoctor?.name ? (selectedDoctor.name.startsWith("Dr.") ? selectedDoctor.name : `Dr. ${selectedDoctor.name}`) : "No doctor selected"}
                  </p>
                  <p className="text-[10px] text-[#6B7280] font-normal leading-[15px] font-['Poppins',sans-serif] truncate">
                    {selectedDoctor?.specialization ? `Consultant ${selectedDoctor.specialization}` : "Consultant Cardiologist"}
                  </p>
                </div>
              </div>

              {/* Department */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full bg-[#E1F7ED] flex items-center justify-center text-[#22C55E] shrink-0">
                  <Heart size={18} className="text-[#22C55E]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Department</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">{selectedDept}</p>
                </div>
              </div>

              {/* Date & Time */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full bg-[#F0F4FF] flex items-center justify-center text-[#061E8A] shrink-0">
                  <Calendar size={18} className="text-[#061E8A]" />
                </div>
                <div className="flex-1 min-w-0 leading-tight">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Date & Time</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">
                    {selectedDate.toLocaleDateString('default', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p className="text-[10px] text-[#6B7280] font-normal leading-[15px] font-['Poppins',sans-serif] truncate">{selectedShiftRange}</p>
                </div>
              </div>

              {/* Consultation Type */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full bg-[#F0F4FF] flex items-center justify-center text-[#061E8A] shrink-0">
                  <User size={18} className="text-[#061E8A]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Consultation Type</p>
                  <p className="text-[14px] font-bold text-[#061E8A] font-['Poppins',sans-serif] leading-tight truncate">{consultationType}</p>
                </div>
              </div>

              {/* Priority */}
              <div className="flex items-center gap-4 h-[50px]">
                <div className="w-10 h-10 rounded-full bg-[#FEE2E2] flex items-center justify-center text-[#EF4444] shrink-0">
                  <AlertCircle size={18} className="text-[#EF4444]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Priority</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className={`w-2 h-2 rounded-full ${
                      priority === 'High' ? 'bg-[#EF4444]' : priority === 'Normal' ? 'bg-[#061E8A]' : 'bg-gray-400'
                    }`}></div>
                    <p className="text-[14px] font-bold text-gray-900 font-['Poppins',sans-serif] leading-none">{priority}</p>
                  </div>
                </div>
              </div>

              {/* Consultation Fee */}
              <div className="pt-4 border-t border-gray-100 flex justify-between items-center h-[50px]">
                 <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 shrink-0">
                       <DollarSign size={18} className="text-gray-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-[#9CA3AF] font-normal leading-[15px] font-['Poppins',sans-serif]">Consultation Fee</p>
                      <p className="text-[16px] font-bold text-[#061E8A] tracking-tight font-['Poppins',sans-serif]">LKR {currentFee}</p>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
