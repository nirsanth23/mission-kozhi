import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Search, Calendar, User, Clock, Building2, CheckCircle2, AlertCircle, ArrowLeft, 
  Trash2, ChevronDown, Info, Activity, X, Send, Users, Phone, Check, Bell, Headphones, Eye,
  Stethoscope, Ban, CalendarPlus
} from "lucide-react";
import { getAuthHeaders } from "../services/receptionistService";
import Swal from "../../../utils/customSwal.js";
import patientAvatar from "../../../assets/patient_avatar.png";
import calendarCustomIcon from "../../../assets/calendar_custom.png";
import rescheduleCustomIcon from "../../../assets/reschedule_custom.png";
import calendarCheckCustomIcon from "../../../assets/calendar_check_custom.png";

const TIME_SLOTS = [
  "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM",
  "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM",
  "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM"
];

const CANCEL_REASONS = [
  "Patient Request",
  "Doctor Unavailable",
  "Incorrect Booking Details",
  "Schedule Conflict",
  "Facility Issue",
  "Other Reason"
];

export default function RescheduleCancel() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Search state
  const [searchBy, setSearchBy] = useState("Appointment ID");
  const [searchApptId, setSearchApptId] = useState(id && id !== "-100" ? id : "");
  const [searchNameMobile, setSearchNameMobile] = useState("");

  // Loaded appointment state
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("09:30 AM");
  const [rescheduleNotes, setRescheduleNotes] = useState("");

  const [cancelReason, setCancelReason] = useState("");
  const [cancelComments, setCancelComments] = useState("");
  const [notifyPatient, setNotifyPatient] = useState(true);

  // New states for dynamic slot fetching
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorConfig, setDoctorConfig] = useState(null);
  const [availableShifts, setAvailableShifts] = useState([]);
  const [isShiftsLoading, setIsShiftsLoading] = useState(false);

  // Load appointment details
  const fetchAppointment = async (apptId) => {
    if (!apptId || apptId === "-100") {
      setAppointment(null);
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const res = await fetch(`/api/appointments/${apptId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        
        // Fetch missing patient info if possible
        const patId = data.patientId || data.patient?.patientId || data.patient?.id;
        if (patId && (!data.patientAge && !data.patient?.age)) {
          try {
            const pRes = await fetch(`/api/patients/${patId}`, { headers: getAuthHeaders() });
            if (pRes.ok) {
              const pData = await pRes.json();
              data.patientAge = pData.age;
              data.patientGender = pData.gender;
              data.patientMobile = pData.mobileNumber || pData.contactNumber;
            }
          } catch(e) {}
        }

        setAppointment(data);
        setRescheduleDate(data.appointmentDate || "");

        if (data.department) {
          setSelectedDept(data.department);
        } else if (data.doctor?.specialization) {
          setSelectedDept(data.doctor.specialization);
        }

        // doctor object might not be in appointment data, so we map it later in a useEffect
        
        // Parse database format (e.g. "10:30" or "10:30 AM") to slots format
        if (data.appointmentTime) {
          const t = data.appointmentTime.toUpperCase();
          if (t.includes("AM") || t.includes("PM")) {
            setSelectedSlot(t);
          } else {
            // Convert "10:30" to "10:30 AM"
            const [hStr, mStr] = t.split(":");
            const h = parseInt(hStr, 10);
            const m = mStr || "00";
            const ampm = h >= 12 ? "PM" : "AM";
            const h12 = h % 12 || 12;
            setSelectedSlot(`${String(h12).padStart(2, "0")}:${m} ${ampm}`);
          }
        }
      } else {
        Swal.fire("Not Found", "Appointment record not found.", "warning");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Could not load appointment details.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointment(id);
  }, [id]);

  // Data Fetching
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const dRes = await fetch("/api/doctors", { headers: getAuthHeaders() });
        if (dRes.ok) {
          const data = await dRes.json();
          const appointmentDoctors = (data || []).filter(d => {
            const spec = (d.specialization || d.department || "").toLowerCase();
            return !spec.includes("general medicine") && !spec.includes("general surgeon") && !spec.includes("general surgery") && !spec.includes("general practice");
          });
          setDoctors(appointmentDoctors);
          const depts = Array.from(new Set(appointmentDoctors.map(d => d.specialization).filter(Boolean)));
          setDepartments(depts);
        }
      } catch (err) { console.error("Initial fetch error:", err); }
    };
    fetchInitialData();
  }, []);

  const filteredDoctors = useMemo(() => {
    return doctors.filter(d => d.specialization === selectedDept);
  }, [selectedDept, doctors]);

  // Sync selectedDoctor when doctors array or appointment is available
  useEffect(() => {
    if (appointment && doctors.length > 0 && !selectedDoctor) {
      const docName = (appointment.doctorName || appointment.doctor?.name || "").replace(/^Dr\.\s*/i, "").trim().toLowerCase();
      const found = doctors.find(d => d.name.replace(/^Dr\.\s*/i, "").trim().toLowerCase() === docName);
      if (found) {
        setSelectedDoctor(found);
      }
    }
  }, [appointment, doctors, selectedDoctor]);

  // Fallback to first doctor if selectedDoctor doesn't match selectedDept
  useEffect(() => {
    if (filteredDoctors.length > 0) {
      if (!selectedDoctor || selectedDoctor.specialization !== selectedDept) {
        setSelectedDoctor(filteredDoctors[0]);
      }
    }
  }, [filteredDoctors, selectedDept, selectedDoctor]);

  // Fetch Doctor Config (Fees/Schedule) when doctor changes
  useEffect(() => {
    const fetchDoctorConfig = async () => {
      if (!selectedDoctor) {
        setDoctorConfig(null);
        return;
      }
      try {
        const cleanDoctorName = selectedDoctor.name.replace(/^Dr\.\s*/i, "");
        const res = await fetch(`/api/admin/doctor-duty-fee/config?doctorName=${encodeURIComponent(cleanDoctorName)}&specialization=${encodeURIComponent(selectedDept)}`, {
          headers: getAuthHeaders()
        });
        if (res.ok) {
          const data = await res.json();
          console.log("CONFIG LOADED:", data);
          setDoctorConfig(data);
        }
      } catch (err) { console.error("Config fetch error:", err); }
    };
    fetchDoctorConfig();
  }, [selectedDoctor, selectedDept]);

  const formatTimeToBackend = (time) => {
    if (!time) return "";
    const [t, modifier] = time.split(" ");
    let [h, m] = t.split(":");
    if (modifier === "PM" && h !== "12") h = String(Number(h) + 12);
    if (modifier === "AM" && h === "12") h = "00";
    return `${h}.${m}`;
  };

  // Fetch available shifts and their remaining slots when date or doctor config changes
  useEffect(() => {
    const loadDoctorShifts = async () => {
      console.log("LOADING SHIFTS for", rescheduleDate, doctorConfig);
      if (!selectedDoctor || !rescheduleDate || !doctorConfig) {
        setAvailableShifts([]);
        return;
      }
      setIsShiftsLoading(true);
      try {
        const [y, m, d] = rescheduleDate.split("-").map(Number);
        const dateObj = new Date(y, m - 1, d); // Parse in local time
        if (isNaN(dateObj.getTime())) {
          setAvailableShifts([]);
          setIsShiftsLoading(false);
          return;
        }

        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const dayName = days[dateObj.getDay()];
        const daySchedule = doctorConfig?.schedule?.find(s => s.day === dayName);
        
        if (!daySchedule || daySchedule.offDuty || daySchedule.isOff) {
          setAvailableShifts([]);
          setIsShiftsLoading(false);
          return;
        }
        
        const slots = daySchedule.slots || [];
        const cleanDoctorName = selectedDoctor.name.replace(/^Dr\.\s*/i, "");
        
        // Fetch overrides for this date
        const overridesRes = await fetch(`/api/admin/doctor-duty-fee/overrides?doctorName=${encodeURIComponent(cleanDoctorName)}&specialization=${encodeURIComponent(selectedDept)}&startDate=${rescheduleDate}&endDate=${rescheduleDate}`, {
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
              const res = await fetch(`/api/appointments/remaining-slots?doctorName=${encodeURIComponent(cleanDoctorName)}&date=${rescheduleDate}&time=${timeStr}`, {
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
        
        setAvailableShifts(shiftsWithSlots);
      } catch (err) {
        console.error("Error loading doctor shifts", err);
        setAvailableShifts([]);
      } finally {
        setIsShiftsLoading(false);
      }
    };
    
    loadDoctorShifts();
  }, [selectedDoctor, selectedDept, rescheduleDate, doctorConfig]);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    
    if (searchNameMobile.trim()) {
      setLoading(true);
      try {
        const res = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
        if (res.ok) {
          const allApps = await res.json();
          const query = searchNameMobile.toLowerCase().trim();
          // Find the first active appointment matching the query
          const found = allApps.find(a => {
            const pName = (a.patientName || a.patient?.name || "").toLowerCase();
            const pMobile = (a.patientMobile || a.patient?.mobileNumber || a.patient?.contactNumber || "").toLowerCase();
            const isActive = a.status === "Scheduled" || a.status === "Confirmed";
            return (pName.includes(query) || pMobile.includes(query)) && isActive;
          });
          
          if (found) {
            fetchAppointment(found.appointmentId || found.id);
            return;
          } else {
            Swal.fire("Not Found", "No active appointment found for that name or mobile.", "warning");
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error(err);
        Swal.fire("Error", "Could not search appointments.", "error");
      }
      setLoading(false);
      return;
    }

    if (!searchApptId.trim()) return;
    fetchAppointment(searchApptId.trim());
  };

  // Reschedule submit action
  const handleReschedule = async () => {
    if (!appointment) return;

    const payload = {
      appointmentId: appointment.appointmentId || appointment.id,
      action: "RESCHEDULE",
      newDate: rescheduleDate,
      newTime: formatTimeToBackend(selectedSlot),
      newDoctorId: selectedDoctor?.id,
      newDoctorName: selectedDoctor?.name,
      newDepartment: selectedDept,
      rescheduleNotes: rescheduleNotes,
      notifyPatient: notifyPatient
    };



    try {
      const res = await fetch("/api/receptionist/reschedule-cancel/create", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Swal.fire({
          title: "Rescheduled Successfully!",
          text: "Appointment schedule has been updated.",
          icon: "success",
          confirmButtonColor: "#001261"
        }).then(() => {
          navigate("/receptionist/appointments");
        });
      } else {
        Swal.fire("Error", "Failed to reschedule appointment.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Connection Error", "Could not connect to database.", "error");
    }
  };

  // Cancel submit action
  const handleCancel = async () => {
    if (!appointment) return;

    if (!cancelReason) {
      Swal.fire("Required", "Please select a cancellation reason.", "warning");
      return;
    }

    const payload = {
      appointmentId: appointment.appointmentId || appointment.id,
      action: "CANCEL",
      cancellationReason: cancelReason,
      cancellationComments: cancelComments,
      notifyPatient: notifyPatient
    };

    const confirmRes = await Swal.fire({
      title: "Cancel Appointment?",
      text: `Are you sure you want to cancel appointment ${appointment.appointmentNo || appointment.id}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#BA1A1A",
      cancelButtonColor: "#4B5563",
      confirmButtonText: "Yes, cancel it"
    });

    if (!confirmRes.isConfirmed) return;



    try {
      const res = await fetch("/api/receptionist/reschedule-cancel/create", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Swal.fire({
          title: "Cancelled Successfully!",
          text: "Appointment has been cancelled.",
          icon: "success",
          confirmButtonColor: "#001261"
        }).then(() => {
          navigate("/receptionist/appointments");
        });
      } else {
        Swal.fire("Error", "Failed to cancel appointment.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Connection Error", "Could not connect to database.", "error");
    }
  };

  // Format date helper (e.g. "2024-05-10" -> "10 May 2024 (Fri)")
  const formatDateFriendly = (dateStr) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr.replace(/-/g, "/"));
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} (${days[d.getDay()]})`;
    } catch (e) {
      return dateStr;
    }
  };

  const formatTimeFriendly = (timeStr) => {
    if (!timeStr) return "";
    const upper = timeStr.toUpperCase();
    if (upper.includes("AM") || upper.includes("PM")) return timeStr;
    try {
      const [hStr, mStr] = timeStr.split(":");
      const h = parseInt(hStr, 10);
      const m = mStr || "00";
      const ampm = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 || 12;
      return `${String(h12).padStart(2, "0")}:${m} ${ampm}`;
    } catch (e) {
      return timeStr;
    }
  };

  const formatDoctorName = (name) => {
    if (!name) return "";
    const cleaned = name.startsWith("Dr.") ? name : `Dr. ${name}`;
    const parts = cleaned.split(" ");
    if (parts.length >= 3) {
      return (
        <>
          {parts[0]} {parts[1]}<br />{parts.slice(2).join(" ")}
        </>
      );
    }
    return cleaned;
  };

  const handlePreviewMessage = () => {
    if (!appointment) return;

    const formattedDate = rescheduleDate ? formatDateFriendly(rescheduleDate) : "—";
    const formattedTime = selectedSlot ? formatTimeFriendly(selectedSlot) : "—";
    const patientName = appointment.patientName || appointment.patient?.name || "Patient";
    const docName = appointment.doctorName || appointment.doctor?.name || "Doctor";
    const patientEmail = appointment.patient?.email || `${patientName.toLowerCase().replace(/\s+/g, ".")}@example.com`;
    
    if (appointment.id === -100) {
      apptId = "-100";
    } else {
      apptId = appointment.appointmentId || String(appointment.id);
    }

    const isCancelled = appointment.status === "Cancelled" || appointment.status === "CANCELLED";

    let smsBody = "";
    if (isCancelled) {
      smsBody = `Dear ${patientName}, your appointment (${apptId}) with ${docName} has been cancelled. Please contact HMS Support for any queries.`;
    } else {
      smsBody = `Dear ${patientName}, your appointment (${apptId}) with ${docName} has been rescheduled to ${formattedDate} at ${formattedTime}. Please reply to confirm.`;
    }

    const emailSubject = isCancelled ? `HMS Appointment Cancellation: ${apptId}` : `HMS Appointment Rescheduled: ${apptId}`;
    const emailGreeting = `Dear ${patientName},`;
    
    let emailIntro = "";
    let emailDetailsBlock = "";
    if (isCancelled) {
      emailIntro = `We regret to inform you that your appointment with <strong>${docName}</strong> has been cancelled. If payment was collected, a refund will be processed in accordance with hospital policy.`;
      emailDetailsBlock = `
        <div style="background: #FEE2E2; border: 1px solid #FCA5A5; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
          <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
            <tbody>
              <tr>
                <td style="padding: 4px 0; color: #991B1B; font-weight: 600; width: 120px;">Appointment ID:</td>
                <td style="padding: 4px 0; color: #7F1D1D;">${apptId}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #991B1B; font-weight: 600;">Doctor:</td>
                <td style="padding: 4px 0; color: #7F1D1D;">${docName}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #991B1B; font-weight: 600;">Status:</td>
                <td style="padding: 4px 0; color: #7F1D1D;"><span style="background: #EF4444; color: #FFFFFF; font-weight: 700; padding: 2px 8px; border-radius: 12px; font-size: 10px;">CANCELLED</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else {
      emailIntro = `Please be informed that your appointment schedule has been successfully updated. The details of your rescheduled session are listed below:`;
      emailDetailsBlock = `
        <div style="background: #F1F5F9; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px; margin-bottom: 16px;">
          <table style="width: 100%; font-size: 12px; border-collapse: collapse;">
            <tbody>
              <tr>
                <td style="padding: 4px 0; color: #475569; font-weight: 600; width: 120px;">Appointment ID:</td>
                <td style="padding: 4px 0; color: #1E293B;">${apptId}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569; font-weight: 600;">Doctor:</td>
                <td style="padding: 4px 0; color: #1E293B;">${docName}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569; font-weight: 600;">New Date:</td>
                <td style="padding: 4px 0; color: #1E293B; font-weight: 600;">${formattedDate}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; color: #475569; font-weight: 600;">New Time:</td>
                <td style="padding: 4px 0; color: #1E293B; font-weight: 600;">${formattedTime}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    }

    Swal.fire({
      title: `<span style="font-family: 'Poppins', sans-serif; font-size: 18px; font-weight: 700; color: #061E8A;">Notification Preview</span>`,
      html: `
        <div style="font-family: 'Poppins', sans-serif; text-align: left; margin-top: 10px;">
          <!-- Tabs -->
          <div style="display: flex; gap: 16px; margin-bottom: 16px; border-bottom: 1px solid #E2E8F0; padding-bottom: 8px;">
            <span id="sms-tab" style="font-size: 12px; font-weight: 600; color: #061E8A; border-bottom: 2px solid #061E8A; padding-bottom: 8px; cursor: pointer; transition: all 0.2s;">SMS TEMPLATE</span>
            <span id="email-tab" style="font-size: 12px; font-weight: 500; color: #64748B; padding-bottom: 8px; cursor: pointer; transition: all 0.2s;">EMAIL TEMPLATE</span>
          </div>

          <!-- SMS Preview Container -->
          <div id="sms-preview-container" style="display: block; border: 1px solid #E2E8F0; border-radius: 12px; background: #F8FAFC; padding: 16px; box-shadow: inset 0 1px 2px rgba(0,0,0,0.02);">
            <!-- Mock Header -->
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #E2E8F0;">
              <div style="width: 24px; height: 24px; border-radius: 50%; background: #EFF6FF; color: #061E8A; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700;">HMS</div>
              <div>
                <div style="font-size: 12px; font-weight: 600; color: #334155; line-height: 1.2;">Hospital Portal</div>
                <div style="font-size: 9px; color: #64748B; font-weight: 500;">SMS System (Official)</div>
              </div>
            </div>

            <!-- Message bubble -->
            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; border-top-left-radius: 2px; padding: 12px; font-size: 13px; font-weight: 400; color: #1E293B; line-height: 1.5; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
              ${smsBody}
            </div>

            <!-- Timestamp -->
            <div style="text-align: right; font-size: 9px; color: #94A3B8; margin-top: 4px; font-weight: 500;">
              Just now • SMS Gateway
            </div>
          </div>

          <!-- Email Preview Container -->
          <div id="email-preview-container" style="display: none; border: 1px solid #E2E8F0; border-radius: 12px; background: #F8FAFC; padding: 16px; box-shadow: inset 0 1px 2px rgba(0,0,0,0.02);">
            <!-- Email Mock Header -->
            <div style="padding-bottom: 12px; border-bottom: 1px solid #E2E8F0; margin-bottom: 12px; font-size: 11px; color: #64748B; line-height: 1.6; word-break: break-all;">
              <div><strong>Subject:</strong> ${emailSubject}</div>
              <div><strong>From:</strong> HMS Notifications &lt;no-reply@hmsportal.com&gt;</div>
              <div><strong>To:</strong> ${patientName} &lt;${patientEmail}&gt;</div>
            </div>

            <!-- Email Body Mockup -->
            <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden; font-size: 13px; color: #334155; line-height: 1.5; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
              <!-- Header banner -->
              <div style="background: #061E8A; padding: 12px 16px; color: #FFFFFF; font-weight: 700; font-size: 14px;">
                HMS Hospital Management System
              </div>
              <!-- Card Content -->
              <div style="padding: 16px;">
                <p style="margin-top: 0; margin-bottom: 12px; font-weight: 600; color: #0F172A;">
                  ${emailGreeting}
                </p>
                <p style="margin-bottom: 16px;">
                  ${emailIntro}
                </p>
                
                <!-- Details table/grid -->
                ${emailDetailsBlock}

                <div style="text-align: center; margin-top: 20px; margin-bottom: 10px;">
                  <a href="#" onclick="event.preventDefault();" style="display: inline-block; background: #061E8A; color: #FFFFFF; font-weight: 600; font-size: 12px; padding: 10px 20px; border-radius: 6px; text-decoration: none; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                    View in Portal
                  </a>
                </div>
              </div>
              <!-- Footer -->
              <div style="background: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 12px 16px; font-size: 10px; color: #94A3B8; text-align: center;">
                HMS Automated Mail Service. Please do not reply directly to this message.
              </div>
            </div>
          </div>

          <!-- Helper notice -->
          <div style="display: flex; align-items: start; gap: 8px; margin-top: 14px; padding: 10px; background: #EFF6FF; border: 1px solid #DBEAFE; border-radius: 8px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#061E8A" stroke-width="2.5" style="margin-top: 2px; flex-shrink: 0;">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span style="font-size: 11px; color: #1E3A8A; font-weight: 400; line-height: 1.4;">
              Notification parameters will automatically populate with patient-specific data before broadcast.
            </span>
          </div>
        </div>
      `,
      confirmButtonText: "Close Preview",
      confirmButtonColor: "#061E8A",
      customClass: {
        popup: "rounded-[16px]",
        confirmButton: "rounded-[8px] font-semibold text-[14px]"
      },
      didOpen: () => {
        const smsTab = document.getElementById('sms-tab');
        const emailTab = document.getElementById('email-tab');
        const smsContainer = document.getElementById('sms-preview-container');
        const emailContainer = document.getElementById('email-preview-container');

        if (smsTab && emailTab && smsContainer && emailContainer) {
          smsTab.addEventListener('click', () => {
            // Style changes
            smsTab.style.color = '#061E8A';
            smsTab.style.fontWeight = '600';
            smsTab.style.borderBottom = '2px solid #061E8A';
            
            emailTab.style.color = '#64748B';
            emailTab.style.fontWeight = '500';
            emailTab.style.borderBottom = 'none';

            // Show/Hide containers
            smsContainer.style.display = 'block';
            emailContainer.style.display = 'none';
          });

          emailTab.addEventListener('click', () => {
            // Style changes
            emailTab.style.color = '#061E8A';
            emailTab.style.fontWeight = '600';
            emailTab.style.borderBottom = '2px solid #061E8A';
            
            smsTab.style.color = '#64748B';
            smsTab.style.fontWeight = '500';
            smsTab.style.borderBottom = 'none';

            // Show/Hide containers
            smsContainer.style.display = 'none';
            emailContainer.style.display = 'block';
          });
        }
      }
    });
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Poppins',sans-serif]">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-gray-500 mb-2 font-['Poppins',sans-serif] font-medium">
            <span className="cursor-pointer hover:text-[#061E8A]" onClick={() => navigate("/receptionist/appointments")}>Appointment Management</span>
            <span className="text-gray-300 mx-1">›</span>
            <span className="text-gray-400">Reschedule / Cancel</span>
          </div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Poppins',sans-serif]">
            Appointment Reschedule / Cancel
          </h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px]">
            Search appointment, reschedule to a new slot or cancel and manage notifications.
          </p>
        </div>
      </div>

      {/* Search Appointment Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-sm mb-6">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-[32px] h-[32px] bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0">
                <Search size={16} className="text-[#061E8A]" strokeWidth={2.5} />
              </div>
              <span className="text-[16px] font-semibold text-[#334155] leading-6">Search Appointment</span>
            </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-end gap-4">
          {/* Search By */}
          <div className="flex-1 min-w-[150px] md:max-w-[260px] flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[#64748B] uppercase leading-4">SEARCH BY</label>
            <div className="relative">
              <select
                value={searchBy}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchBy(val);
                  if (val === "Patient ID" && appointment) {
                    const pId = appointment.patientId || appointment.patient?.patientId || appointment.patient?.id;
                    if (pId) setSearchApptId(pId);
                  } else if (val === "Appointment ID" && appointment) {
                    setSearchApptId(appointment.appointmentId || appointment.id || "");
                  }
                }}
                className="w-full appearance-none border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] pl-3 pr-8 h-[38px] text-[13px] font-medium text-[#0F172A] outline-none cursor-pointer"
              >
                <option value="Appointment ID">Appointment ID</option>
                <option value="Patient ID">Patient ID</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <ChevronDown size={14} />
              </div>
            </div>
          </div>

          {/* Enter Appointment ID */}
          <div className="flex-1 min-w-[200px] md:max-w-[260px] flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[#64748B] uppercase leading-4">ENTER {searchBy.toUpperCase()}</label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={searchApptId}
                onChange={(e) => setSearchApptId(e.target.value)}
                placeholder={`e.g. ${searchBy === "Patient ID" ? "HMS123" : "API1"}`}
                className="w-full border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] pl-3 pr-8 h-[38px] text-[13px] font-medium text-[#0F172A] outline-none"
              />
              {searchApptId && (
                <button
                  type="button"
                  onClick={() => setSearchApptId("")}
                  className="absolute right-3 z-10 w-4 h-4 rounded-full bg-[#94A3BB] text-white flex items-center justify-center hover:bg-[#8091a8] transition-colors cursor-pointer"
                >
                  <X size={10} strokeWidth={3} />
                </button>
              )}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4 py-2 self-center px-2">
            <span className="text-[11px] font-medium text-[#94A3B8] uppercase">OR</span>
          </div>

          {/* Patient Name / Mobile */}
          <div className="flex-1 min-w-[200px] md:max-w-[260px] flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[#64748B] uppercase leading-4">PATIENT NAME / MOBILE</label>
            <input
              type="text"
              value={searchNameMobile}
              onChange={(e) => setSearchNameMobile(e.target.value)}
              placeholder="e.g. John Doe or 0771234567"
              className="w-full border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] px-3 h-[38px] text-[13px] font-medium text-[#0F172A] outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-[160px] h-[50px] flex-shrink-0 flex items-center justify-center gap-2 rounded-lg bg-[#061E8A] text-white hover:bg-[#05186f] transition-colors shadow-sm"
          >
            <Search size={16} className="text-white flex-shrink-0" strokeWidth={2.5} />
            <div className="flex flex-col text-center text-[12px] font-semibold leading-[15px]">
              <span>Search</span>
              <span>Appointment</span>
            </div>
          </button>
        </form>
      </div>

          {loading ? (
            <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-20 flex flex-col items-center justify-center shadow-sm">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#061E8A] border-t-transparent mb-3" />
              <p className="text-[14px] text-gray-400 font-medium">Loading appointment details...</p>
            </div>
          ) : appointment ? (
            <div className="space-y-8">
            {/* Current Appointment Details Card */}
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
              {/* Card Title Row */}
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-[32px] h-[32px] bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0">
                  <Calendar size={16} className="text-[#061E8A]" strokeWidth={2.5} />
                </div>
                <span className="text-[16px] font-semibold text-[#334155] leading-6">Current Appointment Details</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
                {/* Patient Profile info */}
                <div className="flex items-center gap-4 md:pr-6 md:border-r border-[#E2E8F0]">
                  <div className="w-[50px] h-[50px] rounded-full overflow-hidden bg-slate-100 flex-shrink-0">
                    <img 
                      src={patientAvatar} 
                      alt="avatar" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="min-w-[150px]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[16px] font-bold text-[#061E8A] leading-tight">
                        {appointment.patientName || appointment.patient?.name || "Unknown Patient"}
                      </span>
                      <div className="w-4 h-4 bg-[#3B82F6] rounded-full flex items-center justify-center flex-shrink-0">
                        <User size={10} className="text-white fill-white" />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#64748B] font-medium mt-1 leading-[16.5px]">
                      {appointment.patientId || appointment.patient?.patientId || `MRN: ${appointment.patient?.id || "—"}`}
                      {(appointment.patientGender || appointment.patient?.gender) ? ` | ${appointment.patientGender || appointment.patient?.gender}` : ""}
                      {(appointment.patientAge || appointment.patient?.age) ? `, ${appointment.patientAge || appointment.patient?.age} Y` : ""}
                    </p>
                    <p className="text-[11px] text-[#64748B] font-medium flex items-center gap-1 mt-0.5">
                      <Phone size={10} className="text-[#64748B]" /> {appointment.patientMobile || appointment.patient?.mobileNumber || "Not Provided"}
                    </p>
                  </div>
                </div>

                {/* Metadata detail grid */}
                <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-6">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">APPOINTMENT ID</span>
                    <span className="text-[14px] font-semibold text-[#334155] whitespace-pre-line leading-[20px] tracking-normal">
                      {appointment.appointmentId || appointment.id}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">DOCTOR</span>
                    <span className="text-[14px] font-semibold text-[#334155] whitespace-pre-line leading-[20px] tracking-normal">
                      {formatDoctorName(appointment.doctorName || appointment.doctor?.name)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">DEPARTMENT</span>
                    <span className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">{appointment.department || appointment.doctor?.specialization || "—"}</span>
                  </div>
                  
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">OLD DATE & TIME</span>
                    <span className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">
                      {formatDateFriendly(appointment.appointmentDate)} &nbsp;&nbsp;&nbsp;&nbsp; {formatTimeFriendly(appointment.appointmentTime)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">VISIT TYPE</span>
                    <span className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">
                      {appointment.bookingType || "Follow-up"}
                    </span>
                  </div>
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">STATUS</span>
                    {appointment.status === "CONFIRMED" || appointment.status === "Confirmed" ? (
                      <span className="px-[12px] pt-[2.5px] pb-[2.5px] h-[20px] rounded-full text-[10px] font-bold leading-[15px] bg-[#DCFCE7] text-[#15803D] uppercase tracking-normal inline-flex items-center justify-center">
                        CONFIRMED
                      </span>
                    ) : appointment.status === "Cancelled" || appointment.status === "CANCELLED" ? (
                      <span className="px-[12px] pt-[2.5px] pb-[2.5px] h-[20px] rounded-full text-[10px] font-bold leading-[15px] bg-[#FEE2E2] text-[#991B1B] uppercase tracking-normal inline-flex items-center justify-center">
                        CANCELLED
                      </span>
                    ) : (
                      <span className="px-[12px] pt-[2.5px] pb-[2.5px] h-[20px] rounded-full text-[10px] font-bold leading-[15px] bg-[#FEF3C7] text-[#92400E] uppercase tracking-normal inline-flex items-center justify-center">
                        {String(appointment.status).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Split cards: Reschedule & Cancel side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Reschedule Card */}
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] flex flex-col gap-6">
                <div>
                  <div className="flex items-center gap-2.5 mb-6">
                    <div className="w-[32px] h-[32px] bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0">
                      <img src={rescheduleCustomIcon} alt="Reschedule" className="w-[16px] h-[16px] object-contain" />
                    </div>
                    <span className="text-[16px] font-semibold text-[#334155] leading-6">Reschedule Appointment</span>
                  </div>

                  {/* Department & Doctor Row */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">Department</label>
                      <div className="relative">
                        <select
                          value={selectedDept}
                          onChange={(e) => setSelectedDept(e.target.value)}
                          className="w-full appearance-none border border-[#E2E8F0] rounded-[8px] bg-white pl-3 pr-8 h-[38px] text-[14px] font-normal text-[#1E293B] outline-none cursor-pointer"
                        >
                          {departments.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                          <ChevronDown size={14} />
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">Doctor</label>
                      <div className="relative">
                        <select
                          value={selectedDoctor?.id || ""}
                          onChange={(e) => setSelectedDoctor(doctors.find(d => d.id === Number(e.target.value)))}
                          className="w-full appearance-none border border-[#E2E8F0] rounded-[8px] bg-white pl-3 pr-8 h-[38px] text-[14px] font-normal text-[#1E293B] outline-none cursor-pointer"
                        >
                          {filteredDoctors.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name.startsWith("Dr.") ? d.name : `Dr. ${d.name}`}
                            </option>
                          ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                          <ChevronDown size={14} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* New Date Row */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">New Date</label>
                      <div className="relative flex items-center">
                        <input
                          type={rescheduleDate ? "date" : "text"}
                          id="rescheduleDateInput"
                          min={new Date().toISOString().split("T")[0]}
                          value={rescheduleDate}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val) {
                              const selected = new Date(val + "T00:00:00");
                              const today = new Date();
                              today.setHours(0, 0, 0, 0);
                              if (selected < today) {
                                Swal.fire({
                                  title: "Invalid Date",
                                  text: "You cannot select a past date for rescheduling an appointment.",
                                  icon: "warning",
                                  confirmButtonColor: "#001261"
                                });
                                setRescheduleDate("");
                                return;
                              }
                            }
                            setRescheduleDate(val);
                          }}
                          onFocus={(e) => {
                            e.target.type = "date";
                            try {
                              e.target.showPicker();
                            } catch (err) {}
                          }}
                          onBlur={(e) => {
                            if (!rescheduleDate) {
                              e.target.type = "text";
                            }
                          }}
                          placeholder="Select new date"
                          className="no-native-picker w-full border border-[#E2E8F0] rounded-[8px] bg-white pl-3 pr-10 h-[38px] text-[14px] font-normal text-[#1E293B] outline-none cursor-pointer placeholder-[#6B7280]"
                        />
                        <div 
                          className="absolute right-3 text-[#94A3B8] cursor-pointer flex items-center h-full"
                          onClick={() => {
                            const el = document.getElementById("rescheduleDateInput");
                            if (el) {
                              el.type = "date";
                              try {
                                el.showPicker();
                              } catch (err) {}
                            }
                          }}
                        >
                          <Calendar size={16} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Select New Time Slot */}
                  <div className="flex flex-col gap-1.5 mb-6">
                    <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal mb-1.5">Select New Time Slot</label>
                    {isShiftsLoading ? (
                      <div className="flex flex-col items-center justify-center py-6">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#061E8A] border-t-transparent" />
                        <span className="text-xs text-gray-400 mt-2 font-medium">Fetching shifts...</span>
                      </div>
                    ) : availableShifts.length === 0 ? (
                      <div className="bg-amber-50 border border-amber-100 rounded-[8px] p-4 text-center">
                        <AlertCircle className="mx-auto text-amber-500 mb-2" size={20} />
                        <p className="text-sm font-bold text-amber-800">No shifts scheduled</p>
                        <p className="text-xs text-amber-600 mt-1">This doctor is not on duty on the selected date.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {availableShifts.map((shift) => {
                          const isSelected = selectedSlot === shift.from;
                          const isOutOfSlots = shift.remainingSlots <= 0;
                          return (
                            <button
                              key={shift.timeRange}
                              type="button"
                              disabled={isOutOfSlots}
                              onClick={() => setSelectedSlot(shift.from)}
                              className={`rounded-lg border text-left transition relative flex flex-col p-2 gap-1.5 ${
                                isOutOfSlots
                                  ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                                  : isSelected
                                  ? "bg-[#EFF6FF] border-2 border-[#061E8A] text-[#061E8A]"
                                  : "bg-white border-[#E2E8F0] text-[#64748B] hover:bg-slate-50 cursor-pointer"
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <Clock size={14} className={isOutOfSlots ? "text-gray-400" : isSelected ? "text-[#061E8A]" : "text-gray-500"} />
                                <span className={`text-[12px] ${isSelected && !isOutOfSlots ? "font-bold" : "font-medium"}`}>{shift.timeRange}</span>
                              </div>
                              <div className="flex items-center justify-between text-[10px] w-full px-0.5">
                                <span className={isOutOfSlots ? "text-red-500 font-bold" : "text-emerald-600 font-bold"}>
                                  {isOutOfSlots ? "Full" : `${shift.remainingSlots} left`}
                                </span>
                                {isSelected && !isOutOfSlots && (
                                  <div className="w-3.5 h-3.5 rounded-full bg-[#061E8A] flex items-center justify-center text-white shrink-0">
                                    <Check size={8} strokeWidth={3} />
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal mb-1.5">
                      Reschedule Notes <span className="text-[#94A3B8] font-normal">(Optional)</span>
                    </label>
                    <textarea
                      value={rescheduleNotes}
                      onChange={(e) => setRescheduleNotes(e.target.value.slice(0, 250))}
                      placeholder="Add a note for the patient (reason for reschedule, etc.)"
                      className="w-full border border-[#E2E8F0] rounded-[8px] p-3 h-[80px] text-[14px] font-normal text-[#1E293B] outline-none resize-none placeholder-[#94A3B8]"
                    />
                    <div className="text-right text-[10px] text-gray-400 font-medium mt-1">
                      {rescheduleNotes.length}/250
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleReschedule}
                    className="w-full h-[50px] flex items-center justify-center gap-2 rounded-lg bg-[#061E8A] text-white hover:bg-[#05186f] font-semibold transition shadow-sm text-[14px]"
                  >
                    <img src={calendarCheckCustomIcon} alt="Calendar Check" className="w-[16px] h-[16px] object-contain brightness-0 invert" />
                    <span>Reschedule Appointment</span>
                  </button>
                  
                </div>
              </div>

              {/* Cancel Card */}
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] pt-6 px-6 pb-[80px] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2.5 mb-6">
                    <div className="w-[32px] h-[32px] bg-[#FEF2F2] rounded-lg flex items-center justify-center flex-shrink-0">
                      <Ban size={16} className="text-[#EF4444]" strokeWidth={2.5} />
                    </div>
                    <span className="text-[16px] font-semibold text-[#334155] leading-6">Cancel Appointment</span>
                  </div>

                  {/* Cancellation Reason */}
                  <div className="flex flex-col gap-1.5 mb-6">
                    <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">
                      Cancellation Reason <span className="text-[#EF4444]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-full appearance-none border border-[#C5C5D4] rounded-[8px] bg-white pl-3 pr-8 h-[40px] text-[14px] font-normal text-[#1E293B] outline-none cursor-pointer"
                      >
                        <option value="">Select reason</option>
                        {CANCEL_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                        <ChevronDown size={14} />
                      </div>
                    </div>
                  </div>

                  {/* Comments */}
                  <div className="flex flex-col gap-1.5 mb-6">
                    <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">
                      Comments <span className="text-[#94A3B8] font-normal">(Optional)</span>
                    </label>
                    <textarea
                      value={cancelComments}
                      onChange={(e) => setCancelComments(e.target.value.slice(0, 250))}
                      placeholder="Provide any additional comments"
                      className="w-full border border-[#C5C5D4] rounded-[8px] p-3 h-[120px] text-[14px] font-normal text-[#1E293B] outline-none resize-none"
                    />
                    <div className="text-right text-[10px] text-gray-400 font-semibold mt-0.5">
                      {cancelComments.length}/250
                    </div>
                  </div>

                  {/* Refund status warning banner */}
                  <div className="bg-[#FFF7ED] border border-[#FFEDD5] rounded-[8px] p-3 flex gap-2.5 items-start mb-6">
                    <Info size={16} className="text-[#C2410C] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-bold text-[#9A3412] uppercase tracking-wider leading-[15px]">REFUND STATUS</p>
                      <p className="text-[12px] text-[#C2410C] font-normal leading-[16px] mt-0.5">
                        No payment collected for this appointment.
                      </p>
                    </div>
                  </div>

                  
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={appointment.status === "Cancelled"}
                    className="w-full h-[48px] flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:opacity-50 font-bold transition shadow-sm text-[15px]"
                  >
                    <Trash2 size={16} />
                    <span>Cancel Appointment</span>
                  </button>
                  
                </div>
              </div>
            </div>

            </div>
      ) : (
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-20 flex flex-col items-center justify-center shadow-sm">
          <AlertCircle size={32} className="text-[#BA1A1A] mb-3" />
          <p className="text-[14px] text-gray-400 font-semibold">No appointment loaded. Please use the search bar above to look up an appointment ID.</p>
        </div>
      )}
    </div>
  );
}
