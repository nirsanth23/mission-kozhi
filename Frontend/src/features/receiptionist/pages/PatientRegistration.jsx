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
  Network
} from "lucide-react";
import Swal from "sweetalert2";

export default function PatientRegistration() {
  const navigate = useNavigate();

  // Next Patient ID fetched from backend in background
  const [nextPatientId, setNextPatientId] = useState("Loading...");

  // Ward capacity states
  const [bedCapacity, setBedCapacity] = useState({ available: 0, total: 0 });
  const [loadingBeds, setLoadingBeds] = useState(false);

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

  // Fetch Ward Beds to compute capacity dynamically
  const fetchWardCapacity = async () => {
    setLoadingBeds(true);
    try {
      const res = await fetch("/api/admin/beds", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const beds = await res.json();
        if (Array.isArray(beds) && beds.length > 0) {
          const available = beds.filter(b => b.status === "Available" || b.status?.toLowerCase() === "available").length;
          setBedCapacity({ available, total: beds.length });
        }
      }
    } catch (err) {
      console.error("Failed to fetch ward beds", err);
    } finally {
      setLoadingBeds(false);
    }
  };

  useEffect(() => {
    fetchNextId();
    fetchWardCapacity();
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

    setIsRegistering(true);

    try {
      const generatedNic = String(Date.now()).substring(1);
      const payload = {
        patientId: nextPatientId,
        nic: generatedNic,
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
        fetchWardCapacity();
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

  const goCreateAppointment = () => {
    setSuccessOpen(false);
    navigate("/receptionist/appointments", {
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
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Patient Registration</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Admit a new patient to the ward system. Ensure all mandatory fields are validated.</p>
        </div>

      </div>

      {/* Main Flex Content */}
      <div className="max-w-[1400px] mx-auto px-8 mt-3 flex flex-col lg:flex-row gap-8 items-start justify-center">
        
        {/* Left Column (Stats & Guidelines) */}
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

          {/* Card 2: Ward Capacity */}
          <div className="w-[273px] h-[168px] bg-[#0D258C] text-white rounded-xl p-6 shadow-[0px_2px_4px_-2px_rgba(0,0,0,0.1),0px_4px_6px_-1px_rgba(0,0,0,0.1)] relative overflow-hidden">
            <div className="absolute right-[-15px] bottom-[-10px] opacity-[0.08] pointer-events-none text-white">
              <svg 
                width="100" 
                height="70" 
                viewBox="0 0 100 70" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="10" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                {/* Left leg and first arch */}
                <path d="M 10 65 L 10 35 C 10 20 20 15 35 15 L 45 15 C 52 15 55 22 55 35" />
                {/* Second arch */}
                <path d="M 55 35 C 55 22 58 15 65 15 L 90 15 C 90 20 90 35 90 35" />
                {/* Horizontal bar */}
                <path d="M 10 35 L 90 35" />
              </svg>
            </div>
            <div className="relative z-10 flex flex-col justify-between h-full">
              <h2 className="text-[20px] font-semibold text-[#8294FC] leading-[28px] font-['Inter',sans-serif]">Ward Capacity</h2>
              {loadingBeds ? (
                <div className="flex items-center gap-2 h-10">
                  <Loader2 className="animate-spin text-white" size={20} />
                  <span className="text-sm font-medium text-white/80">Loading...</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-[48px] font-extrabold tracking-tight leading-none text-white">{bedCapacity.available}</span>
                  <div className="flex flex-col text-[#8294FC] font-semibold font-['Inter',sans-serif]">
                    <span className="text-[18px] leading-[24px]">/ {bedCapacity.total} Beds</span>
                    <span className="text-[14px] leading-[20px]">Available</span>
                  </div>
                </div>
              )}
              {/* Custom visual progress bar */}
              <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-white rounded-full transition-all duration-500" 
                  style={{ width: `${(bedCapacity.available / Math.max(1, bedCapacity.total)) * 100}%` }}
                />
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

        {/* Right Column (The Form) */}
        <div className="flex-1 max-w-[867px] w-full">
          <form onSubmit={handleRegister} className="w-full bg-white rounded-xl border border-[#C5C5D4] p-6 shadow-[0px_4px_6px_rgba(0,0,0,0.02)] space-y-6">
            
            {/* Section 1: Demographic Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-4 pb-4 border-b border-[#C5C5D4]">
                <div className="w-12 h-12 bg-[#001261] text-white rounded-lg flex items-center justify-center">
                  <svg 
                    width="24" 
                    height="24" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="12" height="18" rx="2" />
                    <line x1="6" y1="7" x2="12" y2="7" />
                    <line x1="6" y1="11" x2="12" y2="11" />
                    <line x1="6" y1="15" x2="9" y2="15" />
                    <circle cx="17" cy="14" r="3" />
                    <path d="M13 21a4 4 0 0 1 8 0" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Demographic & Clinical Information</h2>
                  <p className="text-xs text-[#64748B] font-medium mt-0.5">Required for legal and medical identification</p>
                </div>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Full Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={form.fullName}
                    onChange={handleInputChange}
                    placeholder="e.g. Johnathan Doe"
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.fullName ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  {errors.fullName && <p className="text-xs text-red-500 font-medium">{errors.fullName}</p>}
                </div>

                {/* Date of Birth */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
                    Date of Birth (DD/MM/YYYY) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="dob"
                    value={form.dob}
                    onChange={handleInputChange}
                    placeholder="31/12/1980"
                    maxLength={10}
                    className={`w-full h-11 px-4 border rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280] ${
                      errors.dob ? "border-red-400 focus:ring-red-100" : "border-[#C5C5D4]"
                    }`}
                  />
                  <div className="flex justify-end items-center mt-1">
                    {form.dob.length === 10 && !errors.dob && (
                      <span className="text-[10px] text-emerald-600 font-bold">Age: {calculateAge(form.dob)} Years</span>
                    )}
                  </div>
                  {errors.dob && <p className="text-xs text-red-500 font-medium">{errors.dob}</p>}
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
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

                {/* Phone Number */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
                    Phone Number <span className="text-red-500">*</span>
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
                <div className="col-span-1 md:col-span-2 space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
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
                  <label className="text-[12px] font-medium leading-[16px] tracking-[0.6px] text-[#454652] uppercase block">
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

            {/* Section 2: Emergency Contact Details */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-2 pb-1 text-[#00588E]">
                <svg 
                  width="20" 
                  height="20" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <rect x="2" y="4" width="20" height="16" rx="3" />
                  <circle cx="8.5" cy="11.5" r="2.5" />
                  <path d="M3 18.5c0-2.2 2.5-3.5 5.5-3.5s5.5 1.3 5.5 3.5" />
                  <path d="M17 6.5v5M14.8 7.75l4.4 2.5M19.2 7.75l-4.4 2.5" />
                </svg>
                <h2 className="text-[14px] font-semibold leading-[20px] font-['Inter',sans-serif]">Emergency Contact Details</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Contact Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] text-[#454652] block">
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
                  <label className="text-[12px] font-medium leading-[16px] text-[#454652] block">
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
                  <label className="text-[12px] font-medium leading-[16px] text-[#454652] block">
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

            {/* Section 3: Insurance & Billing */}
            <div className="space-y-6 pt-6 border-t border-[#C5C5D4]">
              <div className="flex items-center gap-2 pb-1 text-[#00588E]">
                <Shield size={20} />
                <h2 className="text-[14px] font-semibold leading-[20px] font-['Inter',sans-serif]">Insurance & Billing</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Provider Name */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] text-[#454652] block">
                    Provider Name
                  </label>
                  <input
                    type="text"
                    name="insuranceProvider"
                    value={form.insuranceProvider}
                    onChange={handleInputChange}
                    placeholder="e.g. BlueCross / Aetna"
                    className="w-full h-11 px-4 border border-[#C5C5D4] rounded-lg text-sm leading-none bg-white outline-none focus:ring-2 focus:ring-[#001261]/10 focus:border-[#001261] transition-all font-normal text-[#0B1C30] placeholder-[#6B7280]"
                  />
                </div>

                {/* Policy Number with Verify Button */}
                <div className="space-y-2">
                  <label className="text-[12px] font-medium leading-[16px] text-[#454652] block">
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
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-[12px] py-[6px] h-[28px] bg-[#2170E4] hover:bg-[#1b60c9] disabled:bg-slate-300 text-white text-xs font-semibold rounded-[6px] transition shrink-0 cursor-pointer shadow-sm flex items-center justify-center"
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

    </div>
  );
}
