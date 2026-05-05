import { useMemo, useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { 
  Thermometer, 
  Activity, 
  Droplet, 
  Stethoscope, 
  ClipboardCheck, 
  AlertTriangle, 
  ShieldAlert, 
  Pill,
  Save,
  XCircle,
  FileText,
  Paperclip,
  History,
  AlertCircle
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

const defaultVitals = [
  { key: "temperature", label: "Temperature", icon: <Thermometer className="text-orange-500" />, unit: "°F" },
  { key: "pulse", label: "Pulse Rate", icon: <Activity className="text-red-500" />, unit: "bpm" },
  { key: "pressure", label: "Blood Pressure", icon: <Stethoscope className="text-blue-500" />, unit: "mmHg" },
  { key: "glucose", label: "Blood Glucose", icon: <Droplet className="text-pink-500" />, unit: "mg/dL" },
];

export default function NurseAddVitals() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // States
  const [attachment, setAttachment] = useState(null);
  const [patientData, setPatientData] = useState({
    patientId: id || "",
    name: "Loading...",
    ward: "General A",
    bed: "101",
  });

  const [values, setValues] = useState({
    temperature: "",
    pulse: "",
    pressure: "",
    glucose: "",
    spo2: "",
  });

  const [clinicalChecks, setClinicalChecks] = useState({
    allergyVerified: false,
    medicationReconciled: false,
    infectionScreened: false,
    criticalProtocol: false
  });

  const [medications, setMedications] = useState("");
  const [notes, setNotes] = useState("");
  const [vitalsHistory, setVitalsHistory] = useState([]);

  // WHY: useEffect triggers data fetching as soon as the component loads
  useEffect(() => {
    if (id) {
      fetchPatientInfo();
      fetchVitalsHistory();
    }
  }, [id]);

  // WHY: This function fetches previous vitals to help the nurse identify trends (e.g., rising fever)
  const fetchVitalsHistory = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const nurseId = session?.username || '';
      
      const response = await axios.get(`${API_BASE_URL}/api/nurse/vitals/patient/${id}?nurseId=${nurseId}`, { headers });
      setVitalsHistory(response.data || []);
    } catch (error) {
      console.error("Error fetching vitals history:", error);
    }
  };

  // WHY: We fetch specific patient info to ensure the nurse is recording data for the correct individual
  const fetchPatientInfo = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/${id}`, { headers });
      const p = response.data;
      setPatientData({
        patientId: p.patientId,
        name: p.patientName,
        ward: p.room || "Unassigned",
        bed: p.bed || "Unassigned",
      });
    } catch (error) {
      console.error("Error fetching patient info:", error);
      setPatientData(prev => ({ ...prev, name: "Walk-in Patient" }));
    }
  };

  const handleCheckChange = (key) => {
    setClinicalChecks(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // WHY: onSubmit handles validation (like Allergy Check) before sending data to the Backend
  async function onSubmit() {
    if (!clinicalChecks.allergyVerified) {
      alert("⚠️ Please verify patient allergies before submitting.");
      return;
    }

    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const payload = {
        patientId: patientData.patientId,
        status: clinicalChecks.criticalProtocol ? "Critical" : "Stable",
        heartRate: values.pulse,
        bloodPressure: values.pressure,
        spo2: values.spo2,
        temperature: values.temperature,
        glucose: values.glucose,
        notes: `[ALLERGY VERIFIED: ${clinicalChecks.allergyVerified}] [MED RECONCILED: ${clinicalChecks.medicationReconciled}] \nNotes: ${notes} \nActive Meds: ${medications}`,
        attachmentUrl: attachment?.name || ""
      };

      await axios.post(`${API_BASE_URL}/api/nurse/vitals`, payload, { headers });
      
      // WHY: We refresh the history list immediately after saving so the nurse can see the new entry
      fetchVitalsHistory();
      
      // WHY: Clearing the form values prepares the page for the next set of vitals without needing a refresh
      setValues({
        temperature: "",
        pulse: "",
        pressure: "",
        glucose: "",
        spo2: "",
      });
      setNotes("");
      setMedications("");
      setAttachment(null);
      
      alert("✅ Patient vitals recorded successfully! You can see the new record in the history below.");
      // Note: We stay on the page as requested, allowing for continuous monitoring/history view.
    } catch (error) {
      console.error("Error submitting vitals:", error);
      alert("Failed to save data.");
    }
  }

  return (
    <NurseLayout title="Clinical Intake & Vitals">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Patient Header Card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 font-bold text-xl border border-blue-100">
              {patientData.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{patientData.name}</h2>
              <p className="text-sm text-gray-500 font-medium">{patientData.patientId} • Ward {patientData.ward} • Bed {patientData.bed}</p>
            </div>
          </div>
          <div className="flex gap-3">
             <div className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border ${
               clinicalChecks.criticalProtocol ? 'bg-red-50 border-red-100 text-red-600' : 'bg-green-50 border-green-100 text-green-600'
             }`}>
               <ShieldAlert size={16} />
               {clinicalChecks.criticalProtocol ? 'Critical Status' : 'Stable Status'}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-8">
          {/* LEFT COLUMN: Vitals & Meds */}
          <div className="col-span-12 lg:col-span-7 space-y-8">
            <Section title="Vitals Recording" icon={<Activity size={20} className="text-blue-600" />}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {defaultVitals.map(v => (
                  <div key={v.key} className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                      {v.icon} {v.label}
                    </label>
                    <div className="relative">
                      <input 
                        type="text"
                        value={values[v.key]}
                        onChange={(e) => setValues(p => ({ ...p, [v.key]: e.target.value }))}
                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 outline-none transition font-bold"
                        placeholder="--"
                      />
                      <span className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">{v.unit}</span>
                    </div>
                  </div>
                ))}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2">
                    <Droplet className="text-blue-400" /> SPO2
                  </label>
                  <div className="relative">
                    <input 
                      type="text"
                      value={values.spo2}
                      onChange={(e) => setValues(p => ({ ...p, spo2: e.target.value }))}
                      className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 outline-none transition font-bold"
                      placeholder="--"
                    />
                    <span className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">%</span>
                  </div>
                </div>
              </div>
            </Section>

            <Section title="Medication Reconciliation" icon={<Pill size={20} className="text-purple-600" />}>
              <textarea 
                value={medications}
                onChange={(e) => setMedications(e.target.value)}
                placeholder="List current medications and dosages patient is taking..."
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 outline-none transition min-h-[120px] text-sm"
              />
            </Section>
          </div>

          {/* RIGHT COLUMN: Checks & Notes */}
          <div className="col-span-12 lg:col-span-5 space-y-8">
            <Section title="Initial Clinical Checks" icon={<ClipboardCheck size={20} className="text-green-600" />}>
              <div className="space-y-4">
                <CheckItem 
                  label="Allergy Verification" 
                  checked={clinicalChecks.allergyVerified} 
                  onChange={() => handleCheckChange('allergyVerified')} 
                  icon={<AlertTriangle size={18} className="text-orange-500" />}
                />
                <CheckItem 
                  label="Infection Control Screening" 
                  checked={clinicalChecks.infectionScreened} 
                  onChange={() => handleCheckChange('infectionScreened')} 
                  icon={<ShieldAlert size={18} className="text-blue-500" />}
                />
                <CheckItem 
                  label="Critical Protocol Applied" 
                  checked={clinicalChecks.criticalProtocol} 
                  onChange={() => handleCheckChange('criticalProtocol')} 
                  icon={<AlertCircle className="text-red-500" size={18} />}
                />
              </div>
            </Section>

            <Section title="Nurse Assessment Notes" icon={<FileText size={20} className="text-gray-600" />}>
              <textarea 
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific observations or nursing notes..."
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 outline-none transition min-h-[120px] text-sm"
              />
              <div className="mt-4">
                <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => setAttachment(e.target.files[0])} />
                <button 
                  onClick={() => fileInputRef.current.click()}
                  className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-800 transition"
                >
                  <Paperclip size={18} />
                  {attachment ? attachment.name : 'Attach Clinical Report / Image'}
                </button>
              </div>
            </Section>

            <div className="flex gap-4">
              <button 
                onClick={() => navigate('/nurse/vitals')}
                className="flex-1 px-6 py-4 rounded-2xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition flex items-center justify-center gap-2"
              >
                <XCircle size={20} /> Cancel
              </button>
              <button 
                onClick={onSubmit}
                className="flex-[2] px-6 py-4 rounded-2xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition flex items-center justify-center gap-2"
              >
                <Save size={20} /> Save Intake & Vitals
              </button>
            </div>
          </div>
        </div>

        {/* VITALS HISTORY SECTION */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden mt-8">
          <div className="px-8 py-5 border-b border-gray-50 bg-gray-50 flex items-center justify-between">
             <div className="flex items-center gap-3">
               <History size={20} className="text-blue-600" />
               <h3 className="font-bold text-gray-800 uppercase tracking-wider text-sm">Previous Vitals History</h3>
             </div>
             <span className="text-xs font-bold text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-100">
               {vitalsHistory.length} Records Found
             </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-white border-b border-gray-50">
                  <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase">Date & Time</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Temp (°F)</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Pulse</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">BP</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">SPO2</th>
                  <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {vitalsHistory.map((v, i) => (
                  <tr key={i} className="hover:bg-gray-50 transition-colors">
                    <td className="px-8 py-5">
                      <p className="text-sm font-bold text-gray-800">{new Date(v.recordedAt).toLocaleDateString()}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(v.recordedAt).toLocaleTimeString()}</p>
                    </td>
                    <td className="px-6 py-5 text-sm font-medium text-gray-700">{v.temperature || '--'}</td>
                    <td className="px-6 py-5 text-sm font-medium text-gray-700">{v.heartRate || '--'}</td>
                    <td className="px-6 py-5 text-sm font-medium text-gray-700">{v.bloodPressure || '--'}</td>
                    <td className="px-6 py-5 text-sm font-medium text-gray-700">{v.spo2 ? `${v.spo2}%` : '--'}</td>
                    <td className="px-6 py-5">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter ${
                        v.status === 'Critical' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {vitalsHistory.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-8 py-12 text-center text-gray-400 font-medium italic">
                      No previous records found for this patient.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

function Section({ title, icon, children }) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-50 flex items-center gap-3">
        {icon}
        <h3 className="font-bold text-gray-800">{title}</h3>
      </div>
      <div className="p-6">
        {children}
      </div>
    </div>
  );
}

function CheckItem({ label, checked, onChange, icon }) {
  return (
    <div 
      onClick={onChange}
      className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
        checked ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-100 hover:border-blue-100'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${checked ? 'bg-blue-100' : 'bg-gray-50'}`}>
          {icon}
        </div>
        <span className={`text-sm font-bold ${checked ? 'text-blue-700' : 'text-gray-700'}`}>{label}</span>
      </div>
      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
        checked ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-200'
      }`}>
        {checked && <ClipboardCheck size={16} />}
      </div>
    </div>
  );
}

