import { useMemo, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import NurseLayout from "../../components/layout/NurseLayout";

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

  function onSubmit() {
    const data = { meta, values, notes, fileName: attachment?.name };
    console.log("Submitting Data:", data);
    alert(`✅ Submitted vitals for ${meta.patientId} successfully!`);
    navigate("/nurse/vitals");
  }

  return (
    <NurseLayout title="Vitals & Monitoring  >  Add Vitals">
      <div className="bg-white rounded-2xl border shadow-sm p-8">
        
        {/* Top Meta Data Section */}
        <div className="grid grid-cols-12 gap-6 mb-8">
          <Field className="col-span-6" label="Patient ID">
            <Input value={meta.patientId} onChange={(e) => setMeta({ ...meta, patientId: e.target.value })} />
          </Field>
          <Field className="col-span-6" label="Name">
            <Input value={meta.name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} />
          </Field>
          <Field className="col-span-6" label="Ward">
            <Input value={meta.ward} onChange={(e) => setMeta({ ...meta, ward: e.target.value })} />
          </Field>
          <Field className="col-span-6" label="Bed">
            <Input value={meta.bed} onChange={(e) => setMeta({ ...meta, bed: e.target.value })} />
          </Field>
        </div>

        {/* Vitals Entry List */}
        <div className="space-y-4">
          {vitals.map((v) => (
            <div key={v.key} className="grid grid-cols-12 gap-4 items-center">
              {/* Icon & Label */}
              <div className="col-span-4 bg-[#F1F1F1] rounded-xl px-5 py-4 flex items-center gap-3 font-semibold text-[#1D242E]">
                <span className="text-xl">{v.icon}</span>
                <span>{v.label}</span>
              </div>

              {/* Input Field */}
              <div className="col-span-6">
                <Input
                  id={`input-${v.key}`}
                  value={values[v.key]}
                  onChange={(e) => setVal(v.key, e.target.value)}
                  placeholder={`Enter ${v.label}`}
                />
              </div>

              {/* Interactive Action Buttons */}
              <div className="col-span-2 flex items-center justify-end gap-4 text-xl">
                <button 
                  title="View Current" 
                  className="text-[#1E40AF] hover:scale-110 transition"
                  onClick={() => alert(`${v.label}: ${values[v.key] || 'No value entered'}`)}
                >
                  👁️
                </button>
                <button 
                  title="Edit Field" 
                  className="text-[#E4A812] hover:scale-110 transition"
                  onClick={() => focusInput(v.key)}
                >
                  ✎
                </button>
                <button 
                  title="Clear Field" 
                  className="text-[#C40E0E] hover:scale-110 transition"
                  onClick={() => clearVital(v.key)}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Vital Notes Section */}
        <div className="mt-8">
          <div className="text-sm font-semibold mb-2">Vital Notes</div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={6}
            className="w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-4 outline-none focus:ring-2 focus:ring-[#53B4E4] resize-none text-[#1D242E]"
          />
        </div>

        {/* Attachment & Action Footer */}
        <div className="mt-6 flex items-center justify-between">
          {/* Hidden File Input */}
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange} 
          />
          
          <button 
            onClick={() => fileInputRef.current.click()}
            className={`px-5 py-3 rounded-xl border transition flex items-center gap-2 font-medium
              ${attachment ? "bg-green-50 border-green-500 text-green-700" : "bg-[#F1F1F1] hover:bg-gray-200 text-[#1D242E]"}`}
          >
            {attachment ? `✅ ${attachment.name}` : "📎 Attachment"}
          </button>

          <div className="flex gap-4">
            <button
              onClick={() => navigate("/nurse/vitals")}
              className="px-6 py-3 rounded-xl border border-gray-300 hover:bg-gray-100 font-semibold transition"
            >
              Cancel
            </button>
            <button
              onClick={onSubmit}
              className="px-6 py-3 rounded-xl bg-[#53B4E4] text-white font-semibold hover:opacity-90 shadow-md active:scale-95 transition"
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
      <div className="text-sm font-semibold mb-2 text-[#1D242E]">{label}</div>
      {children}
    </div>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] text-[#1D242E] transition"
    />
  );
}