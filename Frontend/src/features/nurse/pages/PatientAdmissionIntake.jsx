import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  User, FileText, FileEdit, Upload, Plus, Info, Check, ChevronDown, Users
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";
import NurseActionDialog from "../component/common/NurseActionDialog";

export default function PatientAdmissionIntake() {
  const navigate = useNavigate();

  // Load dropdown lists from database
  const [outpatients, setOutpatients] = useState([]);
  const [beds, setBeds] = useState([]);

  // Demographics
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");

  // Placement
  const [admissionDate, setAdmissionDate] = useState("");
  const [department, setDepartment] = useState("Internal Medicine");
  const [wardBed, setWardBed] = useState("");

  // Admission Reason
  const [admissionReason, setAdmissionReason] = useState("");
  const [surgicalClearance, setSurgicalClearance] = useState(false);
  const [emergencyTransfer, setEmergencyTransfer] = useState(false);

  // Vital Signs
  const [heartRate, setHeartRate] = useState("");
  const [bloodPressure, setBloodPressure] = useState("");
  const [spo2, setSpo2] = useState("");

  // Allergy & Infection
  const [allergies, setAllergies] = useState("");
  const [infectionRisk, setInfectionRisk] = useState("LOW");

  // Critical Protocol Checks
  const [protocols, setProtocols] = useState({
    idWristband: false,
    fallsRisk: false,
    consent: false,
    primaryRelatives: false
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const [dbDoctors, setDbDoctors] = useState([]);
  const [checklist, setChecklist] = useState([
    { label: "Medical History Review", done: true },
    { label: "Insurance Verification", done: true },
    { label: "Dietary Restrictions Logged", done: false },
    { label: "Patient Portal Access Granted", done: false }
  ]);
  const medFileInputRef = React.useRef(null);

  const [medDialogOpen, setMedDialogOpen] = useState(false);
  const [doctorSelectOpen, setDoctorSelectOpen] = useState(false);
  const [doctorSelectOptions, setDoctorSelectOptions] = useState([]);
  const [memberInfo, setMemberInfo] = useState(null);

  useEffect(() => {
    const loadIntakeData = async () => {
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        const opResponse = await axios.get(`${API_BASE_URL}/api/nurse/outpatients-list`, { headers });
        setOutpatients(opResponse.data);
        
        const bedsResponse = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
        setBeds(bedsResponse.data.filter(b => b.status === "Available" || b.status === "Vacant"));
        
        const doctorsRes = await axios.get(`${API_BASE_URL}/api/nurse/physicians/on-call`, { headers });
        setDbDoctors(doctorsRes.data);
        
        // Populate default care team dynamically
        const initialTeam = [];
        if (doctorsRes.data.length > 0) {
          initialTeam.push({
            name: doctorsRes.data[0].name,
            role: `${doctorsRes.data[0].specialty || "Attending Physician"} (Lead)`,
            image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=80&h=80&fit=crop"
          });
        }
        initialTeam.push({
          name: "Nurse Anjali Perera",
          role: "Assigned Primary Nurse",
          image: "https://images.unsplash.com/photo-1594824813573-246434e33963?w=80&h=80&fit=crop"
        });
        setCareTeam(initialTeam);
      } catch (error) {
        console.error("Failed to load intake options:", error);
      }
    };
    loadIntakeData();
  }, []);

  const handleCompleteAdmission = async () => {
    if (!selectedPatientId || !wardBed) {
      toast.error("Please select a patient and a bed assignment.");
      return;
    }
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const payload = {
        patientId: selectedPatientId,
        fullName,
        gender,
        dob,
        admissionDate: admissionDate || new Date().toLocaleString(),
        department,
        wardBed,
        admissionReason,
        heartRate,
        bloodPressure,
        spo2,
        allergies,
        infectionRisk
      };
      await axios.post(`${API_BASE_URL}/api/nurse/admissions/complete`, payload, { headers });
      toast.success("Admission completed successfully!");
      navigate("/nurse/beds");
    } catch (error) {
      console.error("Failed to complete admission:", error);
      toast.error("Error completing admission: " + (error.response?.data || error.message));
    }
  };

  const handleSaveDraft = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const payload = {
        patientId: selectedPatientId,
        fullName,
        gender,
        dob,
        admissionDate,
        department,
        wardBed,
        admissionReason
      };
      await axios.post(`${API_BASE_URL}/api/nurse/admissions/save-draft`, payload, { headers });
      toast.success("Draft saved successfully!");
    } catch (error) {
      console.error("Failed to save draft:", error);
      toast.error("Error saving draft: " + error.message);
    }
  };

  // Primary Care Team state
  const [careTeam, setCareTeam] = useState([]);

  const [medsList, setMedsList] = useState("");
  
  const handleAddMedication = () => {
    setMedDialogOpen(true);
  };

  const confirmMedication = (meds) => {
    setMedDialogOpen(false);
    if (meds === null || meds === undefined) return;
    setMedsList(meds);
    toast.success("Medication list captured!");
  };

  const handleAddTeamMember = () => {
    const availableDocs = dbDoctors.filter(d => !careTeam.some(c => c.name === d.name));
    if (availableDocs.length === 0) {
      toast.error("All on-call doctors have already been assigned to the care team.");
      return;
    }
    setDoctorSelectOptions(
      availableDocs.map((d) => ({
        value: d.name,
        label: `${d.name} (${d.specialty || "Consulting Doctor"})`,
        doc: d,
      }))
    );
    setDoctorSelectOpen(true);
  };

  const confirmDoctorSelect = (doctorName) => {
    setDoctorSelectOpen(false);
    if (!doctorName) return;
    const doc = doctorSelectOptions.find((o) => o.value === doctorName)?.doc;
    if (!doc) {
      toast.error("Invalid selection.");
      return;
    }
    setCareTeam(prev => [
      ...prev,
      {
        name: doc.name,
        role: `${doc.specialty || "Consulting Doctor"}`,
        image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=80&h=80&fit=crop"
      }
    ]);
    toast.success(`${doc.name} assigned to the care team!`);
  };

  const handleMedFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMedsList(`File: ${file.name}`);
      toast.success(`Medication list file "${file.name}" uploaded successfully!`);
    }
  };

  const toggleChecklistItem = (index) => {
    setChecklist(prev => prev.map((item, i) => i === index ? { ...item, done: !item.done } : item));
  };

  const handleDepartmentChange = (e) => {
    setDepartment(e.target.value);
    setWardBed(""); // Clear selected bed since department changed
  };




  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Patient Admission Intake</h1>
            <p className="text-sm text-gray-500 mt-1">Fill in the primary details to initiate ward registration.</p>
          </div>
          <div className="flex gap-3">
            <button 
              type="button"
              onClick={handleSaveDraft}
              className="px-6 py-2.5 rounded-[10px] border border-[#061E8A] text-[#061E8A] text-sm font-semibold hover:bg-blue-50 transition-colors"
            >
              Save as Draft
            </button>
            <button 
              type="button"
              onClick={handleCompleteAdmission}
              className="px-6 py-2.5 rounded-[10px] bg-[#061E8A] text-white text-sm font-semibold hover:bg-[#04155f] transition-colors shadow-sm"
            >
              Complete Admission
            </button>
          </div>
        </div>

        {/* ─── Main Content (8:4 layout) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* ─── Left Column ─── */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Demographics & ID */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-6">
                <User className="text-[#061E8A]" size={20} />
                <h2 className="text-lg font-bold text-[#061E8A]">Demographics & ID</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Patient Selection</label>
                  <select
                    value={selectedPatientId}
                    onChange={e => {
                      const pId = e.target.value;
                      setSelectedPatientId(pId);
                      const patient = outpatients.find(o => o.patientId === pId);
                      if (patient) {
                        setFullName(patient.name || "");
                        setGender(patient.gender || "");
                        setDob(patient.age ? "Age: " + patient.age : "");
                      } else {
                        setFullName("");
                        setGender("");
                        setDob("");
                      }
                    }}
                    className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none focus:border-[#061E8A]"
                  >
                    <option value="">Select Pending Outpatient</option>
                    {outpatients.map(o => (
                      <option key={o.patientId} value={o.patientId}>
                        {o.name} ({o.patientId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none focus:border-[#061E8A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Gender Selection</label>
                  <div className="relative">
                    <select
                      value={gender}
                      onChange={e => setGender(e.target.value)}
                      className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-500 font-semibold outline-none appearance-none cursor-pointer focus:border-[#061E8A]"
                    >
                      <option value="">Select Gender</option>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                      <ChevronDown size={16} />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Age Details</label>
                  <input
                    type="text"
                    placeholder="e.g. Age: 45"
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                    className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none focus:border-[#061E8A]"
                  />
                </div>
              </div>
            </div>

            {/* Placement + Admission Reason Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Placement */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <FileText className="text-[#061E8A]" size={20} />
                  <h2 className="text-lg font-bold text-[#061E8A]">Placement</h2>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Admission Date</label>
                    <input
                      type="text"
                      placeholder="mm/dd/yyyy, --:-- --"
                      value={admissionDate}
                      onChange={e => setAdmissionDate(e.target.value)}
                      className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none focus:border-[#061E8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Department</label>
                    <div className="relative">
                      <select
                        value={department}
                        onChange={handleDepartmentChange}
                        className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none appearance-none cursor-pointer focus:border-[#061E8A]"
                      >
                        <option>Internal Medicine</option>
                        <option>Cardiology</option>
                        <option>Neurology</option>
                        <option>Orthopedics</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                        <ChevronDown size={16} />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Ward/Bed Assignment</label>
                    <div className="relative">
                      <select
                        value={wardBed}
                        onChange={e => setWardBed(e.target.value)}
                        className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none appearance-none cursor-pointer focus:border-[#061E8A]"
                      >
                        <option value="">Select Available Bed</option>
                        {beds.filter(b => b.wardUnit === department).length === 0 ? (
                          <option value="" disabled>No beds available in {department}</option>
                        ) : (
                          beds.filter(b => b.wardUnit === department).map(b => (
                            <option key={b.id} value={b.bedNumber}>
                              Bed {b.bedNumber} ({b.roomType})
                            </option>
                          ))
                        )}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                        <ChevronDown size={16} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admission Reason */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <FileEdit className="text-[#061E8A]" size={20} />
                  <h2 className="text-lg font-bold text-[#061E8A]">Admission Reason</h2>
                </div>
                <div className="space-y-4">
                  <textarea
                    placeholder="Describe the primary reason for admission..."
                    value={admissionReason}
                    onChange={e => setAdmissionReason(e.target.value)}
                    rows={4}
                    className="w-full rounded-[10px] border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-700 font-semibold outline-none resize-none focus:border-[#061E8A]"
                  />
                  <div className="space-y-3 pt-1">
                    <div 
                      onClick={() => setSurgicalClearance(!surgicalClearance)} 
                      className="flex items-center gap-3 text-xs text-gray-600 font-semibold cursor-pointer select-none"
                    >
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                        surgicalClearance ? "border-[#061E8A] bg-[#061E8A] text-white" : "border-gray-300 bg-white"
                      }`}>
                        {surgicalClearance && <Check size={12} strokeWidth={3} />}
                      </div>
                      Surgical clearance obtained
                    </div>
                    <div 
                      onClick={() => setEmergencyTransfer(!emergencyTransfer)} 
                      className="flex items-center gap-3 text-xs text-gray-600 font-semibold cursor-pointer select-none"
                    >
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${
                        emergencyTransfer ? "border-[#061E8A] bg-[#061E8A] text-white" : "border-gray-300 bg-white"
                      }`}>
                        {emergencyTransfer && <Check size={12} strokeWidth={3} />}
                      </div>
                      Emergency transfer paperwork attached
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Initial Clinical Checks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🩺</span>
                  <h2 className="text-lg font-bold text-[#061E8A]">Initial Clinical Checks</h2>
                </div>
                <span className="bg-[#E0E8FF] text-[#061E8A] text-[10px] font-bold px-3 py-1 rounded-[6px]">
                  Pending Completion
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Vital Signs Logging */}
                <div className="bg-[#EEF4FC] rounded-[10px] border border-[#D2E2F5] p-4 flex flex-col justify-between min-h-[160px]">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3">VITAL SIGNS LOGGING</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#061E8A]">Heart Rate</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="--"
                          value={heartRate}
                          onChange={e => setHeartRate(e.target.value)}
                          className="w-14 text-center rounded-[6px] border border-gray-300 bg-white py-1.5 text-xs font-bold text-gray-700 outline-none"
                        />
                        <span className="text-[10px] font-bold text-gray-500 w-8">BPM</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#061E8A]">Blood Pressure</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="---/--"
                          value={bloodPressure}
                          onChange={e => setBloodPressure(e.target.value)}
                          className="w-18 text-center rounded-[6px] border border-gray-300 bg-white py-1.5 text-xs font-bold text-gray-700 outline-none"
                        />
                        <span className="text-[10px] font-bold text-gray-500 w-8">mmHg</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#061E8A]">SpO2</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="--"
                          value={spo2}
                          onChange={e => setSpo2(e.target.value)}
                          className="w-14 text-center rounded-[6px] border border-gray-300 bg-white py-1.5 text-xs font-bold text-gray-700 outline-none"
                        />
                        <span className="text-[10px] font-bold text-gray-500 w-8">%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Allergy & Infection Control */}
                <div className="bg-white rounded-[10px] border border-[#FCA5A5] p-4 flex flex-col justify-between min-h-[160px]">
                  <p className="text-[9px] font-black text-[#93000A] uppercase tracking-widest mb-3">ALLERGY & INFECTION CONTROL</p>
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs font-bold text-gray-500">Known Allergies</span>
                      <input
                        type="text"
                        placeholder="List allergies or NKA"
                        value={allergies}
                        onChange={e => setAllergies(e.target.value)}
                        className="w-full mt-1.5 rounded-[6px] border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 font-semibold outline-none focus:border-[#93000A]"
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-gray-500">Infection Risk</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setInfectionRisk("LOW")}
                          className={`px-3 py-1.5 rounded-[6px] text-xs font-bold border transition-all ${
                            infectionRisk === "LOW"
                              ? "bg-white border-[#061E8A] text-[#061E8A] shadow-sm"
                              : "bg-gray-100 border-gray-200 text-gray-400 hover:bg-gray-50"
                          }`}
                        >
                          LOW
                        </button>
                        <button
                          type="button"
                          onClick={() => setInfectionRisk("HIGH")}
                          className={`px-3 py-1.5 rounded-[6px] text-xs font-bold border transition-all ${
                            infectionRisk === "HIGH"
                              ? "bg-[#93000A] border-[#93000A] text-white shadow-sm"
                              : "bg-gray-100 border-gray-200 text-gray-400 hover:bg-gray-50"
                          }`}
                        >
                          HIGH
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Medication Reconciliation */}
                <div className="bg-[#EEF4FC] rounded-[10px] border border-gray-200 p-4 flex flex-col items-center justify-center text-center min-h-[160px]">
                  <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-3 self-start">MEDICATION RECONCILIATION</p>
                  <input 
                    type="file" 
                    ref={medFileInputRef} 
                    onChange={handleMedFileUpload} 
                    className="hidden" 
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                  />
                  <div 
                    onClick={() => medFileInputRef.current?.click()}
                    className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#061E8A] shadow-sm mb-2 mt-1 cursor-pointer hover:bg-slate-100 transition-colors"
                    title="Upload medication file"
                  >
                    <Upload size={16} />
                  </div>
                  <p 
                    onClick={() => medFileInputRef.current?.click()}
                    className="text-[10px] text-gray-500 font-bold leading-normal px-2 mb-2 cursor-pointer hover:text-[#061E8A] transition-colors"
                  >
                    {medsList ? `Meds: ${medsList.substring(0, 30)}${medsList.length > 30 ? '...' : ''}` : "Upload current medication list or scan prescription"}
                  </p>
                  <div className="flex gap-2 items-center">
                    <button 
                      type="button" 
                      onClick={handleAddMedication}
                      className="text-[10px] font-bold text-[#061E8A] uppercase tracking-wider hover:underline"
                    >
                      {medsList ? "EDIT LIST" : "ADD MANUALLY"}
                    </button>
                    <span className="text-[10px] text-gray-300">|</span>
                    <button 
                      type="button" 
                      onClick={() => medFileInputRef.current?.click()}
                      className="text-[10px] font-bold text-[#061E8A] uppercase tracking-wider hover:underline"
                    >
                      UPLOAD FILE
                    </button>
                  </div>
                </div>
              </div>

              {/* Critical Protocol Checks */}
              <div className="border-t border-gray-100 pt-6 mt-6">
                <p className="text-xs font-black text-[#061E8A] uppercase tracking-widest mb-4">CRITICAL PROTOCOL CHECKS</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { key: "idWristband", label: "ID Wristband Verified" },
                    { key: "fallsRisk", label: "Falls Risk Assessment Completed" },
                    { key: "consent", label: "Consent for Treatment Signed" },
                    { key: "primaryRelatives", label: "Primary Relatives Contacted" }
                  ].map(item => (
                    <div
                      key={item.key}
                      onClick={() => setProtocols(p => ({ ...p, [item.key]: !p[item.key] }))}
                      className="bg-[#F5F8FF] border border-[#E2E8F0] rounded-[10px] p-4 flex items-center justify-between cursor-pointer select-none hover:shadow-sm transition-all"
                    >
                      <span className="text-sm font-bold text-gray-700">{item.label}</span>
                      <div className="flex-shrink-0 ml-4">
                        {protocols[item.key] ? (
                          <div className="w-6 h-6 rounded-full bg-[#061E8A] flex items-center justify-center text-white">
                            <Check size={12} strokeWidth={3} />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 bg-white" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>

          {/* ─── Right Column (Sidebar Widgets) ─── */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Primary Care Team */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-[#061E8A] flex items-center gap-2">
                  <Users size={20} className="text-[#061E8A]" /> Primary Care Team
                </h2>
                <div className="flex items-center gap-0.5 text-gray-300">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-200" />
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-200" />
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-200" />
                </div>
              </div>
              <div className="space-y-4">
                {careTeam.map((member, i) => (
                  <div key={i} className="flex items-center gap-4 bg-[#F5F8FF] border border-[#D1E0FF] rounded-xl p-3 shadow-sm">
                    <img src={member.image} alt={member.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 leading-tight">{member.name}</p>
                      <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{member.role}</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => setMemberInfo(member)}
                      className="text-[#061E8A] hover:opacity-80 flex-shrink-0"
                    >
                      <Info size={18} />
                    </button>
                  </div>
                ))}
                <button 
                  type="button"
                  onClick={handleAddTeamMember}
                  className="w-full py-3.5 rounded-xl border-2 border-dashed border-gray-200 text-gray-500 text-xs font-bold hover:bg-gray-50 hover:border-gray-400 flex items-center justify-center gap-2 transition-all mt-2"
                >
                  <Plus size={14} /> Assign Additional Team Member
                </button>
              </div>
            </div>

            {/* Admission Checklist */}
            <div className="bg-[#061E8A] text-white rounded-2xl p-6 shadow-md">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">
                  💡
                </div>
                <h3 className="text-lg font-bold">Admission Checklist</h3>
              </div>
              <p className="text-xs text-white/80 leading-relaxed mb-6">
                Ensure all regulatory forms are completed before finalizing the admission.
              </p>
              <div className="space-y-4">
                {checklist.map((item, i) => (
                  <div 
                    key={i} 
                    onClick={() => toggleChecklistItem(i)}
                    className="flex items-center gap-3 cursor-pointer select-none group"
                  >
                    {item.done ? (
                      <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center text-white flex-shrink-0 group-hover:opacity-90 transition-all">
                        <Check size={10} strokeWidth={3} />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-white/40 bg-transparent flex-shrink-0 group-hover:border-white transition-colors" />
                    )}
                    <span className={`text-xs font-semibold transition-colors ${item.done ? 'text-white' : 'text-white/60 group-hover:text-white/80'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Ward Card with Image */}
            <div className="rounded-2xl overflow-hidden shadow-md border border-gray-100 relative h-40 bg-slate-900">
              <img 
                src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=200&fit=crop" 
                alt="Ward" 
                className="w-full h-full object-cover opacity-60" 
              />
              <div className="absolute top-4 left-4">
                <span className={`${beds.filter(b => b.wardUnit === department).length > 0 ? "bg-green-500" : "bg-red-500"} text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm`}>
                  <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> {beds.filter(b => b.wardUnit === department).length} Beds Available
                </span>
              </div>
              <div className="absolute bottom-4 left-4 text-white">
                <p className="font-bold text-sm tracking-wide">{department} Ward</p>
                <p className="text-[10px] text-white/80 font-medium mt-0.5">St. Healthcare General Hospital</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      <NurseActionDialog
        isOpen={medDialogOpen}
        onClose={() => setMedDialogOpen(false)}
        title="Current Medications"
        message="Enter current medication list or details:"
        type="prompt"
        defaultValue={medsList}
        multiline
        confirmText="Save"
        cancelText="Cancel"
        onConfirm={confirmMedication}
      />

      <NurseActionDialog
        isOpen={doctorSelectOpen}
        onClose={() => setDoctorSelectOpen(false)}
        title="Assign Care Team Member"
        message="Select a doctor to assign to the care team:"
        type="select"
        options={doctorSelectOptions}
        confirmText="Assign"
        cancelText="Cancel"
        onConfirm={confirmDoctorSelect}
      />

      <NurseActionDialog
        isOpen={!!memberInfo}
        onClose={() => setMemberInfo(null)}
        title="Primary Care Team Member"
        message={memberInfo ? `Name: ${memberInfo.name}\nRole: ${memberInfo.role}` : ""}
        type="info"
        confirmText="Close"
        onConfirm={() => setMemberInfo(null)}
      />
    </NurseLayout>
  );
}
