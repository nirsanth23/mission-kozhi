import { useState, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NursePatientTransfer() {
  const [patients, setPatients] = useState([]);
  const [beds, setBeds] = useState([]);
  const [patientId, setPatientId] = useState("");
  const [matched, setMatched] = useState(null);
  const [transferWard, setTransferWard] = useState("");
  const [transferBed, setTransferBed] = useState("");
  const [doctorApproved, setDoctorApproved] = useState(false);
  const [reason, setReason] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchPatients = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers });
      setPatients(response.data);
    } catch (error) {
      console.error("Error fetching patients:", error);
    }
  };

  const fetchBeds = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      setBeds(response.data);
    } catch (error) {
      console.error("Error fetching beds:", error);
    }
  };

  useEffect(() => {
    fetchPatients();
    fetchBeds();
  }, []);

  // Get unique wards from beds
  const wardOptions = [...new Set(beds.map(b => b.wardUnit))].filter(Boolean);

  // Get available beds for selected ward
  const availableBedsForWard = beds
    .filter(b => b.wardUnit === transferWard && (b.status || "").toLowerCase() === "available")
    .map(b => String(b.bedNumber));

  // Auto-lookup when patient ID changes
  const handleIdChange = (value) => {
    setPatientId(value);
    setSuccessMsg("");
    const upper = value.toUpperCase().trim();
    // WHY: We search through pre-fetched patient data locally for speed, identifying the patient as the nurse types their ID.
    const found = patients.find(p => (p.patientId || "").toUpperCase() === upper);
    if (found) {
      setMatched({
        name: found.patientName || "Unknown",
        currentWard: found.room || "N/A",
        currentBed: found.bed || "N/A",
        doctor: "Assigned Doctor",
      });
    } else {
      setMatched(null);
    }
  };

  const handleTransfer = async () => {
    if (!matched) return alert("Please enter a valid Patient ID first.");
    if (!transferWard || !transferBed) return alert("Please select a target Ward and Bed.");
    if (!doctorApproved) return alert("Transfer requires doctor approval confirmation.");
    if (matched.currentWard === transferWard && matched.currentBed === transferBed) {
      return alert("Target bed cannot be the same as the current bed.");
    }

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      
      // WHY: This POST request records the transfer event and updates the patient's room assignment in one atomic operation.
      await axios.post(`${API_BASE_URL}/api/nurse/transfers`, {
        patientId: patientId.toUpperCase(),
        patientName: matched.name,
        fromWard: matched.currentWard,
        fromBed: matched.currentBed,
        toWard: transferWard,
        toBed: transferBed,
        reason: reason,
        doctorApproved: doctorApproved,
        transferredBy: "Nurse",
      }, { headers });

      setSuccessMsg(`✅ Patient ${matched.name} (${patientId.toUpperCase()}) transferred to ${transferWard}-${transferBed}`);
      setTransferWard("");
      setTransferBed("");
      setDoctorApproved(false);
      setReason("");
    } catch (error) {
      console.error("Error creating transfer:", error);
      alert("Failed to process transfer!");
    }
  };

  const handleReset = () => {
    setPatientId("");
    setMatched(null);
    setTransferWard("");
    setTransferBed("");
    setDoctorApproved(false);
    setReason("");
    setSuccessMsg("");
  };

  return (
    <NurseLayout title="Patient Transfer">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 max-w-5xl mx-auto">
        <h3 className="text-xl font-bold mb-8 text-gray-800 border-b pb-4">Transfer Request Form</h3>

        {/* Patient ID Input */}
        <div className="mb-8">
          <Field label="Patient ID">
            <input
              type="text"
              value={patientId}
              onChange={(e) => handleIdChange(e.target.value)}
              placeholder="Type patient ID (e.g. HMS-PAT-001)..."
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm text-lg font-semibold"
            />
          </Field>
          {patientId && !matched && (
            <p className="text-sm text-[#D73F3F] mt-2 font-medium">⚠ No patient found with ID "{patientId.toUpperCase()}"</p>
          )}
          {matched && (
            <p className="text-sm text-[#2EB67D] mt-2 font-medium">✓ Patient found: {matched.name}</p>
          )}
        </div>

        {/* Form body — only show when patient is matched */}
        {matched && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* LEFT SIDE: Current Status */}
            <div className="lg:col-span-6 space-y-5">
              <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Current Status</h4>

              <Field label="Patient Name">
                <ReadOnlyInput value={matched.name} />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Current Ward">
                  <ReadOnlyInput value={matched.currentWard} />
                </Field>
                <Field label="Current Bed">
                  <ReadOnlyInput value={matched.currentBed} />
                </Field>
              </div>

              <Field label="Doctor Approval">
                <label className="flex items-center gap-3 cursor-pointer group p-3 rounded-xl border border-dashed border-gray-300 hover:border-labBlue transition bg-gray-50 hover:bg-white">
                  <input
                    type="checkbox"
                    checked={doctorApproved}
                    onChange={(e) => setDoctorApproved(e.target.checked)}
                    className="w-5 h-5 accent-labBlue rounded cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-gray-700 group-hover:text-labBlue transition">Doctor Approval Confirmed</span>
                </label>
              </Field>
            </div>

            {/* RIGHT SIDE: Transfer Targets */}
            <div className="lg:col-span-6 space-y-5">
              <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Transfer Details</h4>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Transfer Ward">
                  <select
                    value={transferWard}
                    onChange={(e) => { setTransferWard(e.target.value); setTransferBed(""); }}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm"
                  >
                    <option value="">Select Ward</option>
                    {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </Field>

                <Field label="Transfer Bed (Available)">
                  <select
                    value={transferBed}
                    disabled={!transferWard}
                    onChange={(e) => setTransferBed(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400 transition shadow-sm"
                  >
                    <option value="">Select Bed</option>
                    {availableBedsForWard.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Reason for Transfer">
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter clinical reason for transfer..."
                  rows={5}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent resize-none transition shadow-sm"
                />
              </Field>

              {successMsg && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm font-semibold text-[#2EB67D]">
                  {successMsg}
                </div>
              )}

              <div className="flex justify-end gap-4 pt-6 border-t border-gray-200 mt-4">
                <button
                  onClick={handleReset}
                  className="px-8 py-3 rounded-xl border border-gray-300 hover:bg-gray-50 font-semibold text-gray-600 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTransfer}
                  className="px-8 py-3 rounded-xl bg-labBlue text-white font-bold shadow-md hover:bg-labBlueHover active:scale-95 transition"
                >
                  Confirm Transfer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}

/* ---- Reusable helpers ---- */
function Field({ label, children }) {
  return (
    <div className="w-full">
      <div className="text-xs font-bold mb-2 text-gray-700 uppercase">{label}</div>
      {children}
    </div>
  );
}

function ReadOnlyInput({ value }) {
  return (
    <input
      value={value}
      disabled
      className="w-full rounded-xl border border-gray-200 bg-gray-50 text-gray-500 px-4 py-3 cursor-not-allowed shadow-sm"
    />
  );
}
