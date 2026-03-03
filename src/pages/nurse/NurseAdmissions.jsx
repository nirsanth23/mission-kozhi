import { useEffect, useState } from "react";
import NurseLayout from "../../components/layout/NurseLayout";

export default function NurseAdmissions() {
  const [form, setForm] = useState({
    patientId: "HMS-200",
    name: "Jane Doe",
    gender: "Male",
    dob: "2008-10-11",
    doctor: "Dr. Perera",
    reason: "Patient admitted with complaints of persistent chest pain radiating to left arm. ECG shows ST-segment changes. Referred for observation and further cardiac evaluation.",
    ward: "G-24",
    bed: "102",
    notes: "Patient is conscious and oriented. Vitals recorded on arrival — BP: 140/90, HR: 92bpm, SpO2: 96%. IV line secured. Awaiting cardiologist review. Family has been informed.",
  });

  const availabilityMap = {
    "G-24-101": true,
    "G-24-102": true,
    "G-24-103": false,
    "G-24-104": false,
    "ICU-1-101": false,
    "ICU-2-101": true,
  };

  function bedKey(ward, bed) {
    return `${ward}-${bed}`;
  }

  function isAvailable(ward, bed) {
    const key = bedKey(ward, bed);
    return availabilityMap[key] ?? false; // default: Not Available
  }

  const [statusMsg, setStatusMsg] = useState(() => {
    const ok = isAvailable(form.ward, form.bed);
    return `Bed ${bedKey(form.ward, form.bed)}: ${ok ? "Available" : "Not Available"}`;
  });

  useEffect(() => {
    const ok = isAvailable(form.ward, form.bed);
    setStatusMsg(`Bed ${bedKey(form.ward, form.bed)}: ${ok ? "Available" : "Not Available"}`);
  }, [form.ward, form.bed]);


  function update(field, value) {
    setForm((p) => ({ ...p, [field]: value }));
  }

  function onCancel() {
    // reset to default
    setForm((p) => ({
      ...p,
      name: "Jane Doe",
      gender: "Male",
      dob: "2008-10-11",
      doctor: "Dr. Perera",
    }));
    setStatusMsg("Cancelled (prototype)");
  }

  function onAdmit() {
    setStatusMsg(`✅ Patient ${form.patientId} admitted to ${form.ward}-${form.bed} (prototype)`);
  }

  const okNow = isAvailable(form.ward, form.bed);


  return (
    <NurseLayout title="Patient Admission">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
        <div className="grid grid-cols-12 gap-8">
          {/* LEFT SIDE */}
          <div className="col-span-12 md:col-span-6 space-y-6">
            <Field label="Patient ID">
              <Input value={form.patientId} onChange={(e) => update("patientId", e.target.value)} />
            </Field>

            <Field label="Name">
              <Input value={form.name} onChange={(e) => update("name", e.target.value)} />
            </Field>

            <Field label="Gender">
              <Select value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                <option>Male</option>
                <option>Female</option>
              </Select>
            </Field>

            <Field label="Date of Birth">
              <Input type="date" value={form.dob} onChange={(e) => update("dob", e.target.value)} />
            </Field>

            <Field label="Admitting Doctor">
              <Input value={form.doctor} onChange={(e) => update("doctor", e.target.value)} />
            </Field>
          </div>

          {/* RIGHT SIDE */}
          <div className="col-span-12 md:col-span-6 space-y-6">
            <Field label="Reason for Admission">
              <Textarea value={form.reason} onChange={(e) => update("reason", e.target.value)} />
            </Field>

            <div className="grid grid-cols-2 gap-6">
              <Field label="Ward">
                <Input value={form.ward} onChange={(e) => update("ward", e.target.value)} />
              </Field>
              <Field label="Bed">
                <Input value={form.bed} onChange={(e) => update("bed", e.target.value)} />
              </Field>
            </div>

            <Field label="Admission Notes">
              <Textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} />
            </Field>

            <div className="flex justify-end">
              <div
                className={`font-semibold px-4 py-2 rounded-lg text-sm transition-colors border
                ${okNow ? "bg-[#2EB67D] text-white border-transparent" : "bg-[#D73F3F] text-white border-transparent"}`}
              >
                {statusMsg}
              </div>

            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button
                onClick={onCancel}
                className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={onAdmit}
                className="px-6 py-2.5 rounded-xl bg-labBlue text-white font-semibold hover:bg-labBlueHover shadow-md transition"
              >
                Admit Patient
              </button>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

/* ---- Small reusable UI helpers ---- */

function Field({ label, children }) {
  return (
    <div>
      <div className="text-sm font-semibold text-gray-700 mb-1.5">{label}</div>
      {children}
    </div>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition-all shadow-sm"
    />
  );
}

function Select(props) {
  return (
    <select
      {...props}
      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition-all shadow-sm"
    />
  );
}

function Textarea(props) {
  return (
    <textarea
      {...props}
      rows={5}
      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition-all resize-none shadow-sm"
    />
  );
}
