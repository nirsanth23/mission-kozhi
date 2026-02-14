import { useEffect, useState } from "react";
import NurseLayout from "../../components/layout/NurseLayout";

export default function NurseAdmissions() {
  const [form, setForm] = useState({
    patientId: "HMS-200",
    name: "Jane Doe",
    gender: "Male",
    dob: "2008-10-11",
    doctor: "Dr A Sharma",
    reason: "############################\n############################\n############################",
    ward: "G-24",
    bed: "102",
    notes: "############################\n############################\n############################",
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
      doctor: "Dr A Sharma",
    }));
    setStatusMsg("Cancelled (prototype)");
  }

  function onAdmit() {
    setStatusMsg(`✅ Patient ${form.patientId} admitted to ${form.ward}-${form.bed} (prototype)`);
  }

  const okNow = isAvailable(form.ward, form.bed);


  return (
    <NurseLayout title="Patient Admission">
      <div className="bg-white rounded-2xl shadow-sm border p-8">
        <div className="grid grid-cols-12 gap-8">
          {/* LEFT SIDE */}
          <div className="col-span-6 space-y-5">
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
          <div className="col-span-6 space-y-5">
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
  className={`font-semibold bg-gray-50 px-5 py-3 rounded-xl shadow-sm
  ${okNow ? "text-green-600" : "text-red-600"}`}
>
  {statusMsg}
</div>

            </div>

            <div className="flex justify-end gap-4 mt-6">
              <button
                onClick={onCancel}
                className="px-6 py-2 rounded-xl border border-gray-400 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={onAdmit}
                className="px-6 py-2 rounded-xl bg-[#53B4E4] text-white font-semibold hover:opacity-90"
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
      <div className="text-sm font-semibold mb-2">{label}</div>
      {children}
    </div>
  );
}

function Input(props) {
  return (
    <input
      {...props}
      className="w-full rounded-md border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4]"
    />
  );
}

function Select(props) {
  return (
    <select
      {...props}
      className="w-full rounded-md border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4]"
    />
  );
}

function Textarea(props) {
  return (
    <textarea
      {...props}
      rows={6}
      className="w-full rounded-md border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] resize-none"
    />
  );
}
