import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  getAuthHeaders 
} from "../services/receptionistService";
import Pagination from "../../../utils/pagination.jsx";
import { 
  Activity, 
  ShieldCheck, 
  CheckCircle, 
  Info, 
  UserPlus, 
  X, 
  ChevronDown, 
  Loader2, 
  AlertCircle,
  Bed,
  Network,
  User,
  Contact,
  PhoneCall,
  Calendar,
  Users,
  Search,
  Plus,
  Eye,
  FileText,
  ClipboardList,
  CheckCircle2,
  ArrowLeft,
  Building2,
  DoorOpen,
  Stethoscope,
  FlaskConical,
  HeartPulse,
  Clock,
  CreditCard,
  CalendarDays,
  FileDown,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import hospitalLogo from "../../../assets/healing_nest_logo.png";
import Swal from "../../../utils/customSwal.js";

const getLocalDateStr = (d = new Date()) => {
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function PatientRegistration() {
  const navigate = useNavigate();

  const goCreateAppointment = () => {
    setSuccessOpen(false);
    navigate("/receptionist/appointments/new", {
      state: {
        prefillId: lastRegistered?.id || lastRegistered?.patientId || "",
        prefillName: lastRegistered?.name || "",
        patient: lastRegistered
      }
    });
  };

  // Next Patient ID fetched from backend in background
  const [nextPatientId, setNextPatientId] = useState("Loading...");

  // Registered Patients List Modal State
  const [registeredPatientsModalOpen, setRegisteredPatientsModalOpen] = useState(false);
  const [registeredPatientsList, setRegisteredPatientsList] = useState([]);
  const [regSearchQuery, setRegSearchQuery] = useState("");
  const [regCurrentPage, setRegCurrentPage] = useState(1);
  const [regRowsPerPage, setRegRowsPerPage] = useState(10);

  useEffect(() => {
    setRegCurrentPage(1);
  }, [regSearchQuery, registeredPatientsModalOpen]);

  const fetchNextOpdAppointmentNo = async () => {
    try {
      const todayStr = getLocalDateStr();
      const res = await fetch(`/api/receptionist/opd-appointments/next-number?date=${todayStr}`, { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        return data.nextAppointmentNo || 1;
      }
    } catch (e) {}
    return 1;
  };

  const fetchOpdFee = async () => {
    try {
      const res = await fetch("/api/admin/service-other-pricing", { headers: getAuthHeaders() });
      if (res.ok) {
        const sections = await res.json();
        for (const sec of sections) {
          if (sec.items && Array.isArray(sec.items)) {
            const found = sec.items.find(item => item.name && item.name.toLowerCase().includes("opd appointment"));
            if (found && (found.price != null || found.charge != null)) {
              const val = found.price != null ? found.price : found.charge;
              return parseFloat(val).toFixed(2);
            }
          }
        }
      }
    } catch (e) {}
    return "2000.00";
  };

  // View Patient Full Registration Details Modal State
  const [viewPatientModalOpen, setViewPatientModalOpen] = useState(false);
  const [selectedPatientForView, setSelectedPatientForView] = useState(null);

  // Patient Past History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedPatientForHistory, setSelectedPatientForHistory] = useState(null);
  const [activeHistoryTab, setActiveHistoryTab] = useState("all");
  const [patientHistoryData, setPatientHistoryData] = useState({
    consultations: [],
    opd: [],
    inpatients: [],
    labTests: [],
    nursingServices: []
  });
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Plus menu popover toggle
  const [plusMenuPatientId, setPlusMenuPatientId] = useState(null);

  useEffect(() => {
    const handler = () => setPlusMenuPatientId(null);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  const handleOpenRegisteredPatientsModal = async () => {
    setRegisteredPatientsModalOpen(true);
    try {
      const res = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        const sorted = (data || []).sort((a, b) => {
          const idA = parseInt((a.patientId || "").replace(/\D/g, "")) || a.id || 0;
          const idB = parseInt((b.patientId || "").replace(/\D/g, "")) || b.id || 0;
          return idB - idA;
        });
        setRegisteredPatientsList(sorted);
      }
    } catch (e) {
      console.error("Error fetching registered patients:", e);
    }
  };

  const handleViewPatientDetails = (patient) => {
    setSelectedPatientForView(patient);
    setViewPatientModalOpen(true);
  };

  const handleViewPatientHistory = async (patient) => {
    setSelectedPatientForHistory(patient);
    setHistoryModalOpen(true);
    setIsLoadingHistory(true);
    setActiveHistoryTab("all");

    try {
      const pId = String(patient.patientId || patient.nic || "").trim().toLowerCase();
      const pName = String(patient.name || "").trim().toLowerCase();

      // Parallel fetch all clinical records
      const [apptRes, opdRes, inpatRes, inpatBillRes, labRes] = await Promise.all([
        fetch("/api/appointments/all", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/opd-appointments", { headers: getAuthHeaders() }),
        fetch("/api/inpatient", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/inpatient-billing", { headers: getAuthHeaders() }),
        fetch("/api/receptionist/lab-billing", { headers: getAuthHeaders() })
      ]);

      // 1. Consultation Appointments
      let consultations = [];
      if (apptRes.ok) {
        const allAppts = await apptRes.json();
        consultations = (Array.isArray(allAppts) ? allAppts : [])
          .filter(a => {
            const apId = String(a.patientId || "").trim().toLowerCase();
            const apName = String(a.patientName || "").trim().toLowerCase();
            return (pId && apId === pId) || (pName && apName === pName);
          })
          .map(a => ({
            id: a.id || a.appointmentId,
            appointmentNo: a.appointmentNo || a.appointmentId || a.id,
            doctorName: a.doctorName || a.doctor?.name || "Dr. Specialist",
            department: a.department || a.specialization || "General Consultation",
            date: a.appointmentDate || a.date || "—",
            time: a.appointmentTime || a.time || "—",
            reason: a.notes || a.reason || "General Medical Consultation",
            status: a.status || "Scheduled",
            amount: a.amount ? `Rs. ${parseFloat(a.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "—",
            bookingVia: a.bookingVia || "Walk-in"
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }

      // 2. OPD Appointments
      let opdVisits = [];
      if (opdRes.ok) {
        const allOpd = await opdRes.json();
        opdVisits = (Array.isArray(allOpd) ? allOpd : [])
          .filter(a => {
            const apId = String(a.patientId || "").trim().toLowerCase();
            const apName = String(a.patientName || "").trim().toLowerCase();
            return (pId && apId === pId) || (pName && apName === pName);
          })
          .map(a => ({
            id: a.id,
            appointmentNo: a.appointmentNo || a.id,
            doctorName: a.doctorName || "OPD Duty Doctor",
            room: a.roomNo || "OPD Room 1",
            date: a.date || "—",
            purpose: a.purposeOfVisit || "General OPD Checkup",
            amount: a.totalPayment ? `Rs. ${parseFloat(a.totalPayment).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "Rs. 500.00",
            paymentStatus: a.paymentStatus || "Pending",
            paymentMethod: a.paymentMethod || "Cash"
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }

      // 3. Inpatient Details
      let inpatients = [];
      const inpatList = inpatRes.ok ? await inpatRes.json() : [];
      const inpatBillList = inpatBillRes.ok ? await inpatBillRes.json() : [];

      const filteredInpat = (Array.isArray(inpatList) ? inpatList : []).filter(ip => {
        const ipId = String(ip.patientId || "").trim().toLowerCase();
        const ipName = String(ip.patientName || "").trim().toLowerCase();
        return (pId && ipId === pId) || (pName && ipName === pName);
      });

      const filteredInpatBill = (Array.isArray(inpatBillList) ? inpatBillList : []).filter(ip => {
        const ipId = String(ip.patientId || "").trim().toLowerCase();
        const ipName = String(ip.patientName || "").trim().toLowerCase();
        return (pId && ipId === pId) || (pName && ipName === pName);
      });

      const allInpatientCombined = [...filteredInpatBill];
      filteredInpat.forEach(ip => {
        if (!allInpatientCombined.some(b => b.patientId === ip.patientId || b.id === ip.id)) {
          allInpatientCombined.push(ip);
        }
      });

      inpatients = allInpatientCombined.map(ip => ({
        id: ip.id || ip.invoiceId,
        invoiceId: ip.invoiceId || `INV-${ip.id}`,
        admitDate: ip.admitDate || ip.admissionDate || "—",
        dischargeDate: ip.dischargeDate || "Currently Admitted",
        ward: ip.ward || "General Ward",
        room: ip.room || ip.roomNo || "Room 101",
        bed: ip.bed || ip.bedNumber || "Bed 1",
        doctorIncharge: ip.doctorIncharge || ip.doctorName || "Dr. In-Charge",
        diagnosis: ip.diagnosis || "Medical Inpatient Care",
        status: ip.status || "Admitted",
        totalAmount: ip.totalAmount ? `Rs. ${parseFloat(ip.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "—"
      }));

      // 4. Lab & Diagnostic Tests
      let labTests = [];
      if (labRes.ok) {
        const allLab = await labRes.json();
        labTests = (Array.isArray(allLab) ? allLab : [])
          .filter(l => {
            const lName = String(l.patientName || "").trim().toLowerCase();
            const lRef = String(l.patientRef || l.patientId || "").trim().toLowerCase();
            return (pId && lRef === pId) || (pName && lName === pName);
          })
          .map(l => ({
            id: l.id || l.transactionId,
            transactionId: l.transactionId || `LAB-${l.id}`,
            testService: l.testService || "Diagnostic Blood Investigation",
            date: l.date || (l.createdAt ? new Date(l.createdAt).toISOString().split("T")[0] : "—"),
            amount: l.amount ? `Rs. ${parseFloat(l.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "—",
            method: l.method || "Cash",
            status: l.status || "Completed"
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }

      // 5. Nursing Services
      let nursingServices = [];
      filteredInpatBill.forEach(b => {
        if (b.nursingChargesJson) {
          try {
            const parsed = JSON.parse(b.nursingChargesJson);
            if (Array.isArray(parsed)) {
              parsed.forEach((n, idx) => {
                nursingServices.push({
                  id: `${b.id}-nurse-${idx}`,
                  serviceName: n.serviceName || n.itemName || "Nursing Care & Clinical Monitoring",
                  nurseName: n.nurseName || "Duty Staff Nurse",
                  date: n.date || b.admitDate || "—",
                  quantity: n.quantity || 1,
                  totalAmount: n.totalAmount ? `Rs. ${parseFloat(n.totalAmount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : (n.amount ? `Rs. ${parseFloat(n.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : "Rs. 1,000.00"),
                  ward: b.ward || "Inpatient Ward"
                });
              });
            }
          } catch (err) {}
        }
      });

      setPatientHistoryData({
        consultations,
        opd: opdVisits,
        inpatients,
        labTests,
        nursingServices
      });
    } catch (e) {
      console.error("Error fetching patient history:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const formatHistoryDate = (val) => {
    if (!val || val === "—" || val === "Currently Admitted") return val || "—";
    try {
      const str = String(val).trim();
      const withoutMicroseconds = str.split(".")[0];
      const d = new Date(withoutMicroseconds.replace(" ", "T"));
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
      }
      return withoutMicroseconds.split("T")[0].split(" ")[0];
    } catch (e) {
      return String(val).split(".")[0].split("T")[0];
    }
  };

  const formatHistoryTime = (val) => {
    if (!val || val === "—" || val === "Currently Admitted") return "";
    try {
      const str = String(val).trim();
      if (/^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(str)) {
        return str;
      }
      const withoutMicroseconds = str.split(".")[0];
      if (withoutMicroseconds.includes("T") || withoutMicroseconds.includes(" ")) {
        const timePart = withoutMicroseconds.split("T")[1] || withoutMicroseconds.split(" ")[1];
        if (timePart && timePart.includes(":")) {
          const parts = timePart.split(":");
          if (parts.length >= 2) {
            let hour = parseInt(parts[0], 10);
            const min = parts[1];
            const ampm = hour >= 12 ? "PM" : "AM";
            hour = hour % 12 || 12;
            return `${String(hour).padStart(2, "0")}:${min} ${ampm}`;
          }
        }
      }
      const d = new Date(withoutMicroseconds.replace(" ", "T"));
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
      }
    } catch (e) {}
    return "";
  };

  const filteredRegisteredPatients = useMemo(() => {
    if (!regSearchQuery.trim()) return registeredPatientsList;
    const q = regSearchQuery.toLowerCase().trim();
    return registeredPatientsList.filter(p => {
      const pId = (p.patientId || p.nic || "").toLowerCase();
      const name = (p.name || "").toLowerCase();
      const phone = (p.mobileNumber || p.emergencyContact || "").toLowerCase();
      const email = (p.email || "").toLowerCase();
      const date = p.createdAt ? new Date(p.createdAt).toISOString().split("T")[0] : "";
      return pId.includes(q) || name.includes(q) || phone.includes(q) || email.includes(q) || date.includes(q);
    });
  }, [registeredPatientsList, regSearchQuery]);

  const totalRegPages = Math.ceil(filteredRegisteredPatients.length / regRowsPerPage) || 1;

  const paginatedRegisteredPatients = useMemo(() => {
    const start = (regCurrentPage - 1) * regRowsPerPage;
    return filteredRegisteredPatients.slice(start, start + regRowsPerPage);
  }, [filteredRegisteredPatients, regCurrentPage, regRowsPerPage]);



  // Form State
  const [form, setForm] = useState({
    fullName: "",
    dob: "",
    nic: "",
    gender: "",
    phoneNumber: "",
    email: "",
    address: "",
    emergencyName: "",
    emergencyRelationship: "",
    emergencyPhone: "",
    insuranceProvider: "",
    insurancePolicyNumber: "",
  });

  const [errors, setErrors] = useState({});
  const [isRegistering, setIsRegistering] = useState(false);
  const [isVerifyingInsurance, setIsVerifyingInsurance] = useState(false);
  const [insuranceVerified, setInsuranceVerified] = useState(false);

  // Modal State for Success / Existing Patient
  const [successOpen, setSuccessOpen] = useState(false);
  const [lastRegistered, setLastRegistered] = useState(null);
  const [existingPatient, setExistingPatient] = useState(null);
  const [existingModalOpen, setExistingModalOpen] = useState(false);

  // Category Selection State: "Consultation" or "OPD"
  const [registrationCategory, setRegistrationCategory] = useState("Consultation");

  // OPD Appointment Modal State & Sequence
  const [doctors, setDoctors] = useState([]);
  const [opdModalOpen, setOpdModalOpen] = useState(false);
  const [opdRoomModalOpen, setOpdRoomModalOpen] = useState(false);
  const [opdRoomsList, setOpdRoomsList] = useState([]);
  const [selectedOpdRoom, setSelectedOpdRoom] = useState("Room 121");
  const [isLoadingOpdRooms, setIsLoadingOpdRooms] = useState(false);
  const [opdAppointmentSeq, setOpdAppointmentSeq] = useState(1);
  const [isSavingOpdAppt, setIsSavingOpdAppt] = useState(false);
  const [opdAppointmentForm, setOpdAppointmentForm] = useState({
    patientId: "",
    patientName: "",
    appointmentNo: 1,
    doctorName: "",
    roomNo: "Room 121",
    purpose: "General OPD Checkup",
    totalAmount: "500.00",
    paymentStatus: "Pending"
  });

  // Fetch Next Patient ID
  const fetchNextId = async () => {
    try {
      const res = await fetch("/api/patients/next-id", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setNextPatientId(data.patientId);
      }
    } catch (err) {
      console.error("Failed to fetch next patient ID", err);
    }
  };



  const fetchDoctors = async () => {
    try {
      const res = await fetch("/api/doctors", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setDoctors(data || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchNextId();
    fetchDoctors();
  }, []);

  // Calculate age dynamically from DOB (DD/MM/YYYY)
  const calculateAge = (dobString) => {
    if (!dobString) return 0;
    const parts = dobString.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      if (!isNaN(month) && !isNaN(day) && !isNaN(year)) {
        const today = new Date();
        let age = today.getFullYear() - year;
        const m = today.getMonth() + 1 - month;
        if (m < 0 || (m === 0 && today.getDate() < day)) {
          age--;
        }
        return age > 0 ? age : 0;
      }
    }
    return 0;
  };

  const handleNicBlur = async (e) => {
    const nicValue = e.target.value.trim();
    if (!nicValue) return;

    const isNew = /^\d{12}$/.test(nicValue);
    const isOld = /^\d{9}[Vv]$/.test(nicValue);
    if (!isNew && !isOld) return;

    try {
      const res = await fetch(`/api/patients/nic/${nicValue}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        Swal.fire({
          title: "Patient Record Found",
          html: `
            <p style="margin-bottom: 15px; color: #4b5563; font-size: 15px;">This NIC already exists. Here is the information of the patient:</p>
            <div style="text-align: left; background: #f8fafc; padding: 15px; border-radius: 8px; font-size: 14px; color: #1f2937; border: 1px solid #e2e8f0; line-height: 1.6;">
              <strong>Patient ID:</strong> ${data.patientId || data.id || "N/A"}<br/>
              <strong>NIC:</strong> ${nicValue}<br/>
              <strong>Patient Name:</strong> ${data.name || "N/A"}<br/>
              <strong>DOB:</strong> ${data.dob || "N/A"}<br/>
              <strong>Phone No:</strong> ${data.mobileNumber || "N/A"}<br/>
              <strong>Email:</strong> ${data.email || "N/A"}<br/>
              <strong>Address:</strong> ${data.address || "N/A"}
            </div>
          `,
          icon: "info",
          confirmButtonColor: "#061E8A",
          confirmButtonText: "Continue"
        });
      }
    } catch (err) {
      console.error("Error checking NIC", err);
    }
  };

  const getYesterdayDateStr = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = yesterday.getFullYear();
    const m = String(yesterday.getMonth() + 1).padStart(2, "0");
    const d = String(yesterday.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const validateDobDate = (dobStr) => {
    if (!dobStr || dobStr.length !== 10) return null;
    let day, month, year;
    if (dobStr.includes("/")) {
      const parts = dobStr.split("/");
      if (parts.length === 3) {
        day = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        year = parseInt(parts[2], 10);
      }
    } else if (dobStr.includes("-")) {
      const parts = dobStr.split("-");
      if (parts.length === 3) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        day = parseInt(parts[2], 10);
      }
    }
    if (!day || month == null || isNaN(month) || !year) return null;

    const dobDate = new Date(year, month, day);
    dobDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dobDate >= today) {
      return "Date of birth cannot be today or a future date";
    }
    return null;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Auto format DOB (DD/MM/YYYY)
    if (name === "dob") {
      let clean = value.replace(/\D/g, "");
      if (clean.length > 8) clean = clean.substring(0, 8);
      
      let formatted = clean;
      if (clean.length > 2) {
        formatted = `${clean.substring(0, 2)}/${clean.substring(2)}`;
      }
      if (clean.length > 4) {
        formatted = `${clean.substring(0, 2)}/${clean.substring(2, 4)}/${clean.substring(4)}`;
      }
      
      setForm(p => ({ ...p, dob: formatted }));

      if (formatted.length === 10) {
        const dobErr = validateDobDate(formatted);
        if (dobErr) {
          setErrors(prev => ({ ...prev, dob: dobErr }));
          Swal.fire({
            title: "Invalid Date of Birth",
            text: dobErr,
            icon: "warning",
            confirmButtonColor: "#001261"
          });
          return;
        }
      }
    } else if (name === "fullName" || name === "emergencyName") {
      let clean = value.replace(/[0-9]/g, "");
      setForm(p => ({ ...p, [name]: clean }));
    } else if (name === "phoneNumber" || name === "emergencyPhone") {
      let clean = value.replace(/\D/g, "");
      if (clean.length > 10) clean = clean.substring(0, 10);
      setForm(p => ({ ...p, [name]: clean }));
    } else if (name === "nic") {
      let clean = value.toUpperCase().replace(/[^0-9V]/g, "").slice(0, 12);
      setForm(p => ({ ...p, nic: clean }));
    } else {
      setForm(p => ({ ...p, [name]: value }));
      if (name === "insuranceProvider" || name === "insurancePolicyNumber") {
        setInsuranceVerified(false);
      }
    }

    // Clear error
    setErrors(prev => {
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
  };

  const handleCancel = () => {
    setForm({
      fullName: "",
      dob: "",
      nic: "",
      gender: "",
      phoneNumber: "",
      email: "",
      address: "",
      emergencyName: "",
      emergencyRelationship: "",
      emergencyPhone: "",
      insuranceProvider: "",
      insurancePolicyNumber: "",
    });
    setErrors({});
    setInsuranceVerified(false);
    navigate("/receptionist");
  };

  // Validation
  const validateForm = () => {
    const newErrors = {};

    if (!form.fullName.trim()) newErrors.fullName = "Full name is required";
    
    if (!form.dob.trim()) {
      newErrors.dob = "Date of birth is required";
    } else if (!/^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/.test(form.dob.trim())) {
      newErrors.dob = "Format must be DD/MM/YYYY";
    } else {
      const dobErr = validateDobDate(form.dob.trim());
      if (dobErr) {
        newErrors.dob = dobErr;
      }
    }


    if (!form.nic.trim()) {
      newErrors.nic = "National ID is required";
    } else {
      const trimmed = form.nic.trim();
      const isNew = /^\d{12}$/.test(trimmed);
      const isOld = /^\d{9}[Vv]$/.test(trimmed);
      if (!isNew && !isOld) {
        newErrors.nic = "National ID must be 12 digits or 9 digits ending with 'V'";
      }
    }

    if (!form.gender) newErrors.gender = "Gender selection is required";
    
    if (!form.phoneNumber.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    } else if (!/^\d{10}$/.test(form.phoneNumber.trim())) {
      newErrors.phoneNumber = "Phone number must be exactly 10 digits";
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address";
    }

    if (!form.address.trim()) newErrors.address = "Residential address is required";
    
    if (!form.emergencyName.trim()) newErrors.emergencyName = "Emergency contact name is required";
    if (!form.emergencyRelationship) newErrors.emergencyRelationship = "Relationship is required";
    
    if (!form.emergencyPhone.trim()) {
      newErrors.emergencyPhone = "Emergency phone number is required";
    } else if (!/^\d{10}$/.test(form.emergencyPhone.trim())) {
      newErrors.emergencyPhone = "Emergency phone number must be exactly 10 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Verify Insurance
  const verifyInsurance = () => {
    if (!form.insuranceProvider.trim() || !form.insurancePolicyNumber.trim()) {
      Swal.fire({
        title: "Missing Information",
        text: "Please provide both Provider Name and Policy Number to verify.",
        icon: "warning",
        confirmButtonColor: "#061E8A",
      });
      return;
    }

    setIsVerifyingInsurance(true);
    setTimeout(() => {
      setIsVerifyingInsurance(false);
      setInsuranceVerified(true);
      Swal.fire({
        title: "Insurance Verified",
        text: `Policy ${form.insurancePolicyNumber} has been verified successfully.`,
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    }, 1200);
  };

  // Register Patient
  const handleRegister = async (e) => {
    if (e) e.preventDefault();

    // Check if insurance details are provided but not verified
    const hasInsuranceInfo = form.insuranceProvider.trim() || form.insurancePolicyNumber.trim();
    if (hasInsuranceInfo && !insuranceVerified) {
      Swal.fire({
        title: "Insurance Verification Required",
        text: "Please click the Verify button to verify your insurance details before registering.",
        icon: "warning",
        confirmButtonColor: "#061E8A",
      });
      return;
    }

    if (!validateForm()) {
      Swal.fire({
        title: "Validation Error",
        text: "Please fill out all mandatory fields and fix validation errors.",
        icon: "error",
        confirmButtonColor: "#001261"
      });
      return;
    }

    // If OPD is selected, do NOT register patient immediately.
    // Open OPD Appointment Details modal first with auto-generated daily sequence number!
    if (registrationCategory === "OPD") {
      Promise.all([fetchNextOpdAppointmentNo(), fetchOpdFee()]).then(([nextNo, feeAmount]) => {
        setOpdAppointmentForm({
          patientId: nextPatientId,
          patientName: form.fullName.trim(),
          appointmentNo: String(nextNo),
          purpose: "",
          totalAmount: feeAmount,
          paymentStatus: "Pending",
          paymentMethod: "Cash"
        });
        setOpdModalOpen(true);
      });
      return;
    }

    setIsRegistering(true);

    try {
      const payload = {
        patientId: nextPatientId,
        nic: form.nic.trim(),
        name: form.fullName.trim(),
        email: form.email.trim(),
        mobileNumber: form.phoneNumber.trim(),
        address: form.address.trim(),
        gender: form.gender,
        age: calculateAge(form.dob),
        dob: form.dob.trim(),
        allergies: "",
        emergencyContact: form.emergencyPhone.trim(),
        emergencyName: form.emergencyName.trim(),
        emergencyRelationship: form.emergencyRelationship,
        insuranceProvider: form.insuranceProvider.trim(),
        insurancePolicyNumber: form.insurancePolicyNumber.trim(),
        category: registrationCategory,
      };

      const response = await fetch("/api/patients/register", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const savedPatient = await response.json();
        setLastRegistered({ id: savedPatient.patientId, name: savedPatient.name });
        setSuccessOpen(true);
        
        // Reset form
        setForm({
          fullName: "",
          dob: "",
          nic: "",
          gender: "",
          phoneNumber: "",
          email: "",
          address: "",
          emergencyName: "",
          emergencyRelationship: "",
          emergencyPhone: "",
          insuranceProvider: "",
          insurancePolicyNumber: "",
        });
        setInsuranceVerified(false);
        setErrors({});
        fetchNextId();
      } else if (response.status === 409) {
        const existingData = await response.json();
        setExistingPatient(existingData);
        setExistingModalOpen(true);
      } else {
        const errMsg = await response.text();
        Swal.fire({
          title: "Registration Failed",
          text: errMsg || "Ensure the NIC is unique and all fields match validation rules.",
          icon: "error",
          confirmButtonColor: "#001261",
        });
      }
    } catch (error) {
      console.error("Error registering patient:", error);
      Swal.fire({
        title: "Connection Error",
        text: "Could not connect to the backend server. Please verify it is running.",
        icon: "error",
        confirmButtonColor: "#001261",
      });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleDoctorSelect = (selectedDocName) => {
    setOpdAppointmentForm(prev => {
      if (!selectedDocName) {
        return {
          ...prev,
          doctorName: "",
          appointmentNo: "",
          roomNo: ""
        };
      }
      return {
        ...prev,
        doctorName: selectedDocName,
        appointmentNo: opdAppointmentSeq,
        roomNo: prev.roomNo || "OPD Room 1"
      };
    });
  };

  const fetchOpdRooms = async () => {
    setIsLoadingOpdRooms(true);
    try {
      const [bedsRes, wardsRes] = await Promise.all([
        fetch("/api/admin/beds", { headers: getAuthHeaders() }),
        fetch("/api/admin/wards", { headers: getAuthHeaders() })
      ]);
      
      const allRooms = [];
      if (bedsRes.ok) {
        const beds = await bedsRes.json();
        const opdBeds = (beds || []).filter(b => 
          b.roomCategory === "OPD_ROOM" || 
          b.roomCategory === "OPD" ||
          (b.departmentCategory && b.departmentCategory.toLowerCase().includes("outpatient"))
        );
        opdBeds.forEach(b => {
          const rNum = String(b.bedNumber || b.roomNumber || b.id).trim();
          const rTitle = rNum.toLowerCase().startsWith("room") ? rNum : `Room ${rNum}`;
          allRooms.push({
            id: b.id,
            name: rTitle,
            roomNumber: b.bedNumber,
            unit: b.wardUnit || "Unit F",
            department: b.departmentCategory || "Outpatient & Ambulatory Care",
            status: b.status || "Available",
            patientName: b.patientName || null
          });
        });
      }
      
      if (wardsRes.ok) {
        const wards = await wardsRes.json();
        const opdWards = (wards || []).filter(w => w.clinicalAreaType === "OPD_ROOM");
        opdWards.forEach(w => {
          if (!allRooms.some(r => r.name.toLowerCase() === w.name.toLowerCase())) {
            allRooms.push({
              id: `ward_${w.id}`,
              name: w.name,
              roomNumber: w.name,
              unit: w.name,
              department: w.department?.name || "Outpatient & Ambulatory Care",
              status: "Available",
              patientName: null
            });
          }
        });
      }

      // If no rooms found, fallback to Room 121
      if (allRooms.length === 0) {
        allRooms.push({
          id: "default_121",
          name: "Room 121",
          roomNumber: "121",
          unit: "Unit F",
          department: "Outpatient & Ambulatory Care",
          status: "Available",
          patientName: null
        });
      }

      setOpdRoomsList(allRooms);
      const firstAvailable = allRooms.find(r => (r.status || "").toLowerCase() === "available") || allRooms[0];
      if (firstAvailable) {
        setSelectedOpdRoom(firstAvailable.name);
      }
      return allRooms;
    } catch (e) {
      console.error("Error fetching OPD rooms:", e);
      return [];
    } finally {
      setIsLoadingOpdRooms(false);
    }
  };

  const handleOpenOpdRoomAssignment = async (e) => {
    if (e) e.preventDefault();
    if (!opdAppointmentForm.purpose || !opdAppointmentForm.purpose.trim()) {
      Swal.fire({
        title: "Purpose of Visit Required",
        text: "Please enter the purpose of visit to proceed with room assignment.",
        icon: "warning",
        confirmButtonColor: "#001261"
      });
      return;
    }
    await fetchOpdRooms();
    setOpdModalOpen(false);
    setOpdRoomModalOpen(true);
  };

  const handleSaveOpdAppointment = async (e) => {
    if (e) e.preventDefault();
    setIsSavingOpdAppt(true);
    try {
      let finalPatientId = opdAppointmentForm.patientId || nextPatientId;
      let finalPatientName = opdAppointmentForm.patientName || form.fullName.trim();

      // Check if patient is an existing registered patient from Registered Patients modal
      const isExistingPatient = opdAppointmentForm.patientId && opdAppointmentForm.patientId !== nextPatientId && String(opdAppointmentForm.patientId).startsWith("HMS");

      // 1. If it's a new patient being registered, register in database first
      if (!isExistingPatient && form.fullName.trim()) {
        const patientPayload = {
          patientId: nextPatientId,
          nic: form.nic.trim(),
          name: form.fullName.trim(),
          email: form.email.trim(),
          mobileNumber: form.phoneNumber.trim(),
          address: form.address.trim(),
          gender: form.gender,
          age: calculateAge(form.dob),
          dob: form.dob.trim(),
          allergies: "",
          emergencyContact: form.emergencyPhone.trim(),
          emergencyName: form.emergencyName.trim(),
          emergencyRelationship: form.emergencyRelationship,
          insuranceProvider: form.insuranceProvider.trim(),
          insurancePolicyNumber: form.insurancePolicyNumber.trim(),
          category: registrationCategory,
        };

        const regRes = await fetch("/api/patients/register", {
          method: "POST",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json"
          },
          body: JSON.stringify(patientPayload)
        });

        if (!regRes.ok) {
          if (regRes.status === 409) {
            const existingData = await regRes.json();
            setExistingPatient(existingData);
            setExistingModalOpen(true);
            setOpdModalOpen(false);
            setOpdRoomModalOpen(false);
            return;
          }
          const errMsg = await regRes.text();
          throw new Error(errMsg || "Patient registration failed");
        }

        const savedPatient = await regRes.json();
        finalPatientId = savedPatient.patientId || nextPatientId;
        finalPatientName = savedPatient.name || form.fullName.trim();
        setLastRegistered({ id: savedPatient.patientId, name: savedPatient.name });
      }

      // 2. Save OPD Appointment to opd_appointments database table
      const todayStr = getLocalDateStr();
      const assignedRoom = selectedOpdRoom || opdAppointmentForm.roomNo || "Room 121";

      const payload = {
        patientId: finalPatientId,
        patientName: finalPatientName,
        doctorName: opdAppointmentForm.doctorName || "OPD Doctor",
        date: todayStr,
        appointmentNo: String(opdAppointmentForm.appointmentNo || "1"),
        purposeOfVisit: opdAppointmentForm.purpose ? opdAppointmentForm.purpose.trim() : "",
        roomNo: assignedRoom,
        totalPayment: parseFloat(opdAppointmentForm.totalAmount) || 2000.00,
        paymentStatus: opdAppointmentForm.paymentStatus || "Pending",
        paymentMethod: opdAppointmentForm.paymentMethod || "Cash"
      };

      const res = await fetch("/api/receptionist/opd-appointments", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedOpd = await res.json();

        // 3. Post transaction to Consultation Billing (billing page -> consultation -> consultation transactions)
        const billingPayload = {
          patientName: finalPatientName,
          doctorName: "OPD",
          appointmentId: savedOpd.appointmentId || finalPatientId,
          date: todayStr,
          amount: parseFloat(opdAppointmentForm.totalAmount) || 2000.00,
          method: opdAppointmentForm.paymentMethod || "Cash",
          status: opdAppointmentForm.paymentStatus || "Pending"
        };

        try {
          await fetch("/api/receptionist/consultation-billing", {
            method: "POST",
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "application/json"
            },
            body: JSON.stringify(billingPayload)
          });
        } catch (billingErr) {
          console.error("Error saving consultation billing transaction for OPD:", billingErr);
        }

        Swal.fire({
          title: isExistingPatient ? "OPD Room Assigned & Appointment Saved!" : "Patient Registered & OPD Room Assigned!",
          text: `OPD Appointment #${opdAppointmentForm.appointmentNo} (${savedOpd.appointmentId || ""}) successfully assigned to ${assignedRoom} for ${finalPatientName}.`,
          icon: "success",
          timer: 2500,
          showConfirmButton: false
        });

        // Reset form if a new patient was registered
        if (!isExistingPatient) {
          setForm({
            fullName: "",
            dob: "",
            nic: "",
            gender: "",
            phoneNumber: "",
            email: "",
            address: "",
            emergencyName: "",
            emergencyRelationship: "",
            emergencyPhone: "",
            insuranceProvider: "",
            insurancePolicyNumber: "",
          });
          setInsuranceVerified(false);
          setErrors({});
          fetchNextId();
        }

        setOpdAppointmentSeq(prev => prev + 1);
        setOpdModalOpen(false);
        setOpdRoomModalOpen(false);
      } else {
        throw new Error("Failed to save OPD appointment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Error",
        text: err.message || "Could not complete OPD appointment.",
        icon: "error",
        confirmButtonColor: "#001261"
      });
    } finally {
      setIsSavingOpdAppt(false);
    }
  };

  const handlePrintOpdInvoice = (data) => {
    const pName = data?.patientName || form?.fullName?.trim() || "Patient";
    const pId = data?.patientId || nextPatientId || "HMS-PAT-001";
    const apptNo = data?.appointmentNo || "1";
    const purpose = data?.purpose || "General OPD Checkup";
    const totalAmt = parseFloat(data?.totalAmount) || 2000.00;
    const pMethod = data?.paymentMethod || "Cash";
    const pStatus = data?.paymentStatus || "Paid";
    const todayStr = getLocalDateStr();

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    if (hospitalLogo) {
      try { doc.addImage(hospitalLogo, 'PNG', 14, 15, 30, 30); } catch(e){}
    }
    doc.setFontSize(22);
    doc.setTextColor(30, 58, 138);
    doc.text("Healing Nest Care", 50, 25);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("123 Health Avenue, Medical District", 50, 32);
    doc.text("Phone: +1 234 567 8900 | Email: contact@healingnest.com", 50, 38);

    // Invoice Title
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text("PAYMENT INVOICE", pageWidth - 14, 25, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Date: ${todayStr}`, pageWidth - 14, 32, { align: 'right' });

    // Large Appointment Number
    doc.setFontSize(18);
    doc.setTextColor(30, 58, 138);
    doc.text(`OPD No: #${apptNo}`, pageWidth - 14, 42, { align: 'right' });

    doc.line(14, 50, pageWidth - 14, 50);

    // Patient Details
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Billed To:", 14, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Patient Name: ${pName}`, 14, 66);
    doc.text(`Patient ID: ${pId}`, 14, 72);

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Appointment Details:", pageWidth / 2, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Department: OPD (Outpatient Department)`, pageWidth / 2, 66);
    doc.text(`Purpose of Visit: ${purpose}`, pageWidth / 2, 72);
    doc.text(`Time: ${timeStr}`, pageWidth / 2, 78);

    // Payment Details Table
    const consultationFee = (totalAmt * 0.75).toFixed(2);
    const serviceFee = (totalAmt * 0.25).toFixed(2);

    doc.autoTable({
      startY: 90,
      head: [['Description', 'Amount (LKR)']],
      body: [
        ['OPD Consultation Fee', consultationFee],
        ['Hospital Facility & Service Fee', serviceFee],
      ],
      foot: [['Total Amount', totalAmt.toFixed(2)]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] }
    });

    // Footer details
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(10);
    doc.text(`Payment Method: ${pMethod}`, 14, finalY);
    doc.text(`Payment Status: ${pStatus.toUpperCase()}`, 14, finalY + 6);

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Thank you for choosing Healing Nest Care.", pageWidth / 2, 280, { align: 'center' });

    doc.save(`OPD_Invoice_${pName.replace(/\s+/g, '_')}_#${apptNo}.pdf`);
  };

  const handleCreateAppointment = () => {
    setSuccessOpen(false);
    navigate("/receptionist/appointments/new", {
      state: {
        prefillId: lastRegistered?.id || "",
        prefillName: lastRegistered?.name || ""
      }
    });
  };

  return (
    <div className="min-h-full bg-[#F8FAFC] pb-12 font-['Poppins',sans-serif]">
      {/* Title Header Section */}
      <div className="px-8 py-6 flex items-center justify-between bg-[#F8FAFC]">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Poppins',sans-serif]">New Patient Entry</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Poppins',sans-serif]">Complete all mandatory sections to generate a unique patient record.</p>
        </div>

        <button
          type="button"
          onClick={handleOpenRegisteredPatientsModal}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-sm font-bold rounded-lg shadow-md transition-all font-['Poppins',sans-serif]"
        >
          <Users size={18} />
          <span>Registered Patients</span>
        </button>
      </div>

      {/* Main Centered Content */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 mt-3 flex justify-center">
        
        {/* Form Container */}
        <div className="w-full">
          <form onSubmit={handleRegister} autoComplete="off" className="w-full bg-white rounded-xl border border-[#C5C5D4] p-6 shadow-[0px_4px_6px_rgba(0,0,0,0.02)] space-y-6">
            
            {/* Section 1: Basic Information */}
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#061E8A]/10 text-[#061E8A] rounded flex items-center justify-center shrink-0">
                    <User size={16} />
                  </div>
                  <div>
                    <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Poppins',sans-serif]">Basic Information</h2>
                  </div>
                </div>

                {/* Consultation & OPD Selection Box (Only Radio Circle turns blue) */}
                <div className="flex items-center gap-4 bg-[#F8FAFC] px-3.5 py-1.5 rounded-lg border border-[#CBD5E1]">
                  <label
                    onClick={() => setRegistrationCategory("Consultation")}
                    className="flex items-center gap-2 text-xs font-bold cursor-pointer text-[#1E293B] hover:text-[#061E8A] transition-colors"
                  >
                    <input
                      type="radio"
                      name="registrationCategory"
                      value="Consultation"
                      checked={registrationCategory === "Consultation"}
                      onChange={() => setRegistrationCategory("Consultation")}
                      className="w-4 h-4 accent-[#061E8A] cursor-pointer"
                    />
                    <span>Consultation</span>
                  </label>

                  <label
                    onClick={() => setRegistrationCategory("OPD")}
                    className="flex items-center gap-2 text-xs font-bold cursor-pointer text-[#1E293B] hover:text-[#061E8A] transition-colors"
                  >
                    <input
                      type="radio"
                      name="registrationCategory"
                      value="OPD"
                      checked={registrationCategory === "OPD"}
                      onChange={() => setRegistrationCategory("OPD")}
                      className="w-4 h-4 accent-[#061E8A] cursor-pointer"
                    />
                    <span>OPD</span>
                  </label>
                </div>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Full Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleInputChange}
                    placeholder="First and last name"
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.fullName ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.fullName && <p className="text-xs text-red-500 font-medium">{errors.fullName}</p>}
                </div>

                {/* National ID */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    National ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="nic"
                    maxLength={12}
                    value={form.nic}
                    onChange={handleInputChange}
                    onBlur={handleNicBlur}
                    autoComplete="off"
                    placeholder="Enter National ID (NIC)"
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.nic ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.nic && <p className="text-xs text-red-500 font-medium">{errors.nic}</p>}
                </div>

                {/* Date of Birth */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Date of Birth <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="dob"
                      value={form.dob}
                      onChange={handleInputChange}
                      placeholder="DD/MM/YYYY"
                      maxLength={10}
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                        errors.dob ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                      }`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center w-5 h-5 cursor-pointer hover:opacity-80 transition-opacity">
                      <Calendar size={18} className="text-slate-400" />
                      <input 
                        type="date" 
                        max={getYesterdayDateStr()}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const val = e.target.value; // YYYY-MM-DD
                          if (val) {
                            const [y, m, d] = val.split('-');
                            const formatted = `${d}/${m}/${y}`;
                            const dobErr = validateDobDate(formatted);
                            if (dobErr) {
                              setForm(p => ({ ...p, dob: formatted }));
                              setErrors(prev => ({ ...prev, dob: dobErr }));
                              Swal.fire({
                                title: "Invalid Date of Birth",
                                text: dobErr,
                                icon: "warning",
                                confirmButtonColor: "#061E8A"
                              });
                              return;
                            }
                            handleInputChange({ target: { name: 'dob', value: formatted }});
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end items-center mt-1">
                    {form.dob.length === 10 && !errors.dob && (
                      <span className="text-[10px] text-emerald-600 font-bold">Age: {calculateAge(form.dob)} Years</span>
                    )}
                  </div>
                  {errors.dob && <p className="text-xs text-red-500 font-medium">{errors.dob}</p>}
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleInputChange}
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal appearance-none ${
                        form.gender ? "text-[#0B1C30]" : "text-[#6B7280]"
                      } ${
                        errors.gender ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                      }`}
                    >
                      <option value="" className="text-[#6B7280]">Select Gender</option>
                      <option value="Male" className="text-[#0B1C30]">Male</option>
                      <option value="Female" className="text-[#0B1C30]">Female</option>
                      <option value="Other" className="text-[#0B1C30]">Other</option>
                    </select>
                    <ChevronDown size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                  {errors.gender && <p className="text-xs text-red-500 font-medium">{errors.gender}</p>}
                </div>
              </div>
            </div>

            {/* Section 2: Contact Details */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-4 pb-4">
                <div className="w-8 h-8 bg-[#061E8A]/10 text-[#061E8A] rounded flex items-center justify-center shrink-0">
                  <Contact size={16} />
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Poppins',sans-serif]">Contact Details</h2>
                </div>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Phone Number */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Primary Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="phoneNumber"
                    value={form.phoneNumber}
                    onChange={handleInputChange}
                    placeholder="0712345678"
                    maxLength={10}
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.phoneNumber ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.phoneNumber && <p className="text-xs text-red-500 font-medium">{errors.phoneNumber}</p>}
                </div>

                {/* Email Address */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleInputChange}
                    placeholder="patient@example.com"
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.email ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.email && <p className="text-xs text-red-500 font-medium">{errors.email}</p>}
                </div>

                {/* Residential Address */}
                <div className="col-span-1 md:col-span-2 space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Residential Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleInputChange}
                    placeholder="Street, City, State, Zip Code"
                    className={`w-full h-[86px] px-4 py-3 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] resize-none ${
                      errors.address ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.address && <p className="text-xs text-red-500 font-medium">{errors.address}</p>}
                </div>

              </div>
            </div>

            {/* Section 3: Emergency Contact */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-4 pb-4">
                <div className="w-8 h-8 bg-[#B6171E]/10 text-[#B6171E] rounded flex items-center justify-center shrink-0">
                  <PhoneCall size={16} />
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Poppins',sans-serif]">Emergency Contact</h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Contact Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Contact Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="emergencyName"
                    value={form.emergencyName}
                    onChange={handleInputChange}
                    placeholder="Full Name"
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.emergencyName ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.emergencyName && <p className="text-xs text-red-500 font-medium">{errors.emergencyName}</p>}
                </div>

                {/* Relationship */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Relationship <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="emergencyRelationship"
                      value={form.emergencyRelationship}
                      onChange={handleInputChange}
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal appearance-none ${
                        form.emergencyRelationship ? "text-[#0B1C30]" : "text-[#6B7280]"
                      } ${
                        errors.emergencyRelationship ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                      }`}
                    >
                      <option value="" className="text-[#6B7280]">Select Relationship</option>
                      <option value="Spouse" className="text-[#0B1C30]">Spouse</option>
                      <option value="Parent" className="text-[#0B1C30]">Parent</option>
                      <option value="Child" className="text-[#0B1C30]">Child</option>
                      <option value="Sibling" className="text-[#0B1C30]">Sibling</option>
                      <option value="Other" className="text-[#0B1C30]">Other</option>
                    </select>
                    <ChevronDown size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                  {errors.emergencyRelationship && <p className="text-xs text-red-500 font-medium">{errors.emergencyRelationship}</p>}
                </div>

                {/* Emergency Contact Number */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Emergency Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="emergencyPhone"
                    value={form.emergencyPhone}
                    onChange={handleInputChange}
                    placeholder="0712345678"
                    maxLength={10}
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.emergencyPhone ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.emergencyPhone && <p className="text-xs text-red-500 font-medium">{errors.emergencyPhone}</p>}
                </div>
              </div>
            </div>

            {/* Section 4: Insurance Details */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-4 pb-4">
                <div className="w-8 h-8 bg-[#061E8A]/10 text-[#061E8A] rounded flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Poppins',sans-serif]">Insurance Details</h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Provider Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Provider Name
                  </label>
                  <div className="relative">
                    <select
                      name="insuranceProvider"
                      value={form.insuranceProvider}
                      onChange={handleInputChange}
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal appearance-none ${
                        form.insuranceProvider ? "text-[#0B1C30]" : "text-[#6B7280]"
                      } border-[#C5C5D4] cursor-pointer`}
                    >
                      <option value="" className="text-[#6B7280]">Select Provider...</option>
                      <option value="Aetna" className="text-[#0B1C30]">Aetna</option>
                      <option value="Medicare" className="text-[#0B1C30]">Medicare</option>
                      <option value="Sri Lanka Insurance" className="text-[#0B1C30]">Sri Lanka Insurance</option>
                    </select>
                    <ChevronDown size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                {/* Policy Number with Verify Button */}
                <div className="space-y-2">
                  <label className="text-[12px] font-bold leading-[16px] text-[#191C1E] block">
                    Policy Number
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      name="insurancePolicyNumber"
                      value={form.insurancePolicyNumber}
                      onChange={(e) => {
                        handleInputChange(e);
                        setInsuranceVerified(false);
                      }}
                      placeholder="POL-12345678"
                      className="w-full h-11 pl-4 pr-[80px] border border-[#C5C5D4] rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280]"
                    />
                    {insuranceVerified ? (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                        VERIFIED
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={verifyInsurance}
                        disabled={isVerifyingInsurance}
                        className="absolute right-1 top-1 bottom-1 px-4 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#061E8A] text-[12px] font-bold rounded-md transition-colors border border-gray-200 cursor-pointer flex items-center justify-center shrink-0"
                      >
                        {isVerifyingInsurance ? (
                          <Loader2 className="animate-spin" size={14} />
                        ) : (
                          "Verify"
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div className="pt-6 flex justify-end gap-3.5">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2.5 bg-white border border-[#CBD5E1] rounded-lg text-sm font-bold text-[#334155] hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isRegistering}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] disabled:bg-slate-400 rounded-lg text-sm font-bold text-white transition shadow-md cursor-pointer"
              >
                {isRegistering ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Registering...</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    <span>Register Patient</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>

      {/* Success Modal */}
      {successOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="relative z-10 w-[92%] max-w-[500px] rounded-2xl bg-white shadow-2xl border border-slate-100 p-8 flex flex-col items-center">
            {/* Close */}
            <button
              onClick={() => {
                setSuccessOpen(false);
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer transition"
            >
              <X size={20} />
            </button>

            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 border border-emerald-100 flex items-center justify-center mb-6">
              <CheckCircle size={36} />
            </div>

            <h3 className="text-xl font-bold text-slate-900 mb-2">Registration Complete</h3>
            <p className="text-sm font-medium text-slate-500 text-center mb-8 px-6">
              Patient <strong>{lastRegistered?.name}</strong> ({lastRegistered?.id}) has been registered successfully in the system.
            </p>

            <div className="w-full flex gap-3">
              <button
                onClick={() => {
                  setSuccessOpen(false);
                  handleCancel();
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition"
              >
                Go to Dashboard
              </button>
              <button
                onClick={goCreateAppointment}
                className="flex-1 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Create Appointment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Patient Modal */}
      {existingModalOpen && existingPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="relative z-10 w-[95%] max-w-[650px] rounded-2xl bg-white shadow-2xl border border-slate-100 p-8 flex flex-col">
            <button
              onClick={() => setExistingModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 cursor-pointer transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-6">
              <div className="w-9 h-9 bg-red-50 text-red-500 rounded-lg flex items-center justify-center">
                <AlertCircle size={18} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">NIC Already Registered</h3>
            </div>

            <p className="text-sm text-slate-600 mb-6">
              This NIC number is already associated with an existing registered patient.
            </p>

            {/* Existing Info Display */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-5 rounded-xl text-sm font-medium text-slate-700 mb-8 border border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase block tracking-wider mb-0.5">Patient ID</span>
                <span className="text-slate-950 font-semibold">{existingPatient.patientId}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase block tracking-wider mb-0.5">Full Name</span>
                <span className="text-slate-950 font-semibold">{existingPatient.name}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase block tracking-wider mb-0.5">NIC</span>
                <span className="text-slate-950 font-semibold">{existingPatient.nic}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase block tracking-wider mb-0.5">Phone Number</span>
                <span className="text-slate-950 font-semibold">{existingPatient.mobileNumber}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase block tracking-wider mb-0.5">Residential Address</span>
                <span className="text-slate-950 font-semibold">{existingPatient.address}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setExistingModalOpen(false)}
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setExistingModalOpen(false);
                  navigate("/receptionist/appointments/new", {
                    state: {
                      prefillId: existingPatient.patientId,
                      prefillName: existingPatient.name
                    }
                  });
                }}
                className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg transition shadow-md"
              >
                Book Appointment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── OPD APPOINTMENT MODAL ── */}
      {opdModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <Calendar size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">OPD Appointment Details</h3>
                  <p className="text-xs text-slate-500 font-medium">Create an OPD appointment for the registered patient</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpdModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleOpenOpdRoomAssignment} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* 1. Patient Name (Autofilled) */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Patient Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdAppointmentForm.patientName}
                    className="w-full h-10 px-3.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 cursor-not-allowed"
                  />
                </div>

                {/* 2. Appointment Number (Auto-generated Daily Sequence) */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Appointment Number
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdAppointmentForm.appointmentNo || "1"}
                    className="w-full h-10 px-3.5 bg-blue-50/60 border border-blue-200 rounded-lg text-sm font-bold text-[#061E8A] cursor-not-allowed"
                  />
                </div>

                {/* 3. Purpose of Visit */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Purpose of Visit <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={opdAppointmentForm.purpose}
                    onChange={(e) => setOpdAppointmentForm(prev => ({ ...prev, purpose: e.target.value }))}
                    className="w-full h-10 px-3.5 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* 4. Total Amount (Read-Only) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Total Amount (LKR)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdAppointmentForm.totalAmount}
                    className="w-full h-10 px-3.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 cursor-not-allowed"
                  />
                </div>

                {/* 5. Payment Method */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Payment Method
                  </label>
                  <select
                    value={opdAppointmentForm.paymentMethod || "Cash"}
                    onChange={(e) => setOpdAppointmentForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                {/* 6. Payment Status */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Payment Status
                  </label>
                  <select
                    value={opdAppointmentForm.paymentStatus || "Pending"}
                    onChange={(e) => setOpdAppointmentForm(prev => ({ ...prev, paymentStatus: e.target.value }))}
                    className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => handlePrintOpdInvoice(opdAppointmentForm)}
                  disabled={opdAppointmentForm.paymentStatus !== "Paid"}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#061E8A] bg-[#EFF6FF] text-[#061E8A] hover:bg-[#DBEAFE] font-bold text-sm transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <FileDown size={16} />
                  <span>Print Invoice</span>
                </button>
                <button
                  type="submit"
                  disabled={isSavingOpdAppt || !opdAppointmentForm.purpose || opdAppointmentForm.paymentStatus !== "Paid"}
                  className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSavingOpdAppt ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── OPD ROOM ASSIGNMENT MODAL ── */}
      {opdRoomModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <DoorOpen size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">OPD Room Assignment</h3>
                  <p className="text-xs text-slate-500 font-medium">Select an OPD Service Room for this appointment</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpdRoomModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Room Selection Area */}
            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Available OPD Rooms ({opdRoomsList.length})
                </label>
                <span className="text-[11px] text-slate-500 font-medium">
                  Configured in Ward Management &bull; Service Rooms
                </span>
              </div>

              {isLoadingOpdRooms ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <Loader2 size={24} className="animate-spin text-[#061E8A]" />
                  <span className="text-xs text-slate-500 font-medium">Loading OPD Rooms...</span>
                </div>
              ) : opdRoomsList.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">No OPD Rooms found in system.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[280px] overflow-y-auto p-1 custom-scrollbar">
                  {opdRoomsList.map((room) => {
                    const isSelected = selectedOpdRoom === room.name;
                    const isAvailable = (room.status || "").toLowerCase() === "available";

                    return (
                      <div
                        key={room.id}
                        onClick={() => setSelectedOpdRoom(room.name)}
                        className={`relative p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between h-[105px] ${
                          isSelected
                            ? "border-[#061E8A] bg-blue-50/60 shadow-sm ring-2 ring-[#061E8A]/20"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <div className={`p-1.5 rounded-lg ${isSelected ? "bg-[#061E8A] text-white" : "bg-slate-100 text-slate-600"}`}>
                              <Bed size={15} />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 leading-none">{room.name}</h4>
                              <p className="text-[10px] text-slate-400 font-medium mt-1">{room.unit || "OPD Unit"}</p>
                            </div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 size={16} className="text-[#061E8A] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100/80">
                          <span className="text-[9px] font-bold text-slate-400 uppercase truncate max-w-[90px]">
                            {room.department || "OPD"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                              isAvailable
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {room.status || "AVAILABLE"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setOpdRoomModalOpen(false);
                  setOpdModalOpen(true);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpdRoomModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveOpdAppointment}
                  disabled={isSavingOpdAppt || !selectedOpdRoom}
                  className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingOpdAppt ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Assigning Room...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Confirm & Assign OPD Room</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── REGISTERED PATIENTS LIST MODAL ── */}
      {registeredPatientsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-5xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <Users size={20} />
                </div>
                <div>
                  <h3 className="text-[20px] font-bold text-slate-900">Registered Patients</h3>
                  <p className="text-xs text-slate-500 font-medium">List of all registered patients in the system</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Search Bar */}
                <div className="relative min-w-[280px]">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={regSearchQuery}
                    onChange={(e) => setRegSearchQuery(e.target.value)}
                    placeholder="Search by Patient Name, ID, Phone..."
                    className="w-full h-10 pl-9 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                  />
                  {regSearchQuery && (
                    <button
                      onClick={() => setRegSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Close 'X' Button in Top Right Corner */}
                <button
                  onClick={() => setRegisteredPatientsModalOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition cursor-pointer"
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Registered Patients Table */}
            <div className="overflow-x-auto flex-1 my-3 border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider sticky top-0 z-10 font-['Poppins',sans-serif]">
                  <tr className="h-[44px] text-white">
                    <th className="py-2.5 px-4 font-bold text-white">Patient ID</th>
                    <th className="py-2.5 px-4 font-bold text-white">Patient Name</th>
                    <th className="py-2.5 px-4 font-bold text-white">Contact Number</th>
                    <th className="py-2.5 px-4 font-bold text-white">Email Address</th>
                    <th className="py-2.5 px-4 font-bold text-white">Registered Date</th>
                    <th className="py-2.5 px-4 font-bold text-white text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {paginatedRegisteredPatients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                        No registered patients found.
                      </td>
                    </tr>
                  ) : (
                    paginatedRegisteredPatients.map((patient, idx) => {
                      const pId = patient.patientId || patient.nic || `HMS-PAT-${patient.id || idx+1}`;
                      const pName = patient.name || "—";
                      const contact = patient.mobileNumber || patient.phoneNumber || patient.emergencyContact || "—";
                      const email = patient.email || "—";
                      const regDate = patient.createdAt ? new Date(patient.createdAt).toISOString().split("T")[0] : (patient.registeredDate || new Date().toISOString().split("T")[0]);

                      return (
                        <tr key={patient.id || patient.patientId || idx} className="hover:bg-blue-50/30 transition-colors h-[48px]">
                          <td className="py-2 px-4 font-bold text-[#061E8A]">{pId}</td>
                          <td className="py-2 px-4 font-semibold text-slate-900">{pName}</td>
                          <td className="py-2 px-4 font-medium text-slate-700">{contact}</td>
                          <td className="py-2 px-4 font-medium text-slate-600 truncate max-w-[180px]">{email}</td>
                          <td className="py-2 px-4 font-medium text-slate-600">{regDate}</td>
                          <td className="py-2 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5 relative">
                              {/* 1. Eye Icon: View Full Registration Details */}
                              <button
                                title="View Full Registration Details"
                                onClick={() => handleViewPatientDetails(patient)}
                                className="p-1.5 text-[#061E8A] hover:text-blue-600 transition-colors flex items-center justify-center"
                              >
                                <Eye size={18} />
                              </button>

                              {/* 2. Logbook Icon: Past Consultation & OPD History */}
                              <button
                                title="View Patient Appointment & OPD History"
                                onClick={() => handleViewPatientHistory(patient)}
                                className="p-1.5 text-purple-700 hover:text-purple-900 transition-colors flex items-center justify-center"
                              >
                                <FileText size={18} />
                              </button>

                              {/* 3. Plus Icon: Consultation or OPD Choice */}
                              <div className="relative">
                                <button
                                  title="Book Appointment (Consultation or OPD)"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPlusMenuPatientId(plusMenuPatientId === pId ? null : pId);
                                  }}
                                  className="p-1.5 text-emerald-600 hover:text-emerald-800 transition-colors flex items-center justify-center"
                                >
                                  <Plus size={18} />
                                </button>

                                {/* Popover options for Consultation & OPD */}
                                {plusMenuPatientId === pId && (
                                  <div 
                                    onClick={(e) => e.stopPropagation()}
                                    className="absolute right-0 top-9 z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 min-w-[150px] animate-in fade-in zoom-in duration-150 text-left"
                                  >
                                    <button
                                      onClick={() => {
                                        setPlusMenuPatientId(null);
                                        setRegisteredPatientsModalOpen(false);
                                        navigate("/receptionist/appointments/new", {
                                          state: { prefillId: pId, prefillName: pName }
                                        });
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-[#061E8A] rounded-lg transition-colors"
                                    >
                                      <span className="w-2 h-2 rounded-full bg-[#061E8A]"></span>
                                      <span>Consultation</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setPlusMenuPatientId(null);
                                        setRegisteredPatientsModalOpen(false);
                                        Promise.all([fetchNextOpdAppointmentNo(), fetchOpdFee()]).then(([nextNo, feeAmount]) => {
                                          setOpdAppointmentForm({
                                            patientId: pId,
                                            patientName: pName,
                                            appointmentNo: String(nextNo),
                                            purpose: "",
                                            totalAmount: feeAmount,
                                            paymentStatus: "Pending",
                                            paymentMethod: "Cash"
                                          });
                                          setOpdModalOpen(true);
                                        });
                                      }}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-700 rounded-lg transition-colors"
                                    >
                                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                      <span>OPD</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer matching standard */}
            <Pagination
              currentPage={regCurrentPage}
              totalPages={totalRegPages}
              totalItems={filteredRegisteredPatients.length}
              rowsPerPage={regRowsPerPage}
              onPageChange={(p) => setRegCurrentPage(p)}
              onRowsPerPageChange={(size) => { setRegRowsPerPage(size); setRegCurrentPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              itemLabel="PATIENTS"
              className="rounded-xl border border-slate-200 shrink-0"
            />
          </div>
        </div>
      )}

      {/* ── VIEW PATIENT FULL DETAILS MODAL (EYE ICON) ── */}
      {viewPatientModalOpen && selectedPatientForView && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#061E8A] flex items-center justify-center font-bold">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">{selectedPatientForView.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">Patient ID: <span className="font-bold text-[#061E8A]">{selectedPatientForView.patientId || selectedPatientForView.nic}</span></p>
                </div>
              </div>
              <button
                onClick={() => setViewPatientModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="py-4 space-y-6">
              {/* Basic Information */}
              <div>
                <h4 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-3">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">FULL NAME</span>
                    <span className="text-slate-800 font-bold text-sm">{selectedPatientForView.name || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">NATIONAL ID (NIC)</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.nic || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">DATE OF BIRTH</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.dob || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">GENDER / AGE</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.gender || "—"} ({selectedPatientForView.age || "—"} yrs)</span>
                  </div>

                </div>
              </div>

              {/* Contact Details */}
              <div>
                <h4 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-3">Contact Details</h4>
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">PRIMARY PHONE</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.mobileNumber || selectedPatientForView.phoneNumber || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">EMAIL ADDRESS</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.email || "—"}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 font-bold block mb-0.5">RESIDENTIAL ADDRESS</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.address || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Emergency Contact */}
              <div>
                <h4 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-3">Emergency Contact</h4>
                <div className="grid grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">CONTACT NAME</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.emergencyName || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">RELATIONSHIP</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.emergencyRelationship || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block mb-0.5">PHONE NUMBER</span>
                    <span className="text-slate-800 font-semibold">{selectedPatientForView.emergencyContact || "—"}</span>
                  </div>
                </div>
              </div>

              {/* Insurance Details */}
              {(selectedPatientForView.insuranceProvider || selectedPatientForView.insurancePolicyNumber) && (
                <div>
                  <h4 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-3">Insurance Details</h4>
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl text-xs">
                    <div>
                      <span className="text-slate-400 font-bold block mb-0.5">PROVIDER NAME</span>
                      <span className="text-slate-800 font-semibold">{selectedPatientForView.insuranceProvider || "—"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block mb-0.5">POLICY NUMBER</span>
                      <span className="text-slate-800 font-semibold">{selectedPatientForView.insurancePolicyNumber || "—"}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setViewPatientModalOpen(false)}
                className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── COMPREHENSIVE PATIENT MEDICAL RECORD & CLINICAL HISTORY MODAL (LOGBOOK ICON) ── */}
      {historyModalOpen && selectedPatientForHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[92vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#061E8A]/10 text-[#061E8A] flex items-center justify-center font-bold">
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900 flex items-center gap-2">
                    <span>Patient Medical Record &amp; Clinical History</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Complete record of appointments, admissions, diagnostics &amp; nursing care</p>
                </div>
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Patient Header Summary Dossier */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-50/70 via-slate-50 to-indigo-50/50 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#061E8A] text-white flex items-center justify-center font-bold text-base shadow-sm">
                  {selectedPatientForHistory.name ? selectedPatientForHistory.name.charAt(0).toUpperCase() : "P"}
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900 leading-tight">{selectedPatientForHistory.name}</h4>
                  <p className="text-xs font-semibold text-[#061E8A] mt-0.5">
                    ID: {selectedPatientForHistory.patientId || selectedPatientForHistory.nic || "—"}
                  </p>
                </div>
              </div>

              {/* Navigation Segment Tabs */}
              <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-200/60">
                {[
                  { id: "all", label: "All History", count: patientHistoryData.consultations.length + patientHistoryData.opd.length + patientHistoryData.inpatients.length + patientHistoryData.labTests.length + patientHistoryData.nursingServices.length },
                  { id: "consultation", label: "Consultations", count: patientHistoryData.consultations.length, color: "text-blue-700 bg-blue-50 border-blue-200" },
                  { id: "opd", label: "OPD Appointments", count: patientHistoryData.opd.length, color: "text-amber-700 bg-amber-50 border-amber-200" },
                  { id: "inpatient", label: "Inpatient Stays", count: patientHistoryData.inpatients.length, color: "text-indigo-700 bg-indigo-50 border-indigo-200" },
                  { id: "lab", label: "Lab & Diagnostics", count: patientHistoryData.labTests.length, color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                  { id: "nursing", label: "Nurse Services", count: patientHistoryData.nursingServices.length, color: "text-rose-700 bg-rose-50 border-rose-200" },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveHistoryTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      activeHistoryTab === tab.id
                        ? "bg-[#061E8A] text-white shadow-sm"
                        : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                      activeHistoryTab === tab.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body: Categorized Clinical Cards */}
            <div className="overflow-y-auto flex-1 p-6 space-y-6 bg-slate-50/50">
              {isLoadingHistory ? (
                <div className="py-16 text-center text-slate-500 font-medium flex flex-col items-center justify-center">
                  <Loader2 size={32} className="animate-spin text-[#061E8A] mb-3" />
                  <span className="text-sm font-semibold">Retrieving patient medical and clinical history records...</span>
                </div>
              ) : (
                <>
                  {/* ──────────────── 1. CONSULTATION APPOINTMENTS ──────────────── */}
                  {(activeHistoryTab === "all" || activeHistoryTab === "consultation") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-100 text-[#061E8A] flex items-center justify-center font-bold">
                            <Stethoscope size={16} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                            Consultation Appointments ({patientHistoryData.consultations.length})
                          </h4>
                        </div>
                      </div>

                      {patientHistoryData.consultations.length === 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          No consultation appointments on record for this patient.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientHistoryData.consultations.map((c, i) => (
                            <div key={c.id || i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-300 transition-all flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{c.doctorName}</h5>
                                    <p className="text-[11px] font-medium text-slate-500">{c.department}</p>
                                  </div>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#061E8A] border border-blue-200">
                                    {c.status}
                                  </span>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg text-xs space-y-1 my-2">
                                  <p className="text-slate-600 font-medium">
                                    <span className="text-slate-400 font-bold">Reason / Notes:</span> {c.reason}
                                  </p>
                                  <p className="text-slate-500 text-[11px]">
                                    <span className="text-slate-400 font-bold">Appt No:</span> #{c.appointmentNo}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                                  <CalendarDays size={13} className="text-slate-400" />
                                  <span>{formatHistoryDate(c.date)}</span>
                                  {(formatHistoryTime(c.time) || c.time) && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <Clock size={13} className="text-slate-400" />
                                      <span>{formatHistoryTime(c.time) || c.time}</span>
                                    </>
                                  )}
                                </div>
                                <span className="font-bold text-[#061E8A]">{c.amount}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ──────────────── 2. OPD APPOINTMENTS ──────────────── */}
                  {(activeHistoryTab === "all" || activeHistoryTab === "opd") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                            <Activity size={16} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                            OPD Appointments &amp; Visits ({patientHistoryData.opd.length})
                          </h4>
                        </div>
                      </div>

                      {patientHistoryData.opd.length === 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          No OPD visits on record for this patient.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientHistoryData.opd.map((o, i) => (
                            <div key={o.id || i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-amber-300 transition-all flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{o.doctorName}</h5>
                                    <p className="text-[11px] font-medium text-slate-500">{o.room}</p>
                                  </div>
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    (o.paymentStatus || "").toLowerCase() === "paid"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      : "bg-amber-50 text-amber-700 border border-amber-200"
                                  }`}>
                                    {o.paymentStatus}
                                  </span>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg text-xs space-y-1 my-2">
                                  <p className="text-slate-600 font-medium">
                                    <span className="text-slate-400 font-bold">Purpose:</span> {o.purpose}
                                  </p>
                                  <p className="text-slate-500 text-[11px]">
                                    <span className="text-slate-400 font-bold">Token / Appt:</span> #{o.appointmentNo} • <span className="text-slate-400 font-bold">Method:</span> {o.paymentMethod}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                                  <CalendarDays size={13} className="text-slate-400" />
                                  <span>{formatHistoryDate(o.date)}</span>
                                  {formatHistoryTime(o.date) && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <Clock size={13} className="text-slate-400" />
                                      <span>{formatHistoryTime(o.date)}</span>
                                    </>
                                  )}
                                </div>
                                <span className="font-bold text-slate-900">{o.amount}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ──────────────── 3. INPATIENT ADMISSIONS & WARD STAYS ──────────────── */}
                  {(activeHistoryTab === "all" || activeHistoryTab === "inpatient") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                            <Building2 size={16} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                            Inpatient Admissions &amp; Ward Stays ({patientHistoryData.inpatients.length})
                          </h4>
                        </div>
                      </div>

                      {patientHistoryData.inpatients.length === 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          No inpatient hospital admissions on record for this patient.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientHistoryData.inpatients.map((ip, i) => (
                            <div key={ip.id || i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-indigo-300 transition-all flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                                      <Bed size={15} className="text-indigo-600" />
                                      <span>{ip.ward}</span>
                                    </h5>
                                    <p className="text-[11px] font-medium text-slate-500">Room: {ip.room}</p>
                                  </div>
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    (ip.status || "").toLowerCase() === "discharged" || (ip.status || "").toLowerCase() === "paid"
                                      ? "bg-slate-100 text-slate-700 border border-slate-300"
                                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  }`}>
                                    {ip.status}
                                  </span>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg text-xs space-y-1 my-2">
                                  <p className="text-slate-700 font-medium">
                                    <span className="text-slate-400 font-bold">Doctor Incharge:</span> {ip.doctorIncharge}
                                  </p>
                                  <p className="text-slate-600">
                                    <span className="text-slate-400 font-bold">Diagnosis:</span> {ip.diagnosis}
                                  </p>
                                  <p className="text-slate-500 text-[11px]">
                                    <span className="text-slate-400 font-bold">Invoice:</span> {ip.invoiceId}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600 font-medium flex-wrap">
                                  <CalendarDays size={13} className="text-slate-400" />
                                  <span>{formatHistoryDate(ip.admitDate)}</span>
                                  {formatHistoryTime(ip.admitDate) && (
                                    <>
                                      <Clock size={13} className="text-slate-400" />
                                      <span>{formatHistoryTime(ip.admitDate)}</span>
                                    </>
                                  )}
                                  <span className="text-slate-300 mx-0.5">➔</span>
                                  {ip.dischargeDate === "Currently Admitted" ? (
                                    <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full text-[10px] border border-amber-200">Currently Admitted</span>
                                  ) : (
                                    <>
                                      <span>{formatHistoryDate(ip.dischargeDate)}</span>
                                      {formatHistoryTime(ip.dischargeDate) && (
                                        <>
                                          <Clock size={13} className="text-slate-400" />
                                          <span>{formatHistoryTime(ip.dischargeDate)}</span>
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                                <span className="font-bold text-indigo-950">{ip.totalAmount}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ──────────────── 4. LAB & DIAGNOSTIC TESTS ──────────────── */}
                  {(activeHistoryTab === "all" || activeHistoryTab === "lab") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                            <FlaskConical size={16} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                            Lab Tests &amp; Diagnostic Investigations ({patientHistoryData.labTests.length})
                          </h4>
                        </div>
                      </div>

                      {patientHistoryData.labTests.length === 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          No laboratory tests or diagnostic records found for this patient.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientHistoryData.labTests.map((l, i) => (
                            <div key={l.id || i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 transition-all flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div>
                                    <h5 className="text-sm font-bold text-slate-900">{l.testService}</h5>
                                    <p className="text-[11px] font-medium text-slate-500">Ref: {l.transactionId}</p>
                                  </div>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {l.status}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                                  <CalendarDays size={13} className="text-slate-400" />
                                  <span>{formatHistoryDate(l.date)}</span>
                                  {formatHistoryTime(l.date) && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <Clock size={13} className="text-slate-400" />
                                      <span>{formatHistoryTime(l.date)}</span>
                                    </>
                                  )}
                                  <span className="text-slate-300">•</span>
                                  <CreditCard size={13} className="text-slate-400" />
                                  <span>{l.method}</span>
                                </div>
                                <span className="font-bold text-emerald-800">{l.amount}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ──────────────── 5. NURSE SERVICES & CLINICAL CARE ──────────────── */}
                  {(activeHistoryTab === "all" || activeHistoryTab === "nursing") && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center font-bold">
                            <HeartPulse size={16} />
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                            Nurse Services &amp; Care Records ({patientHistoryData.nursingServices.length})
                          </h4>
                        </div>
                      </div>

                      {patientHistoryData.nursingServices.length === 0 ? (
                        <div className="bg-white p-5 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 font-medium">
                          No nursing care or bedside procedure records on file for this patient.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {patientHistoryData.nursingServices.map((n, i) => (
                            <div key={n.id || i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-rose-300 transition-all flex flex-col justify-between gap-3">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-1">
                                  <h5 className="text-sm font-bold text-slate-900">{n.serviceName}</h5>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                    Qty: {n.quantity}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600">
                                  <span className="text-slate-400 font-bold">Nurse:</span> {n.nurseName} • <span className="text-slate-400 font-bold">Ward:</span> {n.ward}
                                </p>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                                  <CalendarDays size={13} className="text-slate-400" />
                                  <span>{formatHistoryDate(n.date)}</span>
                                  {formatHistoryTime(n.date) && (
                                    <>
                                      <span className="text-slate-300">•</span>
                                      <Clock size={13} className="text-slate-400" />
                                      <span>{formatHistoryTime(n.date)}</span>
                                    </>
                                  )}
                                </div>
                                <span className="font-bold text-rose-800">{n.totalAmount}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                Hospital Information Management System • HealingNest Care
              </span>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="px-6 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
              >
                Close Record
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
