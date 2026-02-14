import { useState, useMemo } from "react";
import NurseLayout from "../../components/layout/NurseLayout";

export default function NursePatientTransfer() {
  const [form, setForm] = useState({
    patientId: "HMS-200",
    name: "Jane Doe",
    currentWard: "G-24",
    currentBed: "102",
    transferWard: "",
    transferBed: "",
    doctor: "Dr A Sharma",
    doctorApproved: false,
    reason: ""
  });

  // Mock data for ward/bed availability
  const wardOptions = ["G-24", "ICU-1", "ICU-2", "General-B"];
  const availableBeds = {
    "G-24": ["101", "103", "105"],
    "ICU-1": ["201", "202"],
    "ICU-2": ["301"],
    "General-B": ["401", "402", "403", "404"]
  };

  const handleTransfer = () => {
    if (!form.transferWard || !form.transferBed) {
      return alert("Please select a target Ward and Bed for transfer.");
    }
    if (!form.doctorApproved) {
      return alert("Transfer requires doctor approval confirmation.");
    }
    if (form.currentWard === form.transferWard && form.currentBed === form.transferBed) {
      return alert("Target bed cannot be the same as the current bed.");
    }

    alert(`✅ Success: Patient ${form.name} transferred to ${form.transferWard}-${form.transferBed}.`);
    // Reset transfer fields after success
    setForm(prev => ({ ...prev, transferWard: "", transferBed: "", doctorApproved: false, reason: "" }));
  };

  return (
    <NurseLayout title="Patient Transfer">
      <div className="bg-white rounded-2xl border shadow-sm p-8">
        <div className="grid grid-cols-12 gap-10">
          
          {/* LEFT SIDE: Current Status */}
          <div className="col-span-6 space-y-6">
            <Field label="Patient ID">
              <Input value={form.patientId} disabled className="bg-gray-100 cursor-not-allowed" />
            </Field>

            <Field label="Current Ward">
              <Input value={form.currentWard} disabled className="bg-gray-100 cursor-not-allowed" />
            </Field>

            <Field label="Current Bed">
              <Input value={form.currentBed} disabled className="bg-gray-100 cursor-not-allowed" />
            </Field>

            <Field label="Admitting Doctor">
              <div className="space-y-3">
                <Input value={form.doctor} disabled className="bg-gray-100 cursor-not-allowed" />
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={form.doctorApproved}
                    onChange={(e) => setForm({...form, doctorApproved: e.target.checked})}
                    className="w-5 h-5 accent-[#53B4E4] rounded cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-gray-600 group-hover:text-black">Doctor Approval Required</span>
                </label>
              </div>
            </Field>
          </div>

          {/* RIGHT SIDE: Transfer Targets */}
          <div className="col-span-6 space-y-6">
            <Field label="Name">
              <Input value={form.name} disabled className="bg-gray-100 cursor-not-allowed" />
            </Field>

            <div className="grid grid-cols-2 gap-4">
              <Field label="Transfer Ward">
                <select 
                  value={form.transferWard}
                  onChange={(e) => setForm({...form, transferWard: e.target.value, transferBed: ""})}
                  className="w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] transition"
                >
                  <option value="">Select Ward</option>
                  {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </Field>

              <Field label="Transfer Bed">
                <select 
                  value={form.transferBed}
                  disabled={!form.transferWard}
                  onChange={(e) => setForm({...form, transferBed: e.target.value})}
                  className="w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] disabled:bg-gray-50 transition"
                >
                  <option value="">Select Bed</option>
                  {form.transferWard && availableBeds[form.transferWard].map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Reason for Transfer">
              <textarea 
                value={form.reason}
                onChange={(e) => setForm({...form, reason: e.target.value})}
                placeholder="Enter clinical reason for transfer..."
                rows={5}
                className="w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-4 outline-none focus:ring-2 focus:ring-[#53B4E4] resize-none transition"
              />
            </Field>

            <div className="flex justify-end gap-4 pt-4">
              <button 
                onClick={() => setForm(prev => ({...prev, transferWard: "", transferBed: "", doctorApproved: false, reason: ""}))}
                className="px-8 py-3 rounded-xl border border-gray-300 hover:bg-gray-100 font-semibold transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleTransfer}
                className="px-8 py-3 rounded-xl bg-[#53B4E4] text-white font-bold shadow-md hover:opacity-90 active:scale-95 transition"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}

// Reusable Local Helpers
function Field({ label, children }) {
  return (
    <div className="w-full">
      <div className="text-sm font-bold mb-2 text-[#1D242E]">{label}</div>
      {children}
    </div>
  );
}

function Input({ className = "", ...props }) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-gray-300 bg-[#EAF2F9] px-4 py-3 outline-none focus:ring-2 focus:ring-[#53B4E4] transition ${className}`}
    />
  );
}