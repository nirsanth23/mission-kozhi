import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Calendar, ShieldAlert, Check } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

const normalizePatientId = (value) => {
  const raw = String(value || "").trim().toUpperCase();
  if (!raw) return "HMS";
  if (/^\d+$/.test(raw)) return `HMS${raw}`;
  const match = raw.replace(/\s+/g, "").match(/^HMS-?(\d+)$/);
  if (!match) return raw;
  return `HMS${match[1]}`;
};

export default function PatientAdmissionIntake() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    patientId: "HMS",
    patientName: "",
    gender: "Male",
    dob: "",
    ward: "",
    room: "",
    doctorName: "",
    admissionDate: new Date().toISOString().split("T")[0],
    diagnosis: "",
  });

  const [checklist, setChecklist] = useState({
    vitals: true,
    allergy: false,
    meds: false,
    infection: false
  });

  const [patientError, setPatientError] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [loadingWards, setLoadingWards] = useState(true);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  useEffect(() => {
    const fetchWards = async () => {
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        const response = await axios.get(`${API_BASE_URL}/api/admin/wards`, { headers });
        setWards(response.data);
      } catch (err) {
        console.error("Failed to fetch wards:", err);
      } finally {
        setLoadingWards(false);
      }
    };
    fetchWards();
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        const response = await axios.get(`${API_BASE_URL}/api/doctors`, { headers });
        setDoctors(response.data);
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
      }
    };
    fetchDoctors();
  }, []);

  // Fetch available beds when ward changes
  useEffect(() => {
    const fetchBeds = async () => {
      if (!form.ward) {
        setBeds([]);
        return;
      }
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        const response = await axios.get(`${API_BASE_URL}/api/admin/beds`, { headers });
        const filteredBeds = response.data.filter(bed => bed.wardUnit === form.ward && bed.status === "Available");
        setBeds(filteredBeds);
      } catch (err) {
        console.error("Failed to fetch beds:", err);
      }
    };
    fetchBeds();
  }, [form.ward]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "patientId") {
      setForm((p) => ({ ...p, [name]: normalizePatientId(value) }));
      return;
    }
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handlePatientIdBlur = async () => {
    if (!form.patientId || form.patientId === "HMS") {
      setPatientError("");
      return;
    }
    setPatientError("");
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/patients/${form.patientId}`, { headers });
      setForm((prev) => ({ 
        ...prev, 
        patientName: response.data.name,
        dob: response.data.dateOfBirth || "",
        gender: response.data.gender || "Male"
      }));
      setPatientError("");
    } catch (err) {
      console.error("Failed to fetch patient details:", err);
      setPatientError("Patient not found. Check ID.");
      setForm((prev) => ({ ...prev, patientName: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.patientId || !form.patientName || !form.ward || !form.room || !form.doctorName || !form.admissionDate || !form.diagnosis) {
      alert("Please fill all required fields.");
      return;
    }

    const payload = {
      patientId: form.patientId,
      patientName: form.patientName,
      diagnosis: form.diagnosis,
      ward: form.ward,
      room: form.room,
      doctorName: form.doctorName,
      admissionDate: form.admissionDate,
      dischargeDate: null,
      status: "ADMITTED"
    };

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/inpatient`, payload, { headers });
      navigate("/nurse/admissions");
    } catch (error) {
      console.error("Error saving inpatient admission:", error);
      alert("Failed to submit admission.");
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Header Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          patient admission
        </div>

        {/* Title & Actions */}
        <div className="flex justify-between items-center mb-2">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Patient Admission Intake</h1>
            <p className="text-sm text-gray-500 mt-1">Fill in the primary details to initiate ward registration.</p>
          </div>
          <div className="flex gap-4">
            <button 
              type="button" 
              onClick={() => navigate("/nurse/admissions")}
              className="border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 active:scale-95 transition"
            >
              Save as Draft
            </button>
            <button 
              onClick={handleSubmit}
              className="rounded-xl bg-blue-900 px-6 py-2.5 text-white text-sm font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
            >
              Complete Admission
            </button>
          </div>
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Form details */}
          <form className="lg:col-span-8 space-y-6" onSubmit={handleSubmit}>
            {/* Demographic Information Card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-800 border-b pb-3 mb-2 flex items-center gap-2">
                👤 Demographic Information
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Patient ID *</label>
                  <input
                    name="patientId"
                    value={form.patientId}
                    onChange={handleChange}
                    onBlur={handlePatientIdBlur}
                    placeholder="HMS18090"
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  {patientError && <p className="text-xs text-red-500 mt-1">{patientError}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Admission Date *</label>
                  <input
                    type="date"
                    name="admissionDate"
                    value={form.admissionDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Full Legal Name *</label>
                <input
                  name="patientName"
                  value={form.patientName}
                  onChange={handleChange}
                  placeholder="Johnathan Doe"
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Gender *</label>
                  <div className="flex gap-2">
                    {["Male", "Female", "Other"].map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, gender: g }))}
                        className={`flex-1 py-2.5 rounded-xl border text-sm font-bold transition ${
                          form.gender === g 
                            ? 'bg-blue-100 border-blue-200 text-blue-800' 
                            : 'border-gray-200 bg-[#F4F7FC] text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Date of Birth</label>
                  <input
                    type="date"
                    name="dob"
                    value={form.dob}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Ward Assignment & Triage */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-800 border-b pb-3 mb-2 flex items-center gap-2">
                🏥 Ward Assignment & Triage
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Ward/Department *</label>
                  <select
                    name="ward"
                    value={form.ward}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  >
                    <option value="">Select Ward</option>
                    {wards.map(w => (
                      <option key={w.id} value={w.name}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Room/Bed Assignment *</label>
                  <select
                    name="room"
                    value={form.room}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  >
                    <option value="">Select Room/Bed</option>
                    {beds.map(b => (
                      <option key={b.id} value={String(b.bedNumber)}>Room {b.bedNumber}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Attending Doctor *</label>
                <select
                  name="doctorName"
                  value={form.doctorName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                >
                  <option value="">Select Doctor</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.name}>{d.name} ({d.specialization || "OPD"})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Reason for Admission *</label>
                <textarea
                  name="diagnosis"
                  value={form.diagnosis}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Primary diagnosis and immediate symptoms..."
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none resize-none"
                />
              </div>
            </div>
          </form>

          {/* Right Column: Widgets / Checklist */}
          <div className="lg:col-span-4 space-y-6">
            {/* Checklist Widget */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-800 text-sm border-b pb-2 mb-1 flex items-center gap-2">
                📋 Admission Checklist
              </h3>
              <div className="space-y-3 text-left">
                <ChecklistItem 
                  label="Initial Vitals Logged" 
                  checked={checklist.vitals} 
                  onChange={() => setChecklist(p => ({ ...p, vitals: !p.vitals }))} 
                />
                <ChecklistItem 
                  label="Allergy Verification" 
                  checked={checklist.allergy} 
                  onChange={() => setChecklist(p => ({ ...p, allergy: !p.allergy }))} 
                />
                <ChecklistItem 
                  label="Medication Reconciliation" 
                  checked={checklist.meds} 
                  onChange={() => setChecklist(p => ({ ...p, meds: !p.meds }))} 
                />
                <ChecklistItem 
                  label="Infection Control Screen" 
                  checked={checklist.infection} 
                  onChange={() => setChecklist(p => ({ ...p, infection: !p.infection }))} 
                />
              </div>
            </div>

            {/* Critical Protocols Widget */}
            <div className="bg-red-50 border border-red-100 rounded-2xl p-6 shadow-sm space-y-4 text-red-950 text-left">
              <div className="flex items-center gap-2 font-bold text-red-700 text-sm">
                <ShieldAlert size={18} />
                Critical Protocols
              </div>
              <p className="text-xs leading-relaxed">
                Ensure Fall Risk assessment is completed within 2 hours of arrival for all patients over 65.
              </p>
              <button 
                type="button"
                className="w-full py-2 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold shadow-sm active:scale-95 transition"
              >
                Open Protocol Manual
              </button>
            </div>

            {/* Primary Care Team */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4 text-left">
              <h3 className="font-bold text-gray-800 text-sm border-b pb-2 mb-1">
                👥 Primary Care Team
              </h3>
              <div className="space-y-4">
                <TeamMember name="Dr. Robert Chen" role="Attending Oncologist" initial="RC" />
                <TeamMember name="Nurse Emily Walters" role="Assigned Lead Nurse" initial="EW" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

function ChecklistItem({ label, checked, onChange }) {
  return (
    <div 
      onClick={onChange}
      className="flex items-center gap-3 cursor-pointer p-1"
    >
      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
        checked ? 'bg-blue-900 border-blue-900 text-white' : 'border-gray-300'
      }`}>
        {checked && <Check size={14} strokeWidth={3} />}
      </div>
      <span className="text-xs font-semibold text-gray-700 select-none">{label}</span>
    </div>
  );
}

function TeamMember({ name, role, initial }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs">
        {initial}
      </div>
      <div>
        <p className="text-xs font-bold text-gray-900">{name}</p>
        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-tight mt-0.5">{role}</p>
      </div>
    </div>
  );
}

