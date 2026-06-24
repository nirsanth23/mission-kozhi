import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Search, Calendar, User, Clock, Building2, CheckCircle2, AlertCircle, ArrowLeft, 
  Trash2, ChevronDown, Info, Activity, X, Send, Users, Phone, Check, Bell, Headphones, Eye,
  Stethoscope, Ban, CalendarPlus
} from "lucide-react";
import { getAuthHeaders } from "../services/receptionistService";
import Swal from "sweetalert2";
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

  // Load appointment details
  const fetchAppointment = async (apptId) => {
    if (!apptId || apptId === "-100" || apptId === "APT-2024-0510-0783") {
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
        setAppointment(data);
        setRescheduleDate(data.appointmentDate || "");
        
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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchApptId.trim()) return;
    fetchAppointment(searchApptId.trim());
  };

  // Reschedule submit action
  const handleReschedule = async () => {
    if (!appointment) return;

    const payload = {
      appointmentId: appointment.id,
      action: "RESCHEDULE",
      newDate: rescheduleDate,
      newTime: selectedSlot,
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
      appointmentId: appointment.id,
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

  const formatAppointmentId = (appt) => {
    if (!appt) return "";
    if (appt.id === -100 || appt.appointmentNo === 783) {
      return (
        <>
          APT-2024-<br />0510-0783
        </>
      );
    }
    const apptNoStr = appt.appointmentNo ? String(appt.appointmentNo).padStart(4, "0") : String(appt.id);
    return (
      <>
        APT-2024-<br />0510-{apptNoStr}
      </>
    );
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
    const patientName = appointment.patient?.name || "Patient";
    const docName = appointment.doctor?.name || "Doctor";
    const patientEmail = appointment.patient?.email || `${patientName.toLowerCase().replace(/\s+/g, ".")}@example.com`;
    
    let apptId = "";
    if (appointment.id === -100 || appointment.appointmentNo === 783) {
      apptId = "APT-2024-0510-0783";
    } else {
      const apptNoStr = appointment.appointmentNo ? String(appointment.appointmentNo).padStart(4, "0") : String(appointment.id);
      apptId = `APT-2024-0510-${apptNoStr}`;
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
      title: `<span style="font-family: 'Inter', sans-serif; font-size: 18px; font-weight: 700; color: #061E8A;">Notification Preview</span>`,
      html: `
        <div style="font-family: 'Inter', sans-serif; text-align: left; margin-top: 10px;">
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
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header Section */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">
            Appointment Reschedule / Cancel
          </h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px]">
            Search appointment, reschedule to a new slot or cancel and manage notifications.
          </p>
        </div>
      </div>

      {/* Search Appointment Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-sm mb-6">
        {/* Card Title Row */}
        <div className="flex items-center gap-2.5 mb-4">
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
                onChange={(e) => setSearchBy(e.target.value)}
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
            <label className="text-[12px] font-medium text-[#64748B] uppercase leading-4">ENTER APPOINTMENT ID</label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={searchApptId}
                onChange={(e) => setSearchApptId(e.target.value)}
                placeholder=""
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

          {/* Stacked Vertical Separator */}
          <div className="flex flex-col items-center justify-center text-[11px] text-[#94A3BB] leading-tight text-center px-1 h-[38px] self-end pb-0.5">
            <span>or</span>
            <span>Search</span>
            <span>by</span>
          </div>

          {/* Patient Name / Mobile */}
          <div className="flex-1 min-w-[200px] flex flex-col gap-1.5">
            <label className="text-[12px] font-medium text-[#64748B] uppercase leading-4">PATIENT NAME / MOBILE</label>
            <input
              type="text"
              value={searchNameMobile}
              onChange={(e) => setSearchNameMobile(e.target.value)}
              placeholder=""
              className="w-full border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] px-3 h-[38px] text-[13px] font-medium text-[#0F172A] outline-none"
            />
          </div>

          {/* Search Button */}
          <button
            type="submit"
            className="h-[50px] py-[10px] pl-[10px] pr-[12px] flex items-center justify-center gap-2 rounded-lg bg-[#061E8A] text-white hover:bg-[#05186f] transition-colors shadow-sm self-end"
          >
            <Search size={16} className="text-white" strokeWidth={2.5} />
            <div className="flex flex-col text-center text-[11px] font-bold leading-none">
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
        <div className="grid grid-cols-12 gap-6 items-start">
          {/* Left / Middle: Main panels */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            
            {/* Current Appointment Details Card */}
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
              {/* Card Title Row */}
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-[32px] h-[32px] bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0">
                  <Calendar size={16} className="text-[#061E8A]" strokeWidth={2.5} />
                </div>
                <span className="text-[16px] font-semibold text-[#334155] leading-6">Current Appointment Details</span>
              </div>

              <div className="flex flex-wrap gap-6 items-center">
                {/* Patient Profile info */}
                <div className="flex items-center gap-4 pr-6 border-r border-[#E2E8F0]">
                  <div className="w-[50px] h-[50px] rounded-full overflow-hidden bg-slate-100 flex-shrink-0">
                    <img 
                      src={patientAvatar} 
                      alt="avatar" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[16px] font-bold text-[#061E8A] leading-tight">
                        {appointment.patient?.name}
                      </span>
                      <div className="w-4 h-4 bg-[#3B82F6] rounded-full flex items-center justify-center flex-shrink-0">
                        <User size={10} className="text-white fill-white" />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#64748B] font-normal mt-1 leading-[16.5px]">
                      {appointment.patient?.patientId || `MRN: ${appointment.patient?.id}`} | {appointment.patient?.gender}, {appointment.patient?.age} Y
                    </p>
                    <p className="text-[11px] text-[#64748B] font-normal flex items-center gap-1 mt-0.5">
                      <Phone size={10} className="text-[#64748B]" /> {appointment.patient?.mobileNumber || "—"}
                    </p>
                  </div>
                </div>

                {/* Metadata detail grid */}
                <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">APPOINTMENT ID</span>
                    <span className="text-[14px] font-semibold text-[#334155] whitespace-pre-line leading-[20px] tracking-normal">
                      {formatAppointmentId(appointment)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">DOCTOR</span>
                    <span className="text-[14px] font-semibold text-[#334155] whitespace-pre-line leading-[20px] tracking-normal">
                      {formatDoctorName(appointment.doctor?.name)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">DEPARTMENT</span>
                    <span className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">{appointment.doctor?.specialization}</span>
                  </div>
                </div>
              </div>

              {/* Sub Row details */}
              <div className="mt-6 pt-4 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-8">
                  <div className="flex items-center gap-2.5">
                    <div className="w-[32px] h-[32px] rounded-lg bg-[#EFF6FF] flex items-center justify-center flex-shrink-0">
                      <img src={calendarCustomIcon} alt="Calendar" className="w-[16px] h-[16px] object-contain" />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">OLD DATE & TIME</p>
                      <p className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">
                        {formatDateFriendly(appointment.appointmentDate)} &nbsp;&nbsp;&nbsp;&nbsp; {formatTimeFriendly(appointment.appointmentTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-[32px] h-[32px] rounded-lg bg-[#EFF6FF] flex items-center justify-center text-[#061E8A] flex-shrink-0">
                      <Stethoscope size={16} strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-[10px] font-normal text-[#94A3B8] uppercase leading-[15px] tracking-normal">VISIT TYPE</p>
                      <p className="text-[14px] font-semibold text-[#334155] leading-[20px] tracking-normal">
                        {appointment.bookingType || "Follow-up"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-0.5">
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

                  {/* New Date & Doctor Availability Row */}
                  <div className="grid grid-cols-[200px_1fr] gap-4 mb-6">
                    {/* New Date */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal">New Date</label>
                      <div className="relative flex items-center">
                        <input
                          type={rescheduleDate ? "date" : "text"}
                          id="rescheduleDateInput"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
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

                    {/* Doctor Availability */}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal whitespace-nowrap">Doctor Availability</label>
                      <div className="flex items-center gap-2 h-[38px] whitespace-nowrap">
                        <span className="w-2 h-2 rounded-full bg-[#22C55E] flex-shrink-0" />
                        <span className="text-[12px] font-medium text-[#475569] leading-[16px]">Available</span>
                      </div>
                    </div>
                  </div>

                  {/* Select New Time Slot */}
                  <div className="flex flex-col gap-1.5 mb-6">
                    <label className="text-[12px] font-medium text-[#475569] leading-[16px] tracking-normal mb-1.5">Select New Time Slot</label>
                    <div className="grid grid-cols-4 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const isSelected = selectedSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`h-[46px] rounded-lg text-[12px] border transition flex items-center justify-center leading-tight px-1 ${
                              isSelected
                                ? "bg-[#EFF6FF] border-2 border-[#061E8A] text-[#061E8A] font-bold"
                                : "bg-white border-[#E2E8F0] text-[#64748B] font-medium hover:bg-slate-50"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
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
                  <div className="flex items-center justify-center gap-[6px] mt-2">
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" className="flex-shrink-0">
                      <circle cx="5.5" cy="5.5" r="4.5" stroke="#CBD5E1" strokeWidth="1" />
                      <path d="M3.5 5.5L4.83 6.83L7.5 4" stroke="#CBD5E1" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-[11px] text-[#64748B] font-normal leading-[16.5px] tracking-normal">
                      Patient will be notified after rescheduling.
                    </span>
                  </div>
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

                  {/* Notify Patient toggle */}
                  <div className="flex items-center justify-between px-1 mb-6">
                    <div>
                      <p className="text-[12px] font-semibold text-[#1E293B] leading-5">Notify Patient</p>
                      <p className="text-[11px] text-[#64748B] font-normal leading-4">Send SMS/Email notification to inform about cancellation.</p>
                    </div>
                    <div 
                      onClick={() => setNotifyPatient(!notifyPatient)}
                      className={`w-[44px] h-[24px] flex items-center rounded-full p-0.5 cursor-pointer transition flex-shrink-0 ${notifyPatient ? "bg-[#061E8A]" : "bg-gray-300"}`}
                    >
                      <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition duration-300 ${notifyPatient ? "translate-x-5" : ""}`} />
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
                  <div className="flex items-center justify-center gap-[6px] mt-2">
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" className="flex-shrink-0">
                      <circle cx="5.5" cy="5.5" r="4.5" stroke="#CBD5E1" strokeWidth="1" />
                      <path d="M3.5 5.5L4.83 6.83L7.5 4" stroke="#CBD5E1" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-[11px] text-[#64748B] font-normal leading-[16.5px] tracking-normal">
                      Patient will be notified after cancellation.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Send Notification Row */}
            {appointment && (
              <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-[40px] h-[40px] rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#061E8A] flex-shrink-0">
                    <Send size={18} />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-[#061E8A] leading-tight">Send Notification</p>
                    <p className="text-[11px] text-[#64748B] font-normal leading-[16.5px] mt-0.5">
                      Send SMS/Email notification about the <br /> updated appointment.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePreviewMessage}
                    className="h-[50px] px-5 border border-[#061E8A] text-[#061E8A] hover:bg-slate-50 bg-white rounded-lg font-semibold transition text-[14px] flex items-center justify-center gap-2"
                  >
                    <Eye size={16} strokeWidth={2.5} />
                    <div className="flex flex-col text-center text-[12px] font-semibold leading-[14px]">
                      <span>Preview</span>
                      <span>Message</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => Swal.fire("Sent!", "Notification broadcasted successfully.", "success")}
                    className="h-[50px] px-6 bg-[#061E8A] text-white hover:bg-[#05186f] rounded-lg font-semibold transition text-[14px] flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Send size={16} className="text-white" strokeWidth={2.5} />
                    <div className="flex flex-col text-center text-[12px] font-semibold leading-[14px]">
                      <span>Send</span>
                      <span>Notification</span>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar panels */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            
            {/* Timeline checklist card */}
            <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 shadow-sm">
              <h3 className="text-[16px] font-bold text-[#334155] mb-6">
                Appointment Activity
              </h3>

              <div className="relative">
                {/* Vertical line running behind circles */}
                <div className="absolute left-[10.5px] top-4 bottom-4 w-[1px] bg-[#F1F5F9] z-0" />

                <div className="space-y-[48px] relative z-10">
                  {/* Booked */}
                  <div className="relative flex gap-4">
                    <div className="w-[22px] h-[22px] rounded-full bg-[#22C55E] border-[4px] border-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center flex-shrink-0">
                      <Check size={10} className="text-white" strokeWidth={4} />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-bold text-[#334155]">Appointment Booked</span>
                      <p className="text-[11px] text-[#94A3B8] font-medium mt-0.5">06 May 2024, 02:15 PM</p>
                      <p className="text-[12px] text-[#64748B] font-medium mt-1 leading-normal">
                        Booked by Anjali Perera (Receptionist)
                      </p>
                    </div>
                  </div>

                  {/* Confirmed */}
                  <div className="relative flex gap-4">
                    <div className="w-[22px] h-[22px] rounded-full bg-[#22C55E] border-[4px] border-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center flex-shrink-0">
                      <Check size={10} className="text-white" strokeWidth={4} />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-bold text-[#334155]">Appointment Confirmed</span>
                      <p className="text-[11px] text-[#94A3B8] font-medium mt-0.5">06 May 2024, 02:16 PM</p>
                      <p className="text-[12px] text-[#64748B] font-medium mt-1 leading-normal">
                        SMS sent to patient
                      </p>
                    </div>
                  </div>

                  {/* Reminder Sent */}
                  <div className="relative flex gap-4">
                    <div className="w-[22px] h-[22px] rounded-full bg-[#3B82F6] border-[4px] border-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center flex-shrink-0">
                      <Bell size={10} className="text-white" strokeWidth={3} />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-bold text-[#334155]">Reminder Sent</span>
                      <p className="text-[11px] text-[#94A3B8] font-medium mt-0.5">08 May 2024, 09:00 AM</p>
                      <p className="text-[12px] text-[#64748B] font-medium mt-1 leading-normal">
                        Reminder sent via SMS
                      </p>
                    </div>
                  </div>

                  {/* Checked-In */}
                  <div className="relative flex gap-4 opacity-75">
                    <div className="w-[22px] h-[22px] rounded-full border-2 border-[#CBD5E1] bg-white flex-shrink-0" />
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-semibold text-[#334155]">Checked-In</span>
                      <p className="text-[12px] text-[#94A3B8] font-medium mt-0.5">Pending</p>
                    </div>
                  </div>

                  {/* Appointment Completed */}
                  <div className="relative flex gap-4 opacity-75">
                    <div className="w-[22px] h-[22px] rounded-full border-2 border-[#CBD5E1] bg-white flex-shrink-0" />
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-semibold text-[#334155]">Appointment Completed</span>
                      <p className="text-[12px] text-[#94A3B8] font-medium mt-0.5">Pending</p>
                    </div>
                  </div>

                  {/* Follow-up */}
                  <div className="relative flex gap-4 opacity-75">
                    <div className="w-[22px] h-[22px] rounded-full border-2 border-[#CBD5E1] bg-white flex-shrink-0" />
                    <div className="flex-1 pt-0.5">
                      <span className="text-[14px] font-semibold text-[#334155]">Follow-up / Next Appointment</span>
                      <p className="text-[12px] text-[#94A3B8] font-medium mt-0.5">Pending</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Need Help? Card */}
            <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-[12px] p-6 shadow-sm flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Info size={18} className="fill-[#061E8A] text-[#EFF6FF]" />
                <span className="text-[16px] font-bold text-[#334155]">Need Help?</span>
              </div>
              <p className="text-[12px] text-[#64748B] font-normal leading-[19.5px]">
                If you need any assistance, please contact the help desk.
              </p>
              <button
                type="button"
                className="w-full h-[50px] flex items-center justify-center gap-2 rounded-lg bg-white border border-[#E2E8F0] text-[#061E8A] hover:bg-slate-50 font-semibold transition text-[14px]"
              >
                <Headphones size={16} strokeWidth={2.5} />
                <span>Contact Support</span>
              </button>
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
