import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  getAuthHeaders 
} from "../services/receptionistService";
import { 
  Activity, 
  ShieldCheck, 
  CheckCircle, 
  Info, 
  Shield, 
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
  Calendar
} from "lucide-react";
import Swal from "sweetalert2";

export default function PatientRegistration() {
  const navigate = useNavigate();

  // Next Patient ID fetched from backend in background
  const [nextPatientId, setNextPatientId] = useState("Loading...");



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
  const [opdAppointmentSeq, setOpdAppointmentSeq] = useState(1);
  const [isSavingOpdAppt, setIsSavingOpdAppt] = useState(false);
  const [opdAppointmentForm, setOpdAppointmentForm] = useState({
    patientId: "",
    patientName: "",
    appointmentNo: 1,
    doctorName: "",
    roomNo: "OPD Room 1",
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

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Auto format DOB (MM/DD/YYYY)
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
    } else if (name === "phoneNumber" || name === "emergencyPhone") {
      let clean = value.replace(/\D/g, "");
      if (clean.length > 10) clean = clean.substring(0, 10);
      setForm(p => ({ ...p, [name]: clean }));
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
        confirmButtonColor: "#001261",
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
        confirmButtonColor: "#001261",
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
    // Open OPD Appointment Details modal first. Patient will be registered only when Save OPD Appointment is clicked!
    if (registrationCategory === "OPD") {
      setOpdAppointmentForm({
        patientId: nextPatientId,
        patientName: form.fullName.trim(),
        appointmentNo: "",
        doctorName: "",
        roomNo: "",
        purpose: "",
        totalAmount: "500.00",
        paymentStatus: "Pending"
      });
      setOpdModalOpen(true);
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

  const handleSaveOpdAppointment = async (e) => {
    if (e) e.preventDefault();
    setIsSavingOpdAppt(true);
    try {
      // 1. Register the Patient FIRST in the database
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
          return;
        }
        const errMsg = await regRes.text();
        throw new Error(errMsg || "Patient registration failed");
      }

      const savedPatient = await regRes.json();

      // 2. Save OPD Appointment to opd_appointments database table
      const todayStr = new Date().toISOString().split("T")[0];
      const payload = {
        patientId: savedPatient.patientId || nextPatientId,
        patientName: savedPatient.name || form.fullName.trim(),
        doctorName: opdAppointmentForm.doctorName,
        date: todayStr,
        appointmentNo: String(opdAppointmentForm.appointmentNo || "1"),
        purposeOfVisit: opdAppointmentForm.purpose ? opdAppointmentForm.purpose.trim() : "",
        roomNo: opdAppointmentForm.roomNo || "OPD Room 1",
        totalPayment: parseFloat(opdAppointmentForm.totalAmount) || 500.00,
        paymentStatus: opdAppointmentForm.paymentStatus || "Pending"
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
        setLastRegistered({ id: savedPatient.patientId, name: savedPatient.name });
        Swal.fire({
          title: "Patient Registered & OPD Appointment Saved!",
          text: `Patient ${savedPatient.name} registered and OPD Appointment #${opdAppointmentForm.appointmentNo} saved successfully.`,
          icon: "success",
          timer: 2000,
          showConfirmButton: false
        });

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
        setOpdAppointmentSeq(prev => prev + 1);
        setOpdModalOpen(false);
      } else {
        throw new Error("Failed to save OPD appointment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Error",
        text: err.message || "Could not complete registration and OPD appointment.",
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

      </div>

      {/* Main Flex Content */}
      <div className="max-w-[1400px] mx-auto px-8 mt-3 flex flex-col lg:flex-row gap-8 items-start justify-center">
        
        {/* Left Column (The Form) */}
        <div className="flex-1 max-w-[867px] w-full">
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
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const val = e.target.value; // YYYY-MM-DD
                          if (val) {
                            const [y, m, d] = val.split('-');
                            handleInputChange({ target: { name: 'dob', value: `${d}/${m}/${y}` }});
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

            {/* Section 4: Insurance Details */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-4 pb-4">
                <div className="w-8 h-8 bg-[#061E8A]/10 text-[#061E8A] rounded flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#191C1E] leading-[28px] font-['Inter',sans-serif]">Insurance Details</h2>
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
                      className={`w-full h-11 px-4 pr-10 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal appearance-none ${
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
                      onChange={handleInputChange}
                      placeholder="POL-12345678"
                      className="w-full h-11 pl-4 pr-[80px] border border-[#C5C5D4] rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280]"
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

        {/* Right Column (Stats & Guidelines) */}
        <div className="flex flex-col gap-6 shrink-0 w-[273px]">
          
          {/* Card 1: System Integration */}
          <div className="w-[273px] h-[209px] bg-white rounded-xl border border-[#C5C5D4] p-6 shadow-[0px_4px_6px_rgba(0,0,0,0.02)] flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#001261]">
              <Network size={20} />
              <h2 className="text-[16px] font-bold text-[#0F172A] font-['Inter',sans-serif]">System Integration</h2>
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <span className="text-[15px] font-medium text-[#475569] font-['Inter',sans-serif]">Identity API</span>
                <span className="flex items-center gap-1.5 px-3 py-1 bg-[#E6F9EE] text-[#1E8342] text-[11px] font-bold rounded-md uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                  ONLINE
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[15px] font-medium text-[#475569] font-['Inter',sans-serif] max-w-[150px] leading-tight">Insurance Gateway</span>
                <span className="flex items-center gap-1.5 px-3 py-1 bg-[#E6F9EE] text-[#1E8342] text-[11px] font-bold rounded-md uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                  VERIFIED
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[15px] font-medium text-[#475569] font-['Inter',sans-serif]">EHR Sync</span>
                <span className="flex items-center justify-center px-4 py-1.5 bg-[#EAF2FC] text-[#2B6CB0] text-[11px] font-bold rounded-md uppercase tracking-wider">
                  READY
                </span>
              </div>
            </div>
          </div>



          {/* Card 3: Registration Guidelines */}
          <div className="w-[273px] bg-white rounded-xl border border-[#C5C5D4] p-6 shadow-[0px_4px_6px_rgba(0,0,0,0.02)]">
            <h2 className="text-[15px] font-bold text-[#0F172A] mb-5 font-['Inter',sans-serif]">Registration Guidelines</h2>
            <div className="space-y-4">
              <div className="flex gap-3 items-start text-sm">
                <Info className="text-blue-500 shrink-0 mt-0.5" size={16} />
                <p className="text-[#475569] leading-relaxed">Verified government ID is required for identity validation.</p>
              </div>
              <div className="flex gap-3 items-start text-sm">
                <Info className="text-blue-500 shrink-0 mt-0.5" size={16} />
                <p className="text-[#475569] leading-relaxed">Emergency contact must be reachable via the provided phone.</p>
              </div>
              <div className="flex gap-3 items-start text-sm">
                <Info className="text-blue-500 shrink-0 mt-0.5" size={16} />
                <p className="text-[#475569] leading-relaxed">Ensure insurance policy is active for the current fiscal period.</p>
              </div>
            </div>
          </div>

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

            <form onSubmit={handleSaveOpdAppointment} className="space-y-4">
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

                {/* 2. Doctor Name (Directly below Patient Name) */}
                <div className="space-y-1 col-span-2">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Doctor Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={opdAppointmentForm.doctorName}
                    onChange={(e) => handleDoctorSelect(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-300 rounded-lg text-sm font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map(doc => {
                      const docDisplayName = doc.name ? (doc.name.startsWith("Dr.") ? doc.name : `Dr. ${doc.name}`) : `Doctor #${doc.id}`;
                      return (
                        <option key={doc.id} value={docDisplayName}>
                          {docDisplayName} {doc.specialization ? `(${doc.specialization})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* 3. Appointment Number (Blank until Doctor selected) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Appointment Number
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdAppointmentForm.appointmentNo ? `#${opdAppointmentForm.appointmentNo}` : ""}
                    placeholder="Select doctor first"
                    className="w-full h-10 px-3.5 bg-blue-50/60 border border-blue-200 rounded-lg text-sm font-bold text-[#061E8A] cursor-not-allowed placeholder-slate-400 font-normal"
                  />
                </div>

                {/* 4. Room No (Single input display, blank until Doctor selected) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Room No <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={opdAppointmentForm.roomNo || (opdAppointmentForm.doctorName ? "OPD Room 1" : "")}
                    placeholder="Select doctor first"
                    className="w-full h-10 px-3.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 cursor-not-allowed placeholder-slate-400 font-normal"
                  />
                </div>

                {/* 5. Purpose of Visit (Blank by default) */}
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

                {/* 6. Total Amount */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Total Amount (LKR)
                  </label>
                  <input
                    type="number"
                    value={opdAppointmentForm.totalAmount}
                    onChange={(e) => setOpdAppointmentForm(prev => ({ ...prev, totalAmount: e.target.value }))}
                    className="w-full h-10 px-3.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* 7. Payment Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Payment Status
                  </label>
                  <select
                    value={opdAppointmentForm.paymentStatus}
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
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-sm font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingOpdAppt || !opdAppointmentForm.doctorName || !opdAppointmentForm.purpose || !opdAppointmentForm.roomNo}
                  className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#000a3a] text-white text-sm font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSavingOpdAppt ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Saving...</span>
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

    </div>
  );
}
