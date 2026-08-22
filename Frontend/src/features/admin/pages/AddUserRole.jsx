import React, { useState } from "react";
import { UserPlus, Upload, X, CheckCircle2, Loader2, ChevronRight } from "lucide-react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import customSwal from "../../../utils/customSwal.js";
import * as adminService from "../../../services/adminService";
import Swal from 'sweetalert2';
import Breadcrumbs from "../components/Breadcrumbs";

const AddUserRole = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleFromUrl = searchParams.get("role") || "Doctor";
  const [role, setRole] = useState(roleFromUrl);
  const [profilePreview, setProfilePreview] = useState(null);
  const [licensePreview, setLicensePreview] = useState(null);
  const [uploading, setUploading] = useState({ profile: false, license: false, nic: false });

  const getMaxDobDate = () => {
    const today = new Date();
    const year = today.getFullYear() - 18;
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Common fields
  const [formData, setFormData] = useState({
    name: "",
    nic: "",
    dob: "",
    phoneCode: "+94",
    phone: "",
    email: "",
    profilePic: "",
    licensePic: "",
    nicImage: "",
    specialization: "General Medicine",
    licenseNumber: "",
    lab: "Hematology Lab",
    ward: "General Ward",
    nurseType: "Normal Nurse",
    nurseCategory: "",
    departmentType: "",
    departmentId: "",
    departmentName: "",
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [otpState, setOtpState] = useState({
    sent: false,
    verified: false,
    code: "",
    verifying: false
  });
  const [resendTimer, setResendTimer] = useState(0);
  const [expiryTimer, setExpiryTimer] = useState(0);

  React.useEffect(() => {
    let interval;
    if (resendTimer > 0 || expiryTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev > 0 ? prev - 1 : 0);
        setExpiryTimer(prev => prev > 0 ? prev - 1 : 0);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer, expiryTimer]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // List of available laboratories
  const [labs, setLabs] = useState([
    "Hematology Lab",
    "Biochemistry Lab",
    "Microbiology Lab",
    "Pathology Lab",
    "Immunology Lab",
  ]);

  const [specializations, setSpecializations] = useState([]);
  const [departments, setDepartments] = useState([]);
  
  React.useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const res = await adminService.getSpecializations();
        setSpecializations(res.data);
        if (res.data.length > 0 && !formData.specialization) {
          setFormData(prev => ({ ...prev, specialization: res.data[0] }));
        }
      } catch (err) {
        console.error("Failed to fetch specializations", err);
        setSpecializations([
          "General Medicine", "Cardiology", "Neurology", "Pediatrics",
          "Orthopedics", "Dermatology", "Oncology", "Psychiatry", "General Surgeon"
        ]);
      }

      try {
        const resLabs = await adminService.getLabs();
        if (resLabs.data && resLabs.data.length > 0) {
            setLabs(resLabs.data);
            if (!formData.lab) {
                setFormData(prev => ({ ...prev, lab: resLabs.data[0] }));
            }
        }
      } catch (err) {
        console.error("Failed to fetch labs", err);
      }

      try {
        const resDepts = await adminService.getDepartments();
        if (resDepts && Array.isArray(resDepts)) {
          setDepartments(resDepts);
        } else if (resDepts && resDepts.data && Array.isArray(resDepts.data)) {
          setDepartments(resDepts.data);
        }
      } catch (err) {
        console.error("Failed to fetch departments", err);
      }
    };
    fetchMetadata();
  }, []);

  const wards = [
    "General Ward",
    "ICU",
    "Emergency",
    "Pediatrics Ward",
    "Maternity Ward",
    "Surgical Ward",
    "Isolation Ward",
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "dob") {
      if (e.target.validity && e.target.validity.badInput) {
        e.target.value = formData.dob || "";
        return;
      }
      if (value && value.split('-')[0].length > 4) {
        e.target.value = formData.dob || ""; 
        return;
      }
    }

    if (name === "phone") {
      const numbersOnly = value.replace(/\D/g, '').slice(0, 9);
      setFormData((prev) => ({ ...prev, [name]: numbersOnly }));
      if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
      return;
    }

    if (name === "nurseCategory") {
      const nurseCategoryToDeptType = {
        HEAD_NURSE: "Nursing Administration",
        STAFF_NURSE: "Clinical Department",
        OT_NURSE: "Surgical & Theatre Services",
        ICU_NURSE: "Emergency & Critical Care",
        DRESSING_NURSE: "Dressing & Wound Care Services",
        OUTPATIENT_NURSE: "Outpatient & Ambulatory Care",
      };
      const deptType = nurseCategoryToDeptType[value] || "";
      setFormData((prev) => ({
        ...prev,
        nurseCategory: value,
        nurseType: value,
        departmentType: deptType,
        departmentId: "",
        departmentName: "",
        ward: "",
      }));
      setErrors((prev) => ({
        ...prev,
        nurseCategory: null,
        departmentId: null,
      }));
      return;
    }

    if (name === "departmentId") {
      const selectedDept = departments.find(d => String(d.id) === String(value));
      setFormData((prev) => ({
        ...prev,
        departmentId: value,
        departmentName: selectedDept ? selectedDept.name : "",
      }));
      if (errors.departmentId) setErrors((prev) => ({ ...prev, departmentId: null }));
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleFileChange = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    if (type === "profile") setProfilePreview(previewUrl);
    else setLicensePreview(previewUrl);

    setUploading(prev => ({ ...prev, [type]: true }));
    try {
      const result = await adminService.uploadFile(file, type);
      setFormData(prev => ({
        ...prev,
        [type === "profile" ? "profilePic" : "nicImage"]: result.url
      }));
    } catch (err) {
      console.error("Upload failed", err);
      customSwal.error('Upload failed: File size too large or invalid format');
    } finally {
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    const oldNicRegex = /^\d{9}[vVxX]$/;
    const newNicRegex = /^\d{12}$/;
    if (!oldNicRegex.test(formData.nic) && !newNicRegex.test(formData.nic)) {
      newErrors.nic = "NIC must be 9 digits + V/X or 12 digits";
    }

    if (formData.phone.length !== 9) {
      newErrors.phone = "Phone number must be exactly 9 digits";
    }

    if (!formData.dob) {
      newErrors.dob = "Date of birth is required";
    } else {
      const dobDate = new Date(formData.dob);
      const maxDate = new Date();
      maxDate.setFullYear(maxDate.getFullYear() - 18);
      if (dobDate > maxDate) {
        newErrors.dob = "Staff member must be at least 18 years old";
      }
    }

    if (role === "Nurse") {
      if (!formData.nurseCategory) {
        newErrors.nurseCategory = "Nurse Category is required";
      }
      if (!formData.departmentId) {
        newErrors.departmentId = "Department is required";
      }
    }

    if (role === "Doctor") {
      const sanitizedDocLicense = (formData.licenseNumber || "").trim().toUpperCase().replace(/\s+/g, "");
      const docLicenseRegex = /^([A-Z]{1,3}[-/]?)?\d{3,6}$/;
      if (!sanitizedDocLicense) {
        newErrors.licenseNumber = "Medical License Number is required";
      } else if (!docLicenseRegex.test(sanitizedDocLicense)) {
        newErrors.licenseNumber = "Invalid license format. Must be 3-6 digits (e.g., 12345 or MD/12345)";
      }
    }

    if (role === "Pharmacist") {
      const sanitizedPhrLicense = (formData.licenseNumber || "").trim().toUpperCase().replace(/\s+/g, "");
      const phrLicenseRegex = /^(SLMC\/PH\/|PH\/|PHC-|[A-Z]{1,3}[-/]?)?\d{3,6}$/;
      if (!sanitizedPhrLicense) {
        newErrors.licenseNumber = "Pharmacy License Number is required";
      } else if (!phrLicenseRegex.test(sanitizedPhrLicense)) {
        newErrors.licenseNumber = "Invalid license format. Must be 3-6 digits or with prefix (e.g., 4321, PH/4321, or SLMC/PH/4321)";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setErrors((prev) => ({ ...prev, email: "Please enter a valid email address first" }));
      return;
    }

    setLoading(true);
    try {
      await adminService.sendOtp(formData.email);
      setOtpState(prev => ({ ...prev, sent: true, code: "" }));
      setResendTimer(60);
      setExpiryTimer(300);
      customSwal.success('OTP sent! Please check your email for the code.');
    } catch (err) {
      console.error("Failed to send OTP", err);
      if (err.response?.data?.error) {
        setErrors((prev) => ({ ...prev, email: err.response.data.error }));
      } else {
        customSwal.error('Failed to connect to mail server');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpState.code || otpState.code.length !== 6) {
      customSwal.error('Please enter the full 6-digit code');
      return;
    }

    setOtpState(prev => ({ ...prev, verifying: true }));
    try {
      const res = await adminService.verifyOtp(formData.email, otpState.code);
      if (res.valid || res.message) { // Handle both response formats
        setOtpState(prev => ({ ...prev, verified: true }));
        setExpiryTimer(0);
        setResendTimer(0);
      }
    } catch (err) {
      console.error("OTP verification failed", err);
      customSwal.error('Invalid verification code');
    } finally {
      setOtpState(prev => ({ ...prev, verifying: false }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (!otpState.verified) {
      customSwal.error('Please verify your email to continue');
      return;
    }

    setLoading(true);
    try {
      const payload = { role, ...formData };
      if (role === "Nurse" || role === "Doctor") {
        payload.ward = null;
        payload.wardNumber = null;
        payload.wardCode = null;
      }
      const response = await adminService.registerUser(payload);
      customSwal.success(response.message || `Staff registered successfully (ID: ${response.generatedId})`);

      navigate(`/admin/management/users?role=${role}`);
    } catch (err) {
      console.error("Failed to register user", err);
      customSwal.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-6 font-sans">
      {/* Aligned Breadcrumbs and Title */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "User & Role Management", to: "/admin/management/users" },
              { label: "Add New Staff Member" }
            ]}
          />
          <h1 className="text-2xl font-bold text-[#061E8A] mt-1">Add New User Role</h1>
          <p className="text-[13px] text-gray-500 mt-1">Register a new staff member into the system</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">

        {/* Role Selection */}
        <div className="mb-8">
          <label className="block text-[13px] font-semibold text-gray-900 mb-3">Select user role</label>
          <div className="flex flex-wrap gap-3">
            {["Doctor", "Nurse", "Pharmacist", "Lab Technician", "Receptionist"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  if (r === "Nurse") {
                    setFormData(prev => ({
                      ...prev,
                      nurseCategory: "HEAD_NURSE",
                      nurseType: "HEAD_NURSE",
                      departmentType: "Nursing Administration",
                      departmentId: "",
                      departmentName: "",
                      ward: "",
                    }));
                  }
                }}
                className={`px-5 py-2.5 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${role === r
                  ? "bg-[#061E8A] text-white shadow-md shadow-[#061E8A]/15 border-transparent"
                  : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                  }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">

          {/* Left Column - Photos */}
          <div className="md:col-span-4 space-y-6">

            {/* Profile Picture */}
            <div>
              <label className="block text-[13px] font-semibold text-gray-900 mb-2">Profile Picture</label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-350 border-dashed rounded-xl hover:border-[#061E8A] transition-colors relative group">
                {profilePreview ? (
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden">
                    {uploading.profile && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                        <Loader2 className="animate-spin text-white" size={24} />
                      </div>
                    )}
                    <img src={profilePreview} alt="Profile" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfilePreview(null);
                        setFormData(prev => ({ ...prev, profilePic: "" }));
                      }}
                      className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm z-20"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-center">
                    {uploading.profile ? (
                      <div className="py-4">
                        <Loader2 className="animate-spin text-[#061E8A] mx-auto mb-2" size={24} />
                        <p className="text-[12px] text-gray-500">Uploading...</p>
                      </div>
                    ) : (
                      <>
                        <div className="mx-auto h-12 w-12 text-gray-400 flex items-center justify-center bg-gray-50 rounded-full">
                          <UserPlus size={24} />
                        </div>
                        <div className="flex text-[13px] text-gray-600 justify-center">
                          <label htmlFor="profile-upload" className="relative cursor-pointer bg-white rounded-md font-semibold text-[#061E8A] hover:text-[#04155f] focus-within:outline-none">
                            <span>Upload a file</span>
                            <input id="profile-upload" name="profile-upload" type="file" accept="image/*" className="sr-only" onChange={(e) => handleFileChange(e, "profile")} />
                          </label>
                        </div>
                        <p className="text-[11px] text-gray-500">PNG, JPG up to 10MB</p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* License Picture / NIC Picture */}
            {["Doctor", "Nurse", "Pharmacist", "Lab Technician", "Receptionist"].includes(role) && (
              <div>
                <label className="block text-[13px] font-semibold text-gray-900 mb-2">
                  {role === "Nurse" || role === "Receptionist" ? "NIC Image" : `${role} License or NIC Image`}
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-305 border-dashed rounded-xl hover:border-[#061E8A] transition-colors relative">
                  {licensePreview ? (
                    <div className="relative w-full h-32 rounded-lg overflow-hidden bg-gray-50 flex items-center justify-center">
                      {(uploading.license || uploading.nic) && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-10">
                          <Loader2 className="animate-spin text-white" size={24} />
                        </div>
                      )}
                      <img src={licensePreview} alt="License" className="max-h-full max-w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => {
                          setLicensePreview(null);
                          setFormData(prev => ({ ...prev, nicImage: "" }));
                        }}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm z-20"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center">
                      {(uploading.license || uploading.nic) ? (
                        <div className="py-4">
                          <Loader2 className="animate-spin text-[#061E8A] mx-auto mb-2" size={24} />
                          <p className="text-[12px] text-gray-500">Uploading...</p>
                        </div>
                      ) : (
                        <>
                          <div className="mx-auto h-12 w-12 text-gray-400 flex items-center justify-center bg-gray-50 rounded-full">
                            <Upload size={20} />
                          </div>
                          <div className="flex text-[13px] text-gray-600 justify-center">
                            <label htmlFor="license-upload" className="relative cursor-pointer bg-white rounded-md font-semibold text-[#061E8A] hover:text-[#04155f] focus-within:outline-none">
                              <span>Upload document</span>
                              <input id="license-upload" name="license-upload" type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => handleFileChange(e, (role === "Nurse" || role === "Receptionist") ? "nic" : "license")} />
                            </label>
                          </div>
                          <p className="text-[11px] text-gray-500">Image or PDF</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Form Fields */}
          <div className="md:col-span-8 space-y-5">
            <h2 className="text-[15px] font-bold text-[#061E8A] border-b border-gray-100 pb-2">Personal Information</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Dr. John Doe"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">NIC Number *</label>
                <input
                  type="text"
                  name="nic"
                  value={formData.nic}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. 199012345678 or 901234567V"
                  maxLength={12}
                  className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.nic ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                    }`}
                />
                {errors.nic && <p className="text-red-500 text-[12px] mt-1">{errors.nic}</p>}
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">Date of Birth *</label>
                <input
                  type="date"
                  name="dob"
                  value={formData.dob}
                  onChange={handleInputChange}
                  max={getMaxDobDate()}
                  min="1900-01-01"
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                />
                {errors.dob && <p className="text-red-500 text-[12px] mt-1">{errors.dob}</p>}
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">Phone Number *</label>
                <div className="flex gap-2">
                  <select
                    name="phoneCode"
                    value={formData.phoneCode}
                    onChange={handleInputChange}
                    className="w-[70px] px-2 py-2.5 border border-gray-300 rounded-[10px] text-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                  >
                    <option value="+94">+94</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                    <option value="+91">+91</option>
                  </select>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    placeholder="771234567"
                    className={` w-full flex-1 px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.phone ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                      }`}
                  />
                </div>
                {errors.phone && <p className="text-red-500 text-[12px] mt-1">{errors.phone}</p>}
              </div>

              <div className="md:col-span-2">
                <label className="block text-[13px] font-semibold text-gray-700 mb-1">Email Address * {otpState.verified && <span className="text-green-500 font-bold ml-1">(Verified)</span>}</label>
                <div className="flex gap-2 relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={(e) => {
                      handleInputChange(e);
                      setOtpState({ sent: false, verified: false, code: "", verifying: false });
                      setResendTimer(0);
                      setExpiryTimer(0);
                    }}
                    disabled={otpState.verified}
                    required
                    placeholder="e.g. user@hospital.com"
                    className={`flex-1 px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.email ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                      } ${otpState.verified ? "bg-gray-50 text-gray-500" : "bg-white"}`}
                  />

                  {!otpState.verified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading || !formData.email || (otpState.sent && resendTimer > 0)}
                      className="px-4 py-2.5 bg-[#061E8A] text-white rounded-[10px] text-[13px] font-semibold hover:bg-[#04155f] disabled:opacity-50 transition-colors flex items-center justify-center min-w-[100px] cursor-pointer"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : (
                        otpState.sent 
                          ? (resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP") 
                          : "Send OTP"
                      )}
                    </button>
                  )}
                </div>
                {otpState.sent && !otpState.verified && (
                  <div className="flex justify-end mt-1">
                    <div className="w-[100px] flex justify-center">
                      {expiryTimer > 0 ? (
                         <span className="text-[11px] font-bold text-red-500">
                           Expires in {formatTime(expiryTimer)}
                         </span>
                      ) : (
                         <span className="text-[11px] font-bold text-red-500">
                           OTP Expired
                         </span>
                      )}
                    </div>
                  </div>
                )}
                {errors.email && <p className="text-red-500 text-[12px] mt-1">{errors.email}</p>}

                {otpState.sent && !otpState.verified && (
                  <div className="mt-3 p-4 bg-blue-50/50 border border-blue-100 rounded-[10px] flex items-center gap-3 relative">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit code"
                      value={otpState.code}
                      onChange={(e) => setOtpState(prev => ({ ...prev, code: e.target.value.replace(/\D/g, '') }))}
                      disabled={expiryTimer === 0}
                      className="w-full max-w-[180px] px-3 py-2 border border-blue-200 rounded-md text-[14px] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 tracking-widest text-center bg-white disabled:bg-gray-100 disabled:text-gray-400"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpState.verifying || otpState.code.length !== 6 || expiryTimer === 0}
                      className="px-4 py-2 bg-[#061E8A] text-white rounded-md text-[13px] font-semibold hover:bg-[#04155f] disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      {otpState.verifying ? <Loader2 size={14} className="animate-spin" /> : "Verify Code"}
                    </button>
                  </div>
                )}

                {otpState.verified && (
                  <div className="mt-2 text-[12px] text-green-600 flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={14} /> Email verified successfully
                  </div>
                )}
              </div>
            </div>

            {/* Role Specific Fields */}
            {role === "Doctor" && (
              <>
                <h2 className="text-[15px] font-bold text-[#061E8A] border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Specialization *</label>
                    <div className="relative">
                      <select
                        name="specialization"
                        value={formData.specialization}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] bg-white"
                      >
                        {specializations.map(spec => (
                          <option key={spec} value={spec}>{spec}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Medical License Number *</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. 12345 or MD/12345"
                      className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${
                        errors.licenseNumber ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                      }`}
                    />
                    {errors.licenseNumber && <p className="text-red-500 text-[12px] mt-1">{errors.licenseNumber}</p>}
                  </div>
                </div>
              </>
            )}

            {role === "Nurse" && (
              <>
                <h2 className="text-[15px] font-bold text-[#061E8A] border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Nurse Category *</label>
                    <div className="relative">
                      <select
                        name="nurseCategory"
                        value={formData.nurseCategory || ""}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] bg-white ${
                          errors.nurseCategory ? "border-red-500" : "border-gray-300"
                        }`}
                      >
                        <option value="">-- Select Nurse Category --</option>
                        <option value="HEAD_NURSE">HEAD_NURSE</option>
                        <option value="STAFF_NURSE">STAFF_NURSE</option>
                        <option value="OT_NURSE">OT_NURSE</option>
                        <option value="ICU_NURSE">ICU_NURSE</option>
                        <option value="DRESSING_NURSE">DRESSING_NURSE</option>
                        <option value="OUTPATIENT_NURSE">OUTPATIENT_NURSE</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                    {errors.nurseCategory && <p className="text-red-500 text-[12px] mt-1">{errors.nurseCategory}</p>}
                  </div>

                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Department Type</label>
                    <input
                      type="text"
                      name="departmentType"
                      value={formData.departmentType || ""}
                      readOnly
                      placeholder="Auto-mapped from Category"
                      className="w-full px-4 py-2.5 border border-gray-200 bg-gray-50 rounded-[10px] text-[14px] text-gray-500 font-semibold outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Department *</label>
                    <div className="relative">
                      <select
                        name="departmentId"
                        value={formData.departmentId || ""}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] bg-white ${
                          errors.departmentId ? "border-red-500" : "border-gray-300"
                        }`}
                      >
                        <option value="">-- Select Department --</option>
                        {departments
                          .filter(dept => dept.type === formData.departmentType)
                          .map(dept => (
                            <option key={dept.id} value={dept.id}>{dept.name} ({dept.code})</option>
                          ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                    {errors.departmentId && <p className="text-red-500 text-[12px] mt-1">{errors.departmentId}</p>}
                  </div>
                </div>
              </>
            )}

            {role === "Pharmacist" && (
              <>
                <h2 className="text-[15px] font-bold text-[#061E8A] border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Pharmacy License Number *</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. 4321, PH/4321, or SLMC/PH/4321"
                      className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${
                        errors.licenseNumber ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#061E8A]/10 focus:border-[#061E8A]"
                      }`}
                    />
                    {errors.licenseNumber && <p className="text-red-500 text-[12px] mt-1">{errors.licenseNumber}</p>}
                  </div>
                </div>
              </>
            )}

            {role === "Lab Technician" && (
              <>
                <h2 className="text-[15px] font-bold text-[#061E8A] border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-semibold text-gray-700 mb-1">Assigned Lab *</label>
                    <div className="relative">
                      <select
                        name="lab"
                        value={formData.lab}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] bg-white"
                      >
                        {labs.map(l => (
                          <option key={l} value={l}>{l}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="flex items-center gap-2 px-5 py-2.5 bg-white text-slate-600 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploading.profile || uploading.license || uploading.nic}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl text-xs font-bold shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                <span>{`Register ${role}`}</span>
              </button>
            </div>

          </div>
        </div>
      </form>
    </div>
  );
};

export default AddUserRole;
