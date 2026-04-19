import { useMemo, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

const defaultVitals = [
  { key: "temperature", label: "Temperature", icon: "🌡️" },
  { key: "pulse", label: "Pulse Rate", icon: "💓" },
  { key: "pressure", label: "Pressure", icon: "🩺" },
  { key: "glucose", label: "Glucose", icon: "🧪" },
  { key: "cholesterol", label: "Cholesterol", icon: "🧬" },
];

export default function NurseAddVitals() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // States
  const [attachment, setAttachment] = useState(null);
  const [meta, setMeta] = useState({
    patientId: id || "HMS-200",
    name: "Jane Doe",
    ward: "G-24",
    bed: "102",
  });

  const [values, setValues] = useState({
    temperature: "",
    pulse: "",
    pressure: "",
    glucose: "",
    cholesterol: "",
  });

  const [notes, setNotes] = useState(
    "# In these notes, the nurse can add extra details which need to be provided (different from the traditional list above)."
  );

  const vitals = useMemo(() => defaultVitals, []);

  // --- Logic Handlers ---

  function setVal(k, v) {
    setValues((p) => ({ ...p, [k]: v }));
  }

  const clearVital = (key) => {
    setValues((prev) => ({ ...prev, [key]: "" }));
  };

  const focusInput = (key) => {
    const element = document.getElementById(`input-${key}`);
    if (element) element.focus();
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setAttachment(e.target.files[0]);
    }
  };

  async function onSubmit() {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const payload = {
        patientId: meta.patientId,
        status: "Stable",
        heartRate: values.pulse,
        bloodPressure: values.pressure,
        spo2: "",
        temperature: values.temperature,
        glucose: values.glucose,
        cholesterol: values.cholesterol,
        notes: notes,
        attachmentUrl: attachment?.name || ""
      };

      await axios.post(`${API_BASE_URL}/api/nurse/vitals`, payload, { headers });
      
      alert(`✅ Submitted vitals for ${meta.patientId} successfully!`);
      navigate("/nurse/vitals");
    } catch (error) {
      console.error("Error submitting vitals:", error);
      alert("Failed to submit vitals!");
    }
  }

  return (
    <NurseLayout title="Vitals & Monitoring  >  Add Vitals">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 max-w-5xl mx-auto">

        {/* Top Meta Data Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 pb-8 border-b border-gray-200">
          <Field label="Patient ID">
            <Input value={meta.patientId} onChange={(e) => setMeta({ ...meta, patientId: e.target.value })} />
          </Field>
          <Field label="Name">
            <Input value={meta.name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} />
          </Field>
          <Field label="Ward">
            <Input value={meta.ward} onChange={(e) => setMeta({ ...meta, ward: e.target.value })} />
          </Field>
          <Field label="Bed">
            <Input value={meta.bed} onChange={(e) => setMeta({ ...meta, bed: e.target.value })} />
          </Field>
        </div>

        {/* Vitals Entry List */}
        <div className="space-y-6">
          {vitals.map((v) => (
            <div key={v.key} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center group">
              {/* Icon & Label */}
              <div className="lg:col-span-4 bg-gray-50 border border-gray-200 rounded-xl px-5 py-4 flex items-center gap-4 font-semibold text-gray-700 transition group-hover:bg-blue-50/50 group-hover:border-blue-100">
                <span className="text-2xl">{v.icon}</span>
                <span className="text-base">{v.label}</span>
              </div>

              {/* Input Field */}
              <div className="lg:col-span-6">
                <Input
                  id={`input-${v.key}`}
                  value={values[v.key]}
                  onChange={(e) => setVal(v.key, e.target.value)}
                  placeholder={`Enter ${v.label}`}
                  className="bg-white"
                />
              </div>

              {/* Interactive Action Buttons */}
              <div className="lg:col-span-2 flex items-center justify-end gap-3 text-lg opacity-60 group-hover:opacity-100 transition">
                <button
                  title="View Current"
                  className="p-2 text-[#53B4E4] hover:bg-blue-50 rounded-lg transition"
                  onClick={() => alert(`${v.label}: ${values[v.key] || 'No value entered'}`)}
                >
                  👁️
                </button>
                <button
                  title="Edit Field"
                  className="p-2 text-orange-500 hover:bg-orange-50 rounded-lg transition"
                  onClick={() => focusInput(v.key)}
                >
                  ✎
                </button>
                <button
                  title="Clear Field"
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                  onClick={() => clearVital(v.key)}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Vital Notes Section */}
        <div className="mt-10">
          <div className="text-sm font-bold text-gray-700 uppercase mb-3">Vital Notes</div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={6}
            className="w-full rounded-xl border border-gray-300 bg-white px-5 py-4 outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent resize-none text-gray-700 transition shadow-sm"
          />
        </div>

        {/* Attachment & Action Footer */}
        <div className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100">
          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            onClick={() => fileInputRef.current.click()}
            className={`w-full md:w-auto px-6 py-3 rounded-xl border transition flex items-center justify-center gap-2 font-medium
              ${attachment ? "bg-green-50 border-green-200 text-green-700" : "bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-600"}`}
          >
            {attachment ? `✅ ${attachment.name}` : "📎 Attachment"}
          </button>

          <div className="flex w-full md:w-auto gap-4">
            <button
              onClick={() => navigate("/nurse/vitals")}
              className="flex-1 md:flex-none px-8 py-3 rounded-xl border border-gray-300 hover:bg-gray-50 font-semibold text-gray-600 transition"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              className="flex-1 md:flex-none px-8 py-3 rounded-xl bg-[#53B4E4] text-white font-bold shadow-md hover:bg-[#3D56A9] active:scale-95 transition"
            >
              Submit Vitals
            </button>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

// --- Small Reusable Helpers ---

function Field({ label, children, className = "" }) {
  return (
    <div className={className}>
      <div className="text-xs font-bold mb-2 text-gray-500 uppercase tracking-wide">{label}</div>
      {children}
    </div>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent text-gray-800 transition shadow-sm ${props.className || ''}`}
    />
  );
}