import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  getAuthHeaders 
} from "../services/receptionistService";
import { 
  Activity, 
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
  DoorOpen
} from "lucide-react";
import Swal from "sweetalert2";

export default function PatientRegistration() {
  const navigate = useNavigate();

  const goCreateAppointment = () => {
    navigate("/receptionist/appointments/new");
  };

  // Next Patient ID fetched from backend in background
  const [nextPatientId, setNextPatientId] = useState("Loading...");

  // Registered Patients List Modal State
  const [registeredPatientsModalOpen, setRegisteredPatientsModalOpen] = useState(false);
  const [registeredPatientsList, setRegisteredPatientsList] = useState([]);
  const [regSearchQuery, setRegSearchQuery] = useState("");

  const fetchNextOpdAppointmentNo = async () => {
    try {
      const todayStr = new Date().toISOString().split("T")[0];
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
  const [patientHistoryList, setPatientHistoryList] = useState([]);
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
    try {
      const pId = patient.patientId || patient.nic;
      const pName = patient.name;

      // 1. Standard Consultation Appointments
      const apptRes = await fetch("/api/appointments/all", { headers: getAuthHeaders() });
      let standardAppts = [];
      if (apptRes.ok) {
        const allAppts = await apptRes.json();
        standardAppts = (allAppts || []).filter(a =>
          (a.patientId && a.patientId === pId) ||
          (a.patientName && a.patientName.toLowerCase() === pName?.toLowerCase())
        ).map(a => ({
          id: a.id || a.appointmentId,
          type: "Consultation",
          doctorName: a.doctorName || a.doctor?.name || "—",
          date: a.appointmentDate || "—",
          timeOrRoom: a.appointmentTime || "—",
          purpose: a.notes || "Consultation",
          amount: a.amount ? `LKR ${parseFloat(a.amount).toFixed(2)}` : "—",
          status: a.status || "Confirmed"
        }));
      }

      // 2. OPD Appointments
      const opdRes = await fetch("/api/receptionist/opd-appointments", { headers: getAuthHeaders() });
      let opdAppts = [];
      if (opdRes.ok) {
        const allOpd = await opdRes.json();
        opdAppts = (allOpd || []).filter(a =>
          (a.patientId && a.patientId === pId) ||
          (a.patientName && a.patientName.toLowerCase() === pName?.toLowerCase())
        ).map(a => ({
          id: a.id,
          type: "OPD",
          doctorName: a.doctorName || "—",
          date: a.date || "—",
          timeOrRoom: a.roomNo || "OPD Room 1",
          purpose: a.purposeOfVisit || "General Checkup",
          amount: a.totalPayment ? `LKR ${parseFloat(a.totalPayment).toFixed(2)}` : "LKR 500.00",
          status: a.paymentStatus || "Pending"
        }));
      }

      const combined = [...standardAppts, ...opdAppts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setPatientHistoryList(combined);
    } catch (e) {
      console.error("Error fetching patient history:", e);
    } finally {
      setIsLoadingHistory(false);
    }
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

  // Register Patient
  const handleRegister = async (e) => {
    if (e) e.preventDefault();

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
      const todayStr = new Date().toISOString().split("T")[0];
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

      // 3. Post transaction to Consultation Billing (billing page -> consultation -> consultation transactions)
      const billingPayload = {
        patientName: finalPatientName,
        doctorName: "OPD",
        appointmentId: finalPatientId,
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

      if (res.ok) {
        Swal.fire({
          title: isExistingPatient ? "OPD Room Assigned & Appointment Saved!" : "Patient Registered & OPD Room Assigned!",
          text: `OPD Appointment #${opdAppointmentForm.appointmentNo} successfully assigned to ${assignedRoom} for ${finalPatientName}.`,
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
    <div className="min-h-full bg-[#F8FAFC] pb-12 font-['Inter',sans-serif]">
      {/* Title Header Section */}
      <div className="px-8 py-6 flex items-center justify-between bg-[#F8FAFC]">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">New Patient Entry</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Complete all mandatory sections to generate a unique patient record.</p>
        </div>

        <button
          type="button"
          onClick={handleOpenRegisteredPatientsModal}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-sm font-bold rounded-lg shadow-md transition-all font-['Inter',sans-serif]"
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
                    <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Inter',sans-serif]">Basic Information</h2>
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                                confirmButtonColor: "#001261"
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
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal appearance-none ${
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
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Inter',sans-serif]">Contact Details</h2>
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                    className={`w-full h-[86px] px-4 py-3 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] resize-none ${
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
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Inter',sans-serif]">Emergency Contact</h2>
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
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
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal appearance-none ${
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
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.emergencyPhone ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.emergencyPhone && <p className="text-xs text-red-500 font-medium">{errors.emergencyPhone}</p>}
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
                className="flex items-center gap-2 px-6 py-2.5 bg-[#001261] hover:bg-[#000a3a] disabled:bg-slate-400 rounded-lg text-sm font-bold text-white transition shadow-md cursor-pointer"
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
                className="flex-1 py-2.5 bg-[#001261] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg transition shadow-md"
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
                className="px-6 py-2.5 bg-[#001261] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg transition shadow-md"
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
                    value={opdAppointmentForm.appointmentNo ? `#${opdAppointmentForm.appointmentNo}` : "#1"}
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
                    placeholder="Enter purpose of visit (e.g. General OPD Checkup, Fever)"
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
                    <option value="Online">Online</option>
                    <option value="Insurance">Insurance</option>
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
                  onClick={() => setOpdModalOpen(false)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-sm font-bold transition-colors cursor-pointer"
                >
                  Cancel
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
                    <span>Save OPD Appointment</span>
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

              {/* Search Bar */}
              <div className="relative min-w-[300px]">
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Registered Patients Table */}
            <div className="overflow-y-auto flex-1 my-4 border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 bg-slate-50 z-10">
                  <tr>
                    <th className="py-3 px-4">Patient ID</th>
                    <th className="py-3 px-4">Patient Name</th>
                    <th className="py-3 px-4">Contact Number</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Registered Date</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {filteredRegisteredPatients.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                        No registered patients found.
                      </td>
                    </tr>
                  ) : (
                    filteredRegisteredPatients.map((patient, idx) => {
                      const pId = patient.patientId || patient.nic || `HMS-PAT-${patient.id || idx+1}`;
                      const pName = patient.name || "—";
                      const contact = patient.mobileNumber || patient.phoneNumber || patient.emergencyContact || "—";
                      const email = patient.email || "—";
                      const regDate = patient.createdAt ? new Date(patient.createdAt).toISOString().split("T")[0] : (patient.registeredDate || new Date().toISOString().split("T")[0]);

                      return (
                        <tr key={patient.id || patient.patientId || idx} className="hover:bg-blue-50/30 transition-colors">
                          <td className="py-3 px-4 font-bold text-[#061E8A]">{pId}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{pName}</td>
                          <td className="py-3 px-4 font-medium text-slate-700">{contact}</td>
                          <td className="py-3 px-4 font-medium text-slate-600 truncate max-w-[180px]">{email}</td>
                          <td className="py-3 px-4 font-medium text-slate-600">{regDate}</td>
                          <td className="py-3 px-4 text-center">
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

            {/* Modal Footer */}
            <div className="flex items-center justify-end pt-3 border-t border-slate-100 shrink-0">
              <button
                onClick={() => setRegisteredPatientsModalOpen(false)}
                className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-lg transition"
              >
                Close
              </button>
            </div>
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

      {/* ── PATIENT APPOINTMENT & OPD HISTORY MODAL (LOGBOOK ICON) ── */}
      {historyModalOpen && selectedPatientForHistory && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-2xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-slate-900">{selectedPatientForHistory.name} - History Records</h3>
                  <p className="text-xs text-slate-500 font-medium">All past Consultation and OPD appointments for this patient</p>
                </div>
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 my-4 border border-slate-200 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
                  <tr>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Purpose / Notes</th>
                    <th className="py-3 px-4">Fee Amount</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {isLoadingHistory ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                        <Loader2 size={24} className="animate-spin mx-auto mb-2 text-[#061E8A]" />
                        <span>Loading patient history records...</span>
                      </td>
                    </tr>
                  ) : patientHistoryList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                        No past appointment or OPD history records found for this patient.
                      </td>
                    </tr>
                  ) : (
                    patientHistoryList.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            item.type === "OPD"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-blue-50 text-[#061E8A] border border-blue-200"
                          }`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{item.date}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">{item.purpose}</td>
                        <td className="py-3 px-4 font-bold text-slate-800">{item.amount}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
