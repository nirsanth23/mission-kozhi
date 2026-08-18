import { useMemo, useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import nurseService, { getPatientVitals, addPatientVitals, getWardContextPatients } from "../../../services/nurseService";
import {
  Thermometer, Activity, Droplet, Stethoscope, ClipboardCheck,
  AlertTriangle, ShieldAlert, Pill, Save, XCircle, FileText,
  Paperclip, History, AlertCircle, Check
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import AdminConfirmModal from "../../admin/components/AdminConfirmModal";
import toast from "react-hot-toast";
import { useNurseProfile } from "../context/NurseProfileContext";

const defaultVitals = [
  { key: "temperature", label: "Temperature", icon: <Thermometer className="text-orange-500" />, unit: "°F" },
  { key: "pulse", label: "Pulse Rate", icon: <Activity className="text-red-500" />, unit: "bpm" },
  { key: "pressure", label: "Blood Pressure", icon: <Stethoscope className="text-blue-500" />, unit: "mmHg" },
];

export default function NurseAddVitals() {
  const { nurseContext, assignmentType } = useNurseProfile();
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [attachment, setAttachment] = useState(null);
  const [patientData, setPatientData] = useState({
    patientId: id || "",
    name: "Loading...",
    ward: "Loading...",
    bed: "Loading...",
    status: "Not Assessed",
  });

  const [values, setValues] = useState({
    temperature: "", pulse: "", pressure: "", glucose: "", spo2: "",
  });
  
  const [notes, setNotes] = useState("");
  const [medications, setMedications] = useState("");
  
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);

  const [clinicalChecks, setClinicalChecks] = useState({
    allergyVerified: false,
    medicationReconciled: false,
    infectionScreened: false,
    criticalProtocol: false
  });

  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [isMedsExpanded, setIsMedsExpanded] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  useEffect(() => {
    if (id) {
      fetchPatientInfo();
      fetchVitalsHistory();
    }
  }, [id]);

  const fetchVitalsHistory = async () => {
    try {
      const nurseId = getNurseId();
      const response = await getPatientVitals(id, nurseId);
      const history = response.data || [];
      setVitalsHistory(history);
      if (history.length > 0) {
        const latestStatus = history[0].status;
        const isCritical = latestStatus === "Critical";
        let resolvedStatus = "Status Not Set";
        if (latestStatus?.toLowerCase() === "critical") resolvedStatus = "Critical";
        if (latestStatus?.toLowerCase() === "stable") resolvedStatus = "Stable";

        setPatientData(prev => ({ ...prev, status: resolvedStatus }));
        setClinicalChecks(prev => ({ ...prev, criticalProtocol: isCritical }));
      } else {
        setPatientData(prev => ({ ...prev, status: "Not Assessed" }));
      }
    } catch (error) {
      console.error("Error fetching vitals history:", error);
    }
  };

  const fetchPatientInfo = async () => {
    try {
      const response = await getWardContextPatients();
      const p = response.data.find(pt => pt.patientId === id || pt.id?.toString() === id);
      if (p) {
        setPatientData(prev => ({
          ...prev,
          patientId: p.patientId || p.id,
          name: p.patientName || "Walk-in Patient",
          ward: p.room || "Unassigned",
          bed: p.bed || "Unassigned",
        }));
      } else {
        setPatientData(prev => ({ ...prev, name: "Walk-in Patient" }));
      }
    } catch (error) {
      console.error("Error fetching patient info:", error);
      setPatientData(prev => ({ ...prev, name: "Walk-in Patient" }));
    }
  };

  const handleCheckChange = (key) => {
    setClinicalChecks(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const validateField = (name, value) => {
    let error = null;
    if (value) {
      if (name === 'temperature') {
        const temp = parseFloat(value);
        if (isNaN(temp) || temp < 90 || temp > 110) error = "Invalid range (90-110 °F)";
      } else if (name === 'pulse') {
        const pulse = parseInt(value, 10);
        if (isNaN(pulse) || pulse < 30 || pulse > 220) error = "Invalid range (30-220 bpm)";
      } else if (name === 'pressure') {
        const bpMatch = value.match(/^(\d{2,3})\/(\d{2,3})$/);
        if (!bpMatch) {
          error = "Format SYS/DIA (e.g. 120/80)";
        } else {
          const sys = parseInt(bpMatch[1], 10);
          const dia = parseInt(bpMatch[2], 10);
          if (sys < 70 || sys > 250 || dia < 40 || dia > 150) error = "SYS: 70-250, DIA: 40-150";
        }
      } else if (name === 'glucose') {
        const glucose = parseFloat(value);
        if (isNaN(glucose) || glucose < 40 || glucose > 600) error = "Invalid range (40-600 mg/dL)";
      } else if (name === 'spo2') {
        const spo2 = parseFloat(value);
        if (isNaN(spo2) || spo2 < 50 || spo2 > 100) error = "Invalid range (50-100 %)";
      }
    }
    setFieldErrors(prev => ({ ...prev, [name]: error }));
    return error === null;
  };

  const validateVitals = () => {
    let isValid = true;
    const keys = ['temperature', 'pulse', 'pressure', 'glucose', 'spo2'];
    keys.forEach(k => {
      if (!validateField(k, values[k])) isValid = false;
    });
    return isValid;
  };

  const handleCancel = () => {
    const isDirty = Object.values(values).some(v => v !== "") || notes.trim() !== "" || medications.trim() !== "";
    if (isDirty) {
      setShowCancelModal(true);
    } else {
      navigate('/nurse/vitals');
    }
  };

  async function onSubmit() {
    setFormError("");
    
    const isOutpatient = assignmentType === 'OUTPATIENT_NURSE' || assignmentType === 'CONSULTATION_NURSE';
    
    if (!isOutpatient && !clinicalChecks.allergyVerified) {
      const msg = "Please verify patient allergies before submitting.";
      toast.error(msg);
      setFormError(msg);
      return;
    }
    
    if (!validateVitals()) {
      setFormError("Please correct the invalid vital sign entries before saving.");
      return;
    }

    const anyVitalFilled = Object.values(values).some(v => v.trim() !== "");
    if (!anyVitalFilled) {
      const msg = "Please enter at least one vital sign before saving.";
      toast.error(msg);
      setFormError(msg);
      return;
    }

    if (!patientData.patientId) {
      const msg = "Patient ID is missing. Cannot save vitals.";
      toast.error(msg);
      setFormError(msg);
      return;
    }

    try {
      const payload = {
        patientId: patientData.patientId,
        status: clinicalChecks.criticalProtocol ? "Critical" : "Stable",
        heartRate: values.pulse,
        bloodPressure: values.pressure,
        spo2: values.spo2,
        temperature: values.temperature,
        glucose: values.glucose,
        notes: `[ALLERGY VERIFIED: ${clinicalChecks.allergyVerified}] [MED RECONCILED: ${clinicalChecks.medicationReconciled}] \nNotes: ${notes} \nActive Meds: ${medications}`,
        attachmentUrl: ""
      };
      await addPatientVitals(payload);
      fetchVitalsHistory();
      setValues({ temperature: "", pulse: "", pressure: "", glucose: "", spo2: "" });
      setNotes("");
      setMedications("");
      setAttachment(null);
      toast.success("Patient vitals recorded successfully!");
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error submitting vitals:", error);
      toast.error("Failed to save data. " + (error.response?.data?.message || ""));
    }
  }
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { return <NurseLayout><div className="p-8 max-w-7xl mx-auto space-y-6"><NurseDutyBlock /></div></NurseLayout>; }



  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Record Vitals & Nursing Assessment</h1>
            <p className="text-sm text-gray-500 mt-1">Record patient vitals, clinical checks, and nursing assessments.</p>
          </div>
        </div>

        {/* Patient Header Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 bg-[#E8EDFF] rounded-xl flex items-center justify-center text-[#061E8A] font-bold text-xl border border-[#D6DEFF]">
              {patientData.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{patientData.name}</h2>
              <p className="text-xs text-gray-500 font-semibold">{patientData.patientId} • Ward {patientData.ward} • Bed {patientData.bed}</p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-2 border ${
            patientData.status === 'Critical' ? 'bg-red-50 border-red-200 text-red-600' : 
            patientData.status === 'Stable' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
            'bg-gray-50 border-gray-200 text-gray-600'
          }`}>
            <ShieldAlert size={14} />
            {patientData.status === 'Critical' ? 'Critical Status' : 
             patientData.status === 'Stable' ? 'Stable Status' : 
             patientData.status}
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* LEFT: Vitals + Meds */}
          <div className="col-span-12 lg:col-span-7 space-y-6">
            {/* Vital Signs */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex items-center gap-3">
                <Activity size={18} className="text-[#061E8A]" />
                <h3 className="font-bold text-[#061E8A] text-sm">Vital Signs Entry</h3>
              </div>
              <div className="p-6 grid grid-cols-2 gap-4">
                {defaultVitals.map(v => (
                  <div key={v.key} className="bg-[#FAFBFF] rounded-xl border border-gray-100 p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 bg-white rounded-lg shadow-sm">{v.icon}</div>
                      <span className="text-xs font-bold text-gray-700">{v.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={values[v.key]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setValues(prev => ({ ...prev, [v.key]: val }));
                          if (touched[v.key]) validateField(v.key, val);
                          else if (fieldErrors[v.key]) setFieldErrors(prev => ({ ...prev, [v.key]: null }));
                        }}
                        onBlur={() => {
                          setTouched(prev => ({ ...prev, [v.key]: true }));
                          validateField(v.key, values[v.key]);
                        }}
                        placeholder="--"
                        className={`flex-1 rounded-lg border bg-white px-3 py-2.5 text-sm font-bold text-gray-800 outline-none transition ${
                          fieldErrors[v.key] ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-[#061E8A]'
                        }`}
                      />
                      <span className="text-[10px] font-bold text-gray-400 w-10">{v.unit}</span>
                    </div>
                    {fieldErrors[v.key] && (
                      <p className="text-[10px] text-red-500 font-bold mt-1.5">{fieldErrors[v.key]}</p>
                    )}
                  </div>
                ))}
                {/* SPO2 */}
                <div className="bg-[#FAFBFF] rounded-xl border border-gray-100 p-4 col-span-2">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-1.5 bg-white rounded-lg shadow-sm"><Activity className="text-cyan-500" /></div>
                    <span className="text-xs font-bold text-gray-700">SPO2</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={values.spo2}
                      onChange={(e) => {
                        const val = e.target.value;
                        setValues(prev => ({ ...prev, spo2: val }));
                        if (touched.spo2) validateField('spo2', val);
                        else if (fieldErrors.spo2) setFieldErrors(prev => ({ ...prev, spo2: null }));
                      }}
                      onBlur={() => {
                        setTouched(prev => ({ ...prev, spo2: true }));
                        validateField('spo2', values.spo2);
                      }}
                      placeholder="--"
                      className={`w-32 rounded-lg border bg-white px-3 py-2.5 text-sm font-bold text-gray-800 outline-none transition ${
                        fieldErrors.spo2 ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-[#061E8A]'
                      }`}
                    />
                    <span className="text-[10px] font-bold text-gray-400">%</span>
                  </div>
                  {fieldErrors.spo2 && (
                    <p className="text-[10px] text-red-500 font-bold mt-1.5">{fieldErrors.spo2}</p>
                  )}
                </div>
                
                {/* Glucose - Additional Measurement */}
                <div className="mt-4 pt-4 border-t border-gray-100 col-span-2">
                  <h4 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">Additional Measurement</h4>
                  <div className="bg-[#FAFBFF] rounded-xl border border-gray-100 p-4 w-1/2">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 bg-white rounded-lg shadow-sm"><Droplet className="text-pink-500" /></div>
                      <span className="text-xs font-bold text-gray-700">Blood Glucose (Optional)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={values.glucose}
                          onChange={(e) => {
                            const val = e.target.value;
                            setValues(prev => ({ ...prev, glucose: val }));
                            if (touched.glucose) validateField('glucose', val);
                            else if (fieldErrors.glucose) setFieldErrors(prev => ({ ...prev, glucose: null }));
                          }}
                          onBlur={() => {
                            setTouched(prev => ({ ...prev, glucose: true }));
                            validateField('glucose', values.glucose);
                          }}
                          placeholder="--"
                          className={`w-32 rounded-lg border bg-white px-3 py-2.5 text-sm font-bold text-gray-800 outline-none transition ${
                            fieldErrors.glucose ? 'border-red-500 focus:border-red-500' : 'border-gray-200 focus:border-[#061E8A]'
                          }`}
                        />
                        <span className="text-[10px] font-bold text-gray-400">mg/dL</span>
                      </div>
                      {fieldErrors.glucose && (
                        <p className="text-[10px] text-red-500 font-bold mt-1.5">{fieldErrors.glucose}</p>
                      )}
                  </div>
                </div>
              </div>
            </div>

            {/* Medications (Collapsible) */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div 
                className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex items-center justify-between cursor-pointer"
                onClick={() => setIsMedsExpanded(!isMedsExpanded)}
              >
                <div className="flex items-center gap-3">
                  <Pill size={18} className="text-[#061E8A]" />
                  <h3 className="font-bold text-[#061E8A] text-sm">Medication Reconciliation (Secondary)</h3>
                </div>
                <div className="text-xs font-bold text-[#061E8A]">{isMedsExpanded ? "Hide" : "Show"}</div>
              </div>
              {isMedsExpanded && (
                <div className="p-6">
                  <textarea
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                    placeholder="List current medications and dosages patient is taking..."
                    className="w-full bg-[#FAFBFF] border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#061E8A] transition min-h-[100px] text-sm"
                  />
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Checks + Notes */}
          <div className="col-span-12 lg:col-span-5 space-y-6">
            {/* Clinical Checks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex items-center gap-3">
                <ClipboardCheck size={18} className="text-emerald-600" />
                <h3 className="font-bold text-[#061E8A] text-sm">Clinical Checks</h3>
              </div>
              <div className="p-6 space-y-3">
                {[
                  { key: "allergyVerified", label: "Allergy Verification", icon: <AlertTriangle size={16} className="text-orange-500" /> },
                  { key: "criticalProtocol", label: "Mark as Critical / Critical Protocol Applied", icon: <AlertCircle size={16} className="text-red-500" /> },
                ].map(item => (
                  <div
                    key={item.key}
                    onClick={() => handleCheckChange(item.key)}
                    className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${
                      clinicalChecks[item.key] ? 'bg-[#F0F3FF] border-[#D6DEFF]' : 'bg-white border-gray-100 hover:border-[#D6DEFF]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${clinicalChecks[item.key] ? 'bg-[#E8EDFF]' : 'bg-gray-50'}`}>{item.icon}</div>
                      <span className={`text-xs font-bold ${clinicalChecks[item.key] ? 'text-[#061E8A]' : 'text-gray-700'}`}>{item.label}</span>
                    </div>
                    <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                      clinicalChecks[item.key] ? 'bg-[#061E8A] border-[#061E8A] text-white' : 'border-gray-200'
                    }`}>
                      {clinicalChecks[item.key] && <Check size={14} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex items-center gap-3">
                <FileText size={18} className="text-gray-600" />
                <h3 className="font-bold text-[#061E8A] text-sm">Nurse Assessment Notes</h3>
              </div>
              <div className="p-6">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any specific observations or nursing notes..."
                  className="w-full bg-[#FAFBFF] border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#061E8A] transition min-h-[100px] text-sm"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <div className="flex gap-4">
                <button
                  onClick={handleCancel}
                  className="flex-1 px-5 py-3.5 rounded-xl border border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition flex items-center justify-center gap-2 text-sm"
                >
                  <XCircle size={16} /> Cancel
                </button>
                <button
                  onClick={onSubmit}
                  className="flex-[2] px-5 py-3.5 rounded-xl bg-[#061E8A] text-white font-bold hover:bg-[#04155f] shadow-lg transition flex items-center justify-center gap-2 text-sm"
                >
                  <Save size={16} /> Save Vitals
                </button>
              </div>
              {formError && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm font-bold">
                  <AlertTriangle size={18} className="shrink-0" />
                  {formError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Vitals History */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <History size={18} className="text-[#061E8A]" />
              <h3 className="font-bold text-[#061E8A] text-sm uppercase tracking-wider">Previous Vitals History</h3>
            </div>
            <span className="text-[10px] font-bold text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-100">
              {vitalsHistory.length} Records
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-white border-b border-gray-50">
                  <th className="px-6 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">Date & Time</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">Temp (°F)</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">Pulse</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">BP</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">SPO2</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {vitalsHistory.map((v, i) => (
                  <tr key={i} className="hover:bg-[#FAFBFF] transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-xs font-bold text-gray-800">{new Date(v.recordedAt).toLocaleDateString()}</p>
                      <p className="text-[10px] text-gray-400 font-bold">{new Date(v.recordedAt).toLocaleTimeString()}</p>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-gray-700">{v.temperature || '--'}</td>
                    <td className="px-4 py-4 text-xs font-medium text-gray-700">{v.heartRate || '--'}</td>
                    <td className="px-4 py-4 text-xs font-medium text-gray-700">{v.bloodPressure || '--'}</td>
                    <td className="px-4 py-4 text-xs font-medium text-gray-700">{v.spo2 ? `${v.spo2}%` : '--'}</td>
                    <td className="px-4 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        v.status === 'Critical' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => setSelectedRecord(v)}
                        className="text-xs font-bold text-[#061E8A] hover:text-[#04155f] transition-colors bg-[#F5F8FF] px-3 py-1.5 rounded-lg"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
                {vitalsHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-medium text-sm italic">
                      No previous records found for this patient.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* View Details Modal */}
      {selectedRecord && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setSelectedRecord(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden pointer-events-auto border border-gray-100 flex flex-col max-h-[90vh]">
              <div className="px-6 py-4 bg-[#F5F8FF] border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-[#061E8A] flex items-center gap-2">
                  <FileText size={18} /> Record Details
                </h3>
                <button onClick={() => setSelectedRecord(null)} className="text-gray-400 hover:text-gray-700 transition">
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-5">
                
                <div className="grid grid-cols-2 gap-4 bg-[#FAFBFF] p-4 rounded-xl border border-gray-100">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Status</p>
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase ${
                      selectedRecord.status === 'Critical' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      {selectedRecord.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Recorded At</p>
                    <p className="text-xs font-bold text-gray-800">
                      {new Date(selectedRecord.recordedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Recorded By</p>
                    <p className="text-xs font-bold text-gray-800">
                      {selectedRecord.nurseId ? `Nurse ID: ${selectedRecord.nurseId}` : "Not available"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1"><Droplet size={12} className="text-pink-500"/> Blood Glucose</p>
                  <p className="text-sm text-gray-800 font-medium bg-gray-50 p-3 rounded-xl border border-gray-100">
                    {selectedRecord.glucose ? `${selectedRecord.glucose} mg/dL` : "Not recorded"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Stored Notes / Medication Recon</p>
                  <div className="text-xs text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-100 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                    {selectedRecord.notes || "No notes available."}
                  </div>
                </div>

              </div>
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                <button onClick={() => setSelectedRecord(null)} className="px-5 py-2 bg-white border border-gray-200 text-gray-700 font-bold text-xs rounded-xl shadow-sm hover:bg-gray-50 transition">
                  Close
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <AdminConfirmModal
        open={showCancelModal}
        onCancel={() => setShowCancelModal(false)}
        onConfirm={() => navigate('/nurse/vitals')}
        title="Discard unsaved changes?"
        message="Your entered information has not been saved. Are you sure you want to leave without saving?"
        confirmText="Discard"
        cancelText="Continue Editing"
        iconType="warning"
      />
    </NurseLayout>
  );
}
