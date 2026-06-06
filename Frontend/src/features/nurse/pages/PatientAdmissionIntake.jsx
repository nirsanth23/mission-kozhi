import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Users, Upload, Plus, Info, CheckCircle2, Circle
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function PatientAdmissionIntake() {
  const navigate = useNavigate();

  // Demographics
  const [patientId] = useState("PX-99284-01");
  const [fullName, setFullName] = useState("Johnathan Doe");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");

  // Placement
  const [admissionDate, setAdmissionDate] = useState("");
  const [department, setDepartment] = useState("Internal Medicine");
  const [wardBed, setWardBed] = useState("Ward 4B - Bed 12");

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

  // Primary Care Team
  const careTeam = [
    { name: "Dr. Marcus Thorne", role: "Attending Physician (Lead)", image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=80&h=80&fit=crop" },
    { name: "Dr. Sarah Chen", role: "Medical Resident", image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=80&h=80&fit=crop" },
    { name: "Nurse James Wilson", role: "Assigned Primary Nurse", image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=80&h=80&fit=crop" }
  ];

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A]">Patient Admission Intake</h1>
            <p className="text-sm text-gray-400 mt-1">Fill in the primary details to initiate ward registration.</p>
          </div>
          <div className="flex gap-3">
            <button className="px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition">
              Save as Draft
            </button>
            <button className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition">
              Complete Admission
            </button>
          </div>
        </div>

        {/* ─── Main Content (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ─── Left Column ─── */}
          <div className="lg:col-span-8 space-y-6">
            {/* Demographics & ID */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-black text-[#061E8A] flex items-center gap-2 mb-5">
                <Users size={18} /> Demographics & ID
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Patient ID</label>
                  <div className="w-full rounded-xl bg-[#061E8A] text-white px-4 py-2.5 text-sm font-bold">{patientId}</div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Full Name</label>
                  <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Gender Selection</label>
                  <select value={gender} onChange={e => setGender(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none">
                    <option value="">Select Gender</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Date of Birth</label>
                  <input type="text" placeholder="mm/dd/yyyy" value={dob} onChange={e => setDob(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
              </div>
            </div>

            {/* Placement + Admission Reason side-by-side */}
            <div className="grid grid-cols-2 gap-6">
              {/* Placement */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-base font-black text-[#061E8A] flex items-center gap-2 mb-5">
                  🏥 Placement
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Admission Date</label>
                    <input type="text" placeholder="mm/dd/yyyy, --:-- --" value={admissionDate} onChange={e => setAdmissionDate(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Department</label>
                    <select value={department} onChange={e => setDepartment(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none">
                      <option>Internal Medicine</option>
                      <option>Cardiology</option>
                      <option>Neurology</option>
                      <option>Orthopedics</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Ward/Bed Assignment</label>
                    <input type="text" value={wardBed} onChange={e => setWardBed(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                </div>
              </div>

              {/* Admission Reason */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-base font-black text-[#061E8A] flex items-center gap-2 mb-5">
                  🏨 Admission Reason
                </h2>
                <div className="space-y-4">
                  <textarea
                    placeholder="Describe the primary reason for admission..."
                    value={admissionReason}
                    onChange={e => setAdmissionReason(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                  />
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs text-gray-600 font-medium cursor-pointer">
                      <input type="checkbox" checked={surgicalClearance} onChange={() => setSurgicalClearance(!surgicalClearance)} className="rounded border-gray-300" />
                      Surgical clearance obtained
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-600 font-medium cursor-pointer">
                      <input type="checkbox" checked={emergencyTransfer} onChange={() => setEmergencyTransfer(!emergencyTransfer)} className="rounded border-gray-300" />
                      Emergency transfer paperwork attached
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Initial Clinical Checks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-base font-black text-[#061E8A] flex items-center gap-2">
                  🩺 Initial Clinical Checks
                </h2>
                <span className="text-[10px] font-bold text-gray-400 uppercase bg-gray-100 px-3 py-1 rounded-md">Pending Completion</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {/* Vital Signs */}
                <div className="bg-[#F8FAFC] rounded-xl border border-gray-100 p-4">
                  <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">VITAL SIGNS LOGGING</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">Heart Rate</span>
                      <div className="flex items-center gap-1">
                        <input type="text" placeholder="--" value={heartRate} onChange={e => setHeartRate(e.target.value)} className="w-12 text-center rounded border border-gray-200 px-1 py-1 text-xs outline-none" />
                        <span className="text-[10px] text-gray-400">BPM</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">Blood Pressure</span>
                      <div className="flex items-center gap-1">
                        <input type="text" placeholder="---/--" value={bloodPressure} onChange={e => setBloodPressure(e.target.value)} className="w-14 text-center rounded border border-gray-200 px-1 py-1 text-xs outline-none" />
                        <span className="text-[10px] text-gray-400">mmHg</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">SpO2</span>
                      <div className="flex items-center gap-1">
                        <input type="text" placeholder="--" value={spo2} onChange={e => setSpo2(e.target.value)} className="w-12 text-center rounded border border-gray-200 px-1 py-1 text-xs outline-none" />
                        <span className="text-[10px] text-gray-400">%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Allergy & Infection */}
                <div className="bg-[#F8FAFC] rounded-xl border border-red-100 p-4">
                  <p className="text-[9px] font-black text-[#93000A] uppercase tracking-widest mb-3">ALLERGY & INFECTION CONTROL</p>
                  <div className="space-y-3">
                    <div>
                      <span className="text-xs font-semibold text-gray-600">Known Allergies</span>
                      <input type="text" placeholder="List allergies or NKA" value={allergies} onChange={e => setAllergies(e.target.value)} className="w-full mt-1 rounded border border-gray-200 px-2 py-1.5 text-xs outline-none" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-gray-600 block mb-1.5">Infection Risk</span>
                      <div className="flex gap-2">
                        <button onClick={() => setInfectionRisk("LOW")} className={`px-3 py-1 rounded text-xs font-bold border ${infectionRisk === "LOW" ? "bg-white border-[#061E8A] text-[#061E8A]" : "bg-gray-100 border-gray-200 text-gray-500"}`}>LOW</button>
                        <button onClick={() => setInfectionRisk("HIGH")} className={`px-3 py-1 rounded text-xs font-bold border ${infectionRisk === "HIGH" ? "bg-[#061E8A] border-[#061E8A] text-white" : "bg-gray-100 border-gray-200 text-gray-500"}`}>HIGH</button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Medication Reconciliation */}
                <div className="bg-[#F8FAFC] rounded-xl border border-gray-100 p-4">
                  <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-3">MEDICATION RECONCILIATION</p>
                  <div className="flex flex-col items-center justify-center py-4 text-center">
                    <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-2">
                      <Upload size={20} className="text-gray-400" />
                    </div>
                    <p className="text-[10px] text-gray-400 font-medium leading-relaxed">Upload current medication list or scan prescription</p>
                    <button className="text-[10px] font-bold text-[#061E8A] uppercase tracking-wider mt-2 hover:underline">ADD MANUALLY</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Critical Protocol Checks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">CRITICAL PROTOCOL CHECKS</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: "idWristband", label: "ID Wristband Verified" },
                  { key: "fallsRisk", label: "Falls Risk Assessment Completed" },
                  { key: "consent", label: "Consent for Treatment Signed" },
                  { key: "primaryRelatives", label: "Primary Relatives Contacted" }
                ].map(item => (
                  <div key={item.key} className="flex items-center justify-between py-2">
                    <span className="text-xs font-medium text-gray-700">{item.label}</span>
                    <button
                      onClick={() => setProtocols(p => ({ ...p, [item.key]: !p[item.key] }))}
                      className="flex-shrink-0"
                    >
                      {protocols[item.key] 
                        ? <CheckCircle2 size={20} className="text-[#061E8A]" />
                        : <Circle size={20} className="text-gray-300" />
                      }
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ─── Right Column ─── */}
          <div className="lg:col-span-4 space-y-6">
            {/* Primary Care Team */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-base font-black text-gray-900">Primary Care Team</h2>
                <Users size={18} className="text-gray-400" />
              </div>
              <div className="space-y-4">
                {careTeam.map((member, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <img src={member.image} alt={member.name} className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900">{member.name}</p>
                      <p className="text-[10px] text-gray-400 font-medium">{member.role}</p>
                    </div>
                    <Info size={16} className="text-[#061E8A] flex-shrink-0" />
                  </div>
                ))}
                <button className="w-full py-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-500 text-xs font-bold hover:bg-gray-50 flex items-center justify-center gap-2 transition">
                  <Plus size={14} /> Assign Additional Team Member
                </button>
              </div>
            </div>

            {/* Admission Checklist */}
            <div className="bg-[#061E8A] text-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <span className="text-[10px]">📍</span>
                </div>
                <h3 className="text-base font-black">Admission Checklist</h3>
              </div>
              <p className="text-xs text-white/70 mb-4">Ensure all regulatory forms are completed before finalizing the admission.</p>
              <div className="space-y-3">
                {[
                  { label: "Medical History Review", done: true },
                  { label: "Insurance Verification", done: true },
                  { label: "Dietary Restrictions Logged", done: false },
                  { label: "Patient Portal Access Granted", done: false }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    {item.done 
                      ? <CheckCircle2 size={16} className="text-green-400" />
                      : <Circle size={16} className="text-white/40" />
                    }
                    <span className={`text-xs font-semibold ${item.done ? 'text-white' : 'text-white/60'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Ward Card with Image */}
            <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-100">
              <div className="relative h-36 bg-gradient-to-r from-[#061E8A] to-[#1a3ab5]">
                <img src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=200&fit=crop" alt="Ward" className="w-full h-full object-cover opacity-50" />
                <div className="absolute top-3 left-3">
                  <span className="bg-green-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full" /> 3 Beds Available
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 text-white">
                  <p className="font-bold text-sm">Ward 4B - Acute Care</p>
                  <p className="text-[10px] text-white/70">St. Healthcare General Hospital</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
