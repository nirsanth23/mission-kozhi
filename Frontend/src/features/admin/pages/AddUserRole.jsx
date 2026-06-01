import React, { useState } from "react";
import { UserPlus, Upload, Calendar as CalendarIcon, X, CheckCircle2, Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import Swal from 'sweetalert2';

import * as adminService from "../../../services/adminService";

const AddUserRole = () => {
  const navigate = useNavigate(); // Hook for navigation
  const [searchParams] = useSearchParams(); // Hook to read URL query parameters
  const roleFromUrl = searchParams.get("role") || "Doctor";
  const [role, setRole] = useState(roleFromUrl); // Currently selected user role
  const [profilePreview, setProfilePreview] = useState(null); // Local URL for profile picture preview
  const [licensePreview, setLicensePreview] = useState(null); // Local URL for license/NIC preview
  const [uploading, setUploading] = useState({ profile: false, license: false, nic: false }); // Tracks file upload status


  // Premium Hospital-Themed Alert Mixin
  const HospitalAlert = Swal.mixin({
    width: '320px',
    padding: '1.5rem',
    color: '#0f172a',
    borderRadius: '12px',
    confirmButtonColor: '#4fc3f7',
    confirmButtonText: 'Continue',
    customClass: {
      popup: 'shadow-2xl border border-gray-100',
      title: 'text-xl font-bold tracking-tight',
      htmlContainer: 'text-sm text-gray-500 font-medium'
    },
    buttonsStyling: true,
    showClass: {
      popup: 'animate__animated animate__fadeIn animate__faster'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut animate__faster'
    }
  });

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
    // Doctor specific fields
    specialization: "General Medicine",
    licenseNumber: "",
    // Lab Tech specific fields
    lab: "Hematology Lab",
    // Ward specific fields (for Nurse and Doctor)
    ward: "General Ward",
  });

  const [errors, setErrors] = useState({}); // Stores form validation errors
  const [loading, setLoading] = useState(false); // Tracks global loading state
  const [otpState, setOtpState] = useState({ // Tracks OTP verification workflow
    sent: false,
    verified: false,
    code: "",
    verifying: false
  });

  // List of available laboratories
  const labs = [
    "Hematology Lab",
    "Biochemistry Lab",
    "Microbiology Lab",
    "Pathology Lab",
    "Immunology Lab",
  ];

  const [specializations, setSpecializations] = useState([]); // List of available medical specializations
  
  // Fetch specializations from the server on component mount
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
        // Fallback
        setSpecializations([
          "General Medicine", "Cardiology", "Neurology", "Pediatrics",
          "Orthopedics", "Dermatology", "Oncology", "Psychiatry"
        ]);
      }
    };
    fetchMetadata();
  }, []);

  
  // List of available hospital wards
  const wards = [
    "General Ward",
    "ICU",
    "Emergency",
    "Pediatrics Ward",
    "Maternity Ward",
    "Surgical Ward",
    "Isolation Ward",
  ];

  // Handles text input changes and input formatting
  const handleInputChange = (e) => {
    const { name, value } = e.target;

    //Allwoing only 9 numbers to type and wont allow text
    if (name === "phone") {
      const numbersOnly = value.replace(/\D/g, '').slice(0, 9);
      setFormData((prev) => ({ ...prev, [name]: numbersOnly }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    // Clear error when user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  // Handles file selection, generates local previews, and uploads to server
  const handleFileChange = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    // 1. Show local preview immediately
    const previewUrl = URL.createObjectURL(file);
    if (type === "profile") setProfilePreview(previewUrl);
    else setLicensePreview(previewUrl);

    // 2. Upload to server
    setUploading(prev => ({ ...prev, [type]: true }));
    try {
      const result = await adminService.uploadFile(file, type);
      setFormData(prev => ({
        ...prev,
        [type === "profile" ? "profilePic" : "nicImage"]: result.url
      }));
    } catch (err) {
      console.error("Upload failed", err);

      HospitalAlert.fire({
        icon: 'error',
        title: 'Upload Error',
        text: 'File size too large or invalid format',
        confirmButtonText: 'Try Again'
      });

    } finally {
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  // Validates form fields
  const validateForm = () => {
    const newErrors = {};

    // 1. Email Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // 2. NIC Validation (Sri Lanka: 10 chars ending in v/V/x/X OR 12 digits)
    const oldNicRegex = /^\d{9}[vVxX]$/;
    const newNicRegex = /^\d{12}$/;
    if (!oldNicRegex.test(formData.nic) && !newNicRegex.test(formData.nic)) {
      newErrors.nic = "NIC must be 9 digits + V/X or 12 digits";
    }

    // 3. Phone Validation (9 digits - since 0 is replaced by country code)
    if (formData.phone.length !== 9) {
      newErrors.phone = "Phone number must be exactly 9 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Initiates OTP sending process to the user's email
  const handleSendOtp = async () => {
    // 1. Email Validation just for the OTP send step
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setErrors((prev) => ({ ...prev, email: "Please enter a valid email address first" }));
      return;
    }

    setLoading(true);
    try {
      await adminService.sendOtp(formData.email);
      setOtpState(prev => ({ ...prev, sent: true }));

      HospitalAlert.fire({
        icon: 'success',
        title: 'OTP Sent',
        text: 'Check your email for code',
        timer: 3000,
        showConfirmButton: false
      });

    } catch (err) {
      console.error("Failed to send OTP", err);
      if (err.response?.data?.error) {
        setErrors((prev) => ({ ...prev, email: err.response.data.error }));
      } else {

        HospitalAlert.fire({
          icon: 'error',
          title: 'System Error',
          text: 'Failed to connect to mail server'
        });

      }
    } finally {
      setLoading(false);
    }
  };

  // Verifies the entered OTP code against the server
  const handleVerifyOtp = async () => {
    if (!otpState.code || otpState.code.length !== 6) {
      HospitalAlert.fire({
        icon: 'warning',
        title: 'Incomplete',
        text: 'Please enter the full 6-digit code'
      });
      return;
    }

    setOtpState(prev => ({ ...prev, verifying: true }));
    try {
      const res = await adminService.verifyOtp(formData.email, otpState.code);
      if (res.valid) {
        setOtpState(prev => ({ ...prev, verified: true }));
      }
    } catch (err) {
      console.error("OTP verification failed", err);
      HospitalAlert.fire({
        icon: 'error',
        title: 'Invalid Code',
        text: 'Verification failed'
      });
    } finally {
      setOtpState(prev => ({ ...prev, verifying: false }));
    }
  };

  // Handles the final form submission to register the new user
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (!otpState.verified) {
      HospitalAlert.fire({
        icon: 'info',
        title: 'Verification',
        text: 'Verify your email to continue'
      });
      return;
    }

    setLoading(true);
    try {
      const payload = { role, ...formData };
      const response = await adminService.registerUser(payload);

      HospitalAlert.fire({
        icon: 'success',
        title: 'Staff Registered',
        html: `<div class="mt-2"><p class="font-bold text-gray-900">${response.message}</p><p class="mt-4 text-[13px] bg-gray-50 p-3 rounded-xl border border-gray-100 font-mono text-[#4fc3f7]">ID: ${response.generatedId}</p></div>`,
        confirmButtonText: 'Done'
      });

      // After success, navigate to the respective management page
      if (role === "Doctor") navigate("/admin/management/doctors");
      else if (role === "Nurse") navigate("/admin/management/nurses");
      else if (role === "Pharmacist") navigate("/admin/management/pharmacists");
      else if (role === "Lab Technician") navigate("/admin/management/lab-technicians");
      else if (role === "Receptionist") navigate("/admin/management/receptionists");
    } catch (err) {
      console.error("Failed to register user", err);
      if (err.response?.data?.error) {
        HospitalAlert.fire({
          icon: 'error',
          title: 'Registration Failed',
          text: err.response.data.error
        });
      } else {
        HospitalAlert.fire({
          icon: 'error',
          title: 'Error',
          text: 'Unknown error occurred'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[24px] font-bold text-gray-900">Add New User Role</h1>
          <p className="text-[14px] text-gray-500">Register a new staff member into the system</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">

        {/* Role Selection */}
        <div className="mb-8">
          <label className="block text-[14px] font-semibold text-gray-900 mb-3">Select user role</label>
          <div className="flex flex-wrap gap-3">
            {["Doctor", "Nurse", "Pharmacist", "Lab Technician", "Receptionist"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`px-5 py-2.5 rounded-full text-[14px] font-medium transition-all ${role === r
                  ? "bg-[#4FC3F7] text-white shadow-md border-transparent"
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
              <label className="block text-[14px] font-semibold text-gray-900 mb-2">Profile Picture</label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-[12px] hover:border-[#4FC3F7] transition-colors relative group">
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
                        <Loader2 className="animate-spin text-[#4FC3F7] mx-auto mb-2" size={24} />
                        <p className="text-[12px] text-gray-500">Uploading...</p>
                      </div>
                    ) : (
                      <>
                        <div className="mx-auto h-12 w-12 text-gray-400 flex items-center justify-center bg-gray-50 rounded-full">
                          <UserPlus size={24} />
                        </div>
                        <div className="flex text-[13px] text-gray-600 justify-center">
                          <label htmlFor="profile-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-[#4FC3F7] hover:text-[#39B0E6] focus-within:outline-none">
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
                <label className="block text-[14px] font-semibold text-gray-900 mb-2">
                  {role === "Nurse" || role === "Receptionist" ? "NIC Image" : `${role} License or NIC Image`}
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-[12px] hover:border-[#4FC3F7] transition-colors relative">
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
                          <Loader2 className="animate-spin text-[#4FC3F7] mx-auto mb-2" size={24} />
                          <p className="text-[12px] text-gray-500">Uploading...</p>
                        </div>
                      ) : (
                        <>
                          <div className="mx-auto h-12 w-12 text-gray-400 flex items-center justify-center bg-gray-50 rounded-full">
                            <Upload size={20} />
                          </div>
                          <div className="flex text-[13px] text-gray-600 justify-center">
                            <label htmlFor="license-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-[#4FC3F7] hover:text-[#39B0E6] focus-within:outline-none">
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
            <h2 className="text-[16px] font-semibold text-gray-900 border-b border-gray-100 pb-2">Personal Information</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Dr. John Doe"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-1">NIC Number *</label>
                <input
                  type="text"
                  name="nic"
                  value={formData.nic}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. 199012345678 or 987654321V"
                  className={`w-full px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.nic ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#4FC3F7]"
                    }`}
                />
                {errors.nic && <p className="text-red-500 text-[12px] mt-1">{errors.nic}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-medium text-gray-700 mb-1">Date of Birth *</label>
                <div className="relative">
                  <input
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    required
                    className="w-full pl-5 pr-10 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-1">Phone Number *</label>
                <div className="flex gap-2">
                  <select
                    name="phoneCode"
                    value={formData.phoneCode}
                    onChange={handleInputChange}
                    className="w-[60px] px-2 py-2.5 border border-gray-300 rounded-[10px] text-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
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
                    className={` w-full flex-1 px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.phone ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#4FC3F7]"
                      }`}
                  />
                </div>
                {errors.phone && <p className="text-red-500 text-[12px] mt-1">{errors.phone}</p>}
              </div>

              <div className="md:col-span-2">
                <label className="block text-[13px] font-medium text-gray-700 mb-1">Email Address * {otpState.verified && <span className="text-green-500 font-bold ml-1">(Verified)</span>}</label>
                <div className="flex gap-2 relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={(e) => {
                      handleInputChange(e);
                      // Reset OTP state if email changes
                      setOtpState({ sent: false, verified: false, code: "", verifying: false });
                    }}
                    disabled={otpState.verified}
                    required
                    placeholder="e.g. user@hospital.com"
                    className={`flex-1 px-4 py-2.5 border rounded-[10px] text-[14px] focus:outline-none focus:ring-2 ${errors.email ? "border-red-500 focus:ring-red-200" : "border-gray-300 focus:ring-[#4FC3F7]"
                      } ${otpState.verified ? "bg-gray-50 text-gray-500" : "bg-white"}`}
                  />

                  {!otpState.verified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading || !formData.email}
                      className="px-4 py-2.5 bg-gray-900 text-white rounded-[10px] text-[13px] font-medium hover:bg-gray-800 disabled:opacity-50 transition-colors flex items-center justify-center min-w-[100px]"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : (otpState.sent ? "Resend OTP" : "Send OTP")}
                    </button>
                  )}
                </div>
                {errors.email && <p className="text-red-500 text-[12px] mt-1">{errors.email}</p>}

                {/* OTP Verification Box */}
                {otpState.sent && !otpState.verified && (
                  <div className="mt-3 p-4 bg-blue-50 border border-blue-100 rounded-[10px] flex items-center gap-3">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Enter 6-digit code"
                      value={otpState.code}
                      onChange={(e) => setOtpState(prev => ({ ...prev, code: e.target.value.replace(/\D/g, '') }))}
                      className="w-full max-w-[180px] px-3 py-2 border border-blue-200 rounded-md text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] tracking-widest text-center bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpState.verifying || otpState.code.length !== 6}
                      className="px-4 py-2 bg-[#4FC3F7] text-white rounded-md text-[13px] font-medium hover:bg-[#39B0E6] disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm"
                    >
                      {otpState.verifying ? <Loader2 size={14} className="animate-spin" /> : "Verify Code"}
                    </button>
                  </div>
                )}

                {otpState.verified && (
                  <div className="mt-2 text-[12px] text-green-600 flex items-center gap-1 font-medium z-10">
                    <CheckCircle2 size={14} /> Email verified successfully
                  </div>
                )}
              </div>
            </div>

            {/* Role Specific Fields */}
            {role === "Doctor" && (
              <>
                <h2 className="text-[16px] font-semibold text-gray-900 border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Specialization *</label>
                    <div className="relative">
                      <select
                        name="specialization"
                        value={formData.specialization}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] bg-white"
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
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Medical License Number *</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. SLMC-12345"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                    />
                  </div>

                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Assigned Ward *</label>
                    <div className="relative">
                      <select
                        name="ward"
                        value={formData.ward}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] bg-white"
                      >
                        {wards.map(w => (
                          <option key={w} value={w}>{w}</option>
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

            {role === "Nurse" && (
              <>
                <h2 className="text-[16px] font-semibold text-gray-900 border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Assigned Ward *</label>
                    <div className="relative">
                      <select
                        name="ward"
                        value={formData.ward}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] bg-white"
                      >
                        {wards.map(w => (
                          <option key={w} value={w}>{w}</option>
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

            {role === "Pharmacist" && (
              <>
                <h2 className="text-[16px] font-semibold text-gray-900 border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Pharmacy License Number *</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. PHC-76543"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                    />
                  </div>
                </div>
              </>
            )}

            {role === "Lab Technician" && (
              <>
                <h2 className="text-[16px] font-semibold text-gray-900 border-b border-gray-100 pb-2 mt-8 pt-4">Professional Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1">Assigned Lab *</label>
                    <div className="relative">
                      <select
                        name="lab"
                        value={formData.lab}
                        onChange={handleInputChange}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] appearance-none focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] bg-white"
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
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-[10px] text-[14px] font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploading.profile || uploading.license || uploading.nic}
                className="px-8 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium shadow-sm hover:bg-[#39B0E6] hover:shadow-md transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : `Register ${role}`}
              </button>
            </div>

          </div>
        </div>
      </form>
    </div>
  );
};

export default AddUserRole;
