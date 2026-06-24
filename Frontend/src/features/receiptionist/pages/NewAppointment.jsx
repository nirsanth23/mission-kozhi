import React, { useState } from "react";
import { getAuthHeaders } from "../services/receptionistService";
import { useNavigate, useLocation } from "react-router-dom";
import { ChevronDown, Calendar, Clock } from "lucide-react";

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "HMS";
  // If user typed only numbers, prepend HMS
  if (/^\d+$/.test(raw)) return `HMS${raw}`;
  
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  // Use the number as-is to match backend's non-padded sequential ID
  return `HMS${match[1]}`;
};

const convertTo24Hour = (timeStr) => {
  if (!timeStr) return "";
  const parts = timeStr.trim().split(/\s+/);
  const time = parts[0];
  const modifier = parts[1];
  
  if (!modifier) return time; // Already 24h or no modifier
  
  let [hours, minutes] = time.split(":");
  let h = parseInt(hours, 10);
  
  if (modifier.toUpperCase() === "PM" && h < 12) h += 12;
  if (modifier.toUpperCase() === "AM" && h === 12) h = 0;
  
  return `${String(h).padStart(2, '0')}:${minutes}`;
};

const isTimeInRange = (time24, from12, to12) => {
  const t = time24;
  const f = convertTo24Hour(from12);
  const to = convertTo24Hour(to12);
  return t >= f && t <= to;
};

export default function NewAppointment() {
  // This page is used to book a new appointment for a patient.
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};

  const [form, setForm] = useState({
    patientId: state.prefillId || "HMS",
    doctorName: "",
    patientName: state.prefillName || "",
    appointmentDate: "",
    appointmentTime: "", // stored as HH:MM
    note: "",
    status: "Scheduled",
    bookingVia: "",
    appointmentNo: "",
  });

  const [remainingSlots, setRemainingSlots] = useState(null);
  const [isSlotsFull, setIsSlotsFull] = useState(false);

  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDocs, setShowDocs] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [patientError, setPatientError] = useState("");
  const [timeError, setTimeError] = useState("");
  const [dateError, setDateError] = useState("");

  // Handle pre-filled patient from navigation
  React.useEffect(() => {
    if (form.patientId) {
      handlePatientIdBlur();
    }
  }, []);

  React.useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch("/api/doctors", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setDoctors(data);
        }
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
      }
    };
    fetchDoctors();
  }, []);

  const filteredDoctors = doctors.filter((d) =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectDoctor = (doc) => {
    setForm((p) => ({ ...p, doctorName: doc.name, appointmentTime: "" }));
    setSearchTerm(""); // Clear search term after selection
    setShowDocs(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "patientId") {
      setForm((p) => ({ ...p, [name]: normalizePatientId(value) }));
      return;
    }
    if (name === "appointmentDate") {
      setForm((p) => ({ ...p, [name]: value, appointmentTime: "" }));
      return;
    }
    setForm((p) => ({ ...p, [name]: value }));
  };

  const selectedDoctorObj = doctors.find((d) => d.name === form.doctorName);

  // Auto-fetch appointment number and slots info
  // Check the doctor's duty schedule to find available time slots for the chosen date.
  React.useEffect(() => {
    const fetchSlotsForDay = async () => {
      if (selectedDoctorObj && form.appointmentDate) {
        try {
          const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date(form.appointmentDate));
          const encodedDoctor = encodeURIComponent(form.doctorName);
          const encodedSpecialization = encodeURIComponent(selectedDoctorObj.specialization || "General");
          
          const [configRes, overrideRes] = await Promise.all([
             fetch(`/api/admin/doctor-duty-fee/config?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}`, { headers: getAuthHeaders() }),
             fetch(`/api/admin/doctor-duty-fee/overrides?doctorName=${encodedDoctor}&specialization=${encodedSpecialization}&startDate=${form.appointmentDate}&endDate=${form.appointmentDate}`, { headers: getAuthHeaders() })
          ]);

          if (configRes.ok && overrideRes.ok) {
             const data = await configRes.json();
             const overridesData = await overrideRes.json();
             
             const overridesMap = {};
             overridesData.forEach(o => {
                overridesMap[`${o.startTime}_${o.endTime}`] = o.isOff;
             });

             const dayConfig = data.schedule.find(d => d.day === dayName);
             if (dayConfig && dayConfig.active && !dayConfig.offDuty && dayConfig.slots) {
                const activeSlots = dayConfig.slots.filter(s => {
                   const key = `${s.from}_${s.to}`;
                   const isSlotOff = overridesMap[key] !== undefined ? overridesMap[key] : (s.active === false);
                   return !isSlotOff;
                });
                setAvailableSlots(activeSlots);
                if (activeSlots.length === 0) {
                   setDateError(`No schedule found for ${form.doctorName} on this date.`);
                } else {
                   setDateError("");
                }
             } else {
                setAvailableSlots([]);
                setDateError(`No schedule found for ${form.doctorName} on this date.`);
             }
          } else {
            setAvailableSlots([]);
            setDateError("");
          }
        } catch (err) {
          console.error("Failed to fetch duty config:", err);
          setDateError("");
        }
      } else {
        setAvailableSlots([]);
        setDateError("");
      }
    };
    fetchSlotsForDay();
  }, [form.doctorName, form.appointmentDate, selectedDoctorObj]);

  React.useEffect(() => {
    const isValid = availableSlots.length > 0 && availableSlots.some(slot => isTimeInRange(form.appointmentTime, slot.from, slot.to));

    if (selectedDoctorObj && form.appointmentDate && form.appointmentTime && isValid) {
      const fetchSlotInfo = async () => {
        try {
          // Fetch next appointment number
          const noRes = await fetch(
            `/api/appointments/next-no?doctorId=${selectedDoctorObj.id}&date=${form.appointmentDate}&time=${form.appointmentTime}`,
            { headers: getAuthHeaders() }
          );
          if (noRes.ok) {
            const nextNo = await noRes.json();
            setForm((p) => ({ ...p, appointmentNo: nextNo.toString() }));
          }

          // Fetch remaining slots
          const slotsRes = await fetch(
            `/api/appointments/remaining-slots?doctorId=${selectedDoctorObj.id}&doctorName=${encodeURIComponent(form.doctorName)}&date=${form.appointmentDate}&time=${form.appointmentTime}`,
            { headers: getAuthHeaders() }
          );
          if (slotsRes.ok) {
            const remaining = await slotsRes.json();
            setRemainingSlots(remaining);
            setIsSlotsFull(remaining <= 0);
          }
        } catch (err) {
          console.error("Failed to fetch slot info:", err);
        }
      };
      fetchSlotInfo();
    } else {
      setForm((p) => ({ ...p, appointmentNo: "" }));
      setRemainingSlots(null);
      setIsSlotsFull(false);
    }
  }, [form.doctorName, form.appointmentDate, form.appointmentTime, doctors, availableSlots]);

  // Proactive Time Validation
  React.useEffect(() => {
    if (form.appointmentTime && availableSlots.length > 0) {
      const isValid = availableSlots.some(slot => isTimeInRange(form.appointmentTime, slot.from, slot.to));
      if (!isValid) {
        const ranges = availableSlots.map(s => `${s.from} - ${s.to}`).join(", ");
        setTimeError(`Doctor is scheduled for: ${ranges}`);
      } else {
        setTimeError("");
      }
    } else {
      setTimeError("");
    }
  }, [form.appointmentTime, availableSlots]);

  const [patientNic, setPatientNic] = useState("");

  // Fetch the patient's name automatically when their ID is entered.
  const handlePatientIdBlur = async () => {
    if (!form.patientId || form.patientId === "HMS") {
      setPatientError("");
      return;
    }
    setPatientError("");
    try {
      const response = await fetch(`/api/patients/${form.patientId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const patientData = await response.json();
        setForm((prev) => ({ ...prev, patientName: patientData.name }));
        setPatientNic(patientData.nic);
      } else {
        setPatientError("Patient not found. Please check ID.");
        setPatientNic("");
      }
    } catch (err) {
      console.error("Failed to fetch patient details:", err);
      setPatientError("Could not verify patient. Check connection.");
    }
  };

  const handleCancel = () => {
    navigate("/receptionist/appointments");
  };

  // Save the new appointment and automatically create a billing entry (General Fee).
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.patientId ||
      !form.doctorName ||
      !form.patientName ||
      !form.appointmentDate ||
      !form.appointmentTime ||
      !form.status ||
      !form.bookingVia ||
      !form.appointmentNo
    ) {
      alert("Please fill all required fields.");
      return;
    }

    const normalizedPatientId = normalizePatientId(form.patientId);
    const selectedDoctor = doctors.find(d => d.name === form.doctorName);

    if (!patientNic) {
      alert("Please enter a valid Patient ID first.");
      return;
    }
    if (!selectedDoctor) {
      alert("Please select a valid doctor.");
      return;
    }

    // Validate if the selected time falls within the doctor's available slots
    if (availableSlots.length === 0) {
      alert("This doctor has no available slots on the selected date.");
      return;
    }
    const isValidTime = availableSlots.some(slot => isTimeInRange(form.appointmentTime, slot.from, slot.to));
    if (!isValidTime) {
      alert("Doctor is not scheduled for the selected time on this date.");
      return;
    }

    try {
      const response = await fetch("/api/appointments/create", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointmentNo: Number(form.appointmentNo),
          appointmentDate: form.appointmentDate,
          appointmentTime: form.appointmentTime,
          patient: { nic: patientNic },
          doctor: { id: selectedDoctor.id },
          
          // Flat fields
          patientId: normalizedPatientId,
          patientName: form.patientName,
          doctorName: form.doctorName,
          department: selectedDoctor.specialization || "General OPD",
          
          bookingType: form.bookingVia,
          arrived: form.bookingVia === "Walk-in",
          notes: form.note,
          status: form.status
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save appointment in database");
      }

      // ========================================
      // Create General Fee Entry 
      // ========================================
      
      const specialization = selectedDoctor.specialization || "General OPD";
      
      // Try to fetch doctor's consultation fee from config
      let doctorFee = 2000; // Default if not set
      try {
        const feeRes = await fetch(`/api/admin/doctor-duty-fee/config?doctorName=${encodeURIComponent(selectedDoctor.name)}&specialization=${encodeURIComponent(specialization)}`, { headers: getAuthHeaders() });
        if (feeRes.ok) {
          const feeData = await feeRes.json();
          doctorFee = feeData.consultationFee || 2000;
        }
      } catch (err) {
        console.error("Failed to fetch doctor fee config:", err);
      }

      // Try to fetch Hospital Fee from Service & Lab Pricing (Other Services tab)
      let hospitalFee = 500; // Default fallback
      try {
        const pricingRes = await fetch("/api/admin/service-other-pricing", {
          headers: getAuthHeaders()
        });
        if (pricingRes.ok) {
          const pricingData = await pricingRes.json();
          
          let foundFee = null;
          
          // Search for "Hospital Fee" across ALL sections in the "Other" category
          for (const section of pricingData) {
            const hospitalFeeItem = section.items.find(it => 
              it.name.toLowerCase().includes("hospital fee")
            );
            
            if (hospitalFeeItem) {
              foundFee = hospitalFeeItem.charge;
              break; // Found it, stop searching
            }
          }

          if (foundFee !== null) {
            hospitalFee = Number(foundFee);
          }
        }
      } catch (err) {
        console.error("Failed to fetch hospital fee pricing:", err);
      }

      const totalAmount = doctorFee + hospitalFee;

      let nextNumber = 100;
      try {
        const feesResponse = await fetch("/api/generalfee", {
          headers: getAuthHeaders()
        });
        if (feesResponse.ok) {
          const feesData = await feesResponse.json();
          nextNumber = feesData.length + 1;
        }
      } catch (e) {
        console.error("Failed to fetch general fee count");
      }
      
      const invoiceId = `ING${nextNumber}`;
      const paymentStatus = form.bookingVia === "Walk-in" ? "Paid" : "Pending";

      const feeRow = {
        invoiceId,
        patientId: normalizedPatientId,
        patientName: form.patientName,
        doctorName: form.doctorName,
        department: specialization,
        date: form.appointmentDate,
        totalAmount,
        status: paymentStatus,
        paidDate: paymentStatus === "Paid" ? (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })() : null,
        appointmentNo: Number(form.appointmentNo),
        time: form.appointmentTime,
      };

      try {
        await fetch("/api/generalfee", {
           method: "POST",
           headers: {
             ...getAuthHeaders(),
             "Content-Type": "application/json",
           },
           body: JSON.stringify(feeRow),
        });
      } catch (err) {
        console.error("Failed to save general fee row:", err);
      }

      navigate("/receptionist/appointments");
    } catch (error) {
      console.error(error);
      alert("Error: Could not connect to the backend server.");
    }
  };


  const showTimeDot = (time) => {
    if (!time) return "";
    return time.replace(":", ".");
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9]">
      <div className="px-8 py-6">
        {/* Breadcrumb / Title */}
        <div className="mb-5">
          <p className="text-lg font-semibold text-gray-900">
            <span 
              className="text-gray-500 text-2xl font-bold hover:text-[#53B4E4] cursor-pointer transition-colors"
              onClick={() => navigate("/receptionist/appointments")}
            >
              List Appointments
            </span>{" "}
            <span className="text-gray-400 text-3xl">›</span>{" "}
            <span className="text-2xl font-bold">Patient Appointment</span>
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <form onSubmit={handleSubmit}>
            {/* Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {/* Patient ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient ID <span className="text-red-500">*</span>
                </label>
                <input
                  name="patientId"
                  value={form.patientId}
                  onChange={handleChange}
                  onBlur={handlePatientIdBlur}
                  placeholder="HMS18090"
                  required
                  className={`w-full h-12 rounded-md border ${patientError ? 'border-red-400 focus:ring-red-100' : 'border-gray-200'} bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200`}
                />
                {patientError && (
                  <p className="text-xs text-red-500 mt-1 font-medium">{patientError}</p>
                )}
              </div>

              {/* Doctor Name */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Doctor Name <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search doctor"
                    value={searchTerm || form.doctorName}
                    onFocus={() => {
                      if (searchTerm) setShowDocs(true);
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchTerm(val);
                      setShowDocs(val.length > 0);
                      if (form.doctorName) setForm(p => ({ ...p, doctorName: "" }));
                    }}
                    onBlur={() => {
                      // Small delay to allow clicking the list
                      setTimeout(() => setShowDocs(false), 200);
                    }}
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  {showDocs && searchTerm && (
                    <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-md border border-gray-100 bg-white shadow-xl">
                      {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doc) => (
                          <div
                            key={doc.id}
                            onMouseDown={() => selectDoctor(doc)} // Use mousedown to fire before blur
                            className="cursor-pointer px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors border-b border-gray-50 last:border-0"
                          >
                            <div className="font-semibold">{doc.name}</div>
                            <div className="text-xs text-gray-500">{doc.specialization || "General OPD"}</div>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-sm text-gray-500 italic">
                          No doctors found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Row 2 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-6">
              {/* Patient Name */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Patient Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="patientName"
                  value={form.patientName}
                  onChange={handleChange}
                  required
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {/* Appointment Date */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Date <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="date"
                    id="appointmentDate"
                    name="appointmentDate"
                    value={form.appointmentDate}
                    onChange={handleChange}
                    required
                    className="no-native-picker w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-12 outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById("appointmentDate")?.showPicker?.()
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#53B4E4] hover:opacity-80 cursor-pointer"
                    title="Pick date"
                  >
                    <Calendar size={20} />
                  </button>
                </div>
                {dateError && (
                  <p className="text-xs text-red-500 mt-1 font-medium">{dateError}</p>
                )}
              </div>

              {/* Appointment Time */}
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment Time <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <input
                    type="time"
                    name="appointmentTime"
                    value={form.appointmentTime}
                    onChange={handleChange}
                    required
                    className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 cursor-pointer"
                  />
                  {timeError && (
                    <p className="text-xs text-red-500 mt-1 font-medium">{timeError}</p>
                  )}
                </div>

                {/* Dot format preview (09.00 / 16.00) */}
                {form.appointmentTime && (
                  <p className="mt-1 text-xs text-gray-500">
                    Selected: {showTimeDot(form.appointmentTime)}
                  </p>
                )}
              </div>
            </div>

            {/* Note */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Note (Optional)
              </label>
              <textarea
                name="note"
                value={form.note}
                onChange={handleChange}
                rows={4}
                className="w-full rounded-md border border-gray-200 bg-[#E3EBF3] px-3 py-3 outline-none focus:ring-2 focus:ring-blue-200 resize-none"
              />
            </div>

            {/* Bottom row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-6">
              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      Select status
                    </option>

                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Booked Via */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Booked Via <span className="text-red-500">*</span>
                </label>

                <div className="relative">
                  <select
                    name="bookingVia"
                    value={form.bookingVia}
                    onChange={handleChange}
                    required
                    className="no-native-select w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 pr-10 outline-none focus:ring-2 focus:ring-blue-200"
                  >
                    <option value="" disabled hidden>
                      Select booking mode
                    </option>

                    <option value="Walk-in">Walk-in</option>
                    <option value="Phone Call">Phone Call</option>
                  </select>

                  <ChevronDown
                    size={18}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                  />
                </div>
              </div>

              {/* Appointment No */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Appointment No <span className="text-red-500">*</span>
                </label>
                <input
                  name="appointmentNo"
                  value={form.appointmentNo}
                  onChange={handleChange}
                  readOnly
                  required
                  className="w-full h-12 rounded-md border border-gray-200 bg-[#E3EBF3] px-3 outline-none focus:ring-2 focus:ring-blue-200 cursor-not-allowed"
                />
                {isSlotsFull && (
                   <p className="text-xs text-red-500 mt-1 font-bold">Slots full for this time!</p>
                )}
                {remainingSlots !== null && !isSlotsFull && (
                   <p className="text-xs text-emerald-600 mt-1 font-medium">{remainingSlots} slots remaining</p>
                )}
              </div>
            </div>

            {/* Buttons */}
            <div className="mt-10 flex items-center justify-end gap-4">
              <button
                type="button"
                onClick={handleCancel}
                className="h-9 px-5 rounded-lg border border-gray-400 text-[#000000] font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSlotsFull}
                className={`h-9 px-6 rounded-lg bg-[#53B4E4] text-white font-semibold hover:opacity-90 cursor-pointer ${isSlotsFull ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Create Appointment
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

