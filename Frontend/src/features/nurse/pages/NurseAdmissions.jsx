import { useEffect, useState } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseAdmissions() {
  const [form, setForm] = useState({
    patientId: "",
    name: "",
    gender: "Male",
    dob: "",
    doctor: "",
    reason: "",
    ward: "",
    bed: "",
    notes: "",
    isEmergency: false,
  });

  const [beds, setBeds] = useState([]);
  const [requests, setRequests] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    fetchBeds();
    fetchRequests();
  }, []);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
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

  const fetchRequests = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/admissions`, { headers });
      setRequests(response.data);
    } catch (error) {
      console.error("Error fetching admission requests:", error);
    }
  };

  const wardOptions = [...new Set(beds.map(b => b.wardUnit))].filter(Boolean);
  const availableBedsForWard = beds
    .filter(b => b.wardUnit === form.ward && (b.status || "").toLowerCase() === "available")
    .map(b => String(b.bedNumber));

  function update(field, value) {
    setForm((p) => ({ ...p, [field]: value }));
    setStatusMsg("");
  }

  function onCancel() {
    setForm({ patientId: "", name: "", gender: "Male", dob: "", doctor: "", reason: "", ward: "", bed: "", notes: "", isEmergency: false });
    setStatusMsg("");
  }

  async function onAdmit() {
    if (!form.patientId || !form.name) {
      return alert("Patient ID and Name are required!");
    }
    if (!form.ward || !form.bed) {
      return alert("Please select Ward and Bed!");
    }

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/nurse/admissions`, {
        patientId: form.patientId,
        patientName: form.name,
        gender: form.gender,
        dob: form.dob,
        admittingDoctor: form.doctor,
        admissionReason: form.reason,
        ward: form.ward,
        bed: form.bed,
        admissionNotes: form.notes,
        emergencyCase: form.isEmergency,
        requestedBy: "Nurse",
      }, { headers });

      if (form.isEmergency) {
        setStatusMsg(`✅ EMERGENCY Admission complete for ${form.patientId}. Patient is now in the Inpatient list.`);
      } else {
        setStatusMsg(`✅ Admission request submitted for ${form.patientId}. Waiting for Receptionist approval.`);
      }
      fetchRequests();
      fetchBeds(); // Refresh bed list
    } catch (error) {
      console.error("Error submitting admission:", error);
      alert("Failed to submit admission request!");
    }
  }

  function getStatusBadge(status) {
    switch (status) {
      case "APPROVED": return "bg-[#2EB67D] text-white";
      case "REJECTED": return "bg-[#D73F3F] text-white";
      default: return "bg-[#E4A812] text-white";
    }
  }

  return (
    <NurseLayout title="Patient Admission">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 mb-8">
        <div className="grid grid-cols-12 gap-8">
          {/* LEFT SIDE */}
          <div className="col-span-12 md:col-span-6 space-y-6">
            <Field label="Patient ID">
              <Input value={form.patientId} onChange={(e) => update("patientId", e.target.value)} placeholder="e.g. HMS-PAT-001" />
            </Field>

            <Field label="Name">
              <Input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Patient full name" />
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
              <Input value={form.doctor} onChange={(e) => update("doctor", e.target.value)} placeholder="Dr. Name" />
            </Field>
          </div>

          {/* RIGHT SIDE */}
          <div className="col-span-12 md:col-span-6 space-y-6">
            <Field label="Reason for Admission">
              <Textarea value={form.reason} onChange={(e) => update("reason", e.target.value)} placeholder="Enter reason..." />
            </Field>

            <div className="grid grid-cols-2 gap-6">
              <Field label="Ward">
                <Select value={form.ward} onChange={(e) => { update("ward", e.target.value); update("bed", ""); }}>
                  <option value="">Select Ward</option>
                  {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
                </Select>
              </Field>
              <Field label="Bed (Available)">
                <Select value={form.bed} onChange={(e) => update("bed", e.target.value)} disabled={!form.ward}>
                  <option value="">Select Bed</option>
                  {availableBedsForWard.map(b => <option key={b} value={b}>{b}</option>)}
                </Select>
              </Field>
            </div>

            <Field label="Admission Notes">
              <Textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Additional notes..." />
            </Field>

            <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
              <input
                type="checkbox"
                id="isEmergency"
                checked={form.isEmergency}
                onChange={(e) => update("isEmergency", e.target.checked)}
                className="w-5 h-5 accent-red-600 cursor-pointer"
              />
              <label htmlFor="isEmergency" className="text-sm font-bold text-red-700 cursor-pointer flex flex-col">
                <span>Emergency Case? (Direct Admission)</span>
                <span className="text-[11px] font-normal opacity-80 italic">Skips receptionist approval and admits patient immediately.</span>
              </label>
            </div>

            {statusMsg && (
              <div className={`font-semibold px-4 py-3 rounded-lg text-sm transition-colors border ${statusMsg.includes("✅") ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-700"}`}>
                {statusMsg}
              </div>
            )}

            <div className="flex justify-end gap-3 mt-8">
              <button onClick={onCancel} className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition">
                Cancel
              </button>
              <button onClick={onAdmit} className="px-6 py-2.5 rounded-xl bg-labBlue text-white font-semibold hover:bg-labBlueHover shadow-md transition">
                Submit Admission Request
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Previous Requests Table */}
      {requests.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-bold text-gray-800 font-[Poppins]">Previous Admission Requests</h3>
          </div>
          <div className="bg-[#F1F1F1] px-6 py-3 grid grid-cols-[120px_160px_120px_120px_120px_100px] gap-4 text-[#000] font-[Poppins] text-[14px] font-medium">
            <div>Patient ID</div>
            <div>Name</div>
            <div>Ward</div>
            <div>Bed</div>
            <div>Date</div>
            <div className="text-center">Status</div>
          </div>
          <div className="max-h-[250px] overflow-y-auto">
            {requests.map(req => (
              <div key={req.id} className="px-6 py-3 grid grid-cols-[120px_160px_120px_120px_120px_100px] gap-4 items-center border-b border-gray-50 text-[14px] font-[Poppins] text-gray-700 hover:bg-gray-50">
                <div>{req.patientId}</div>
                <div>{req.patientName}</div>
                <div>{req.ward}</div>
                <div>{req.bed}</div>
                <div className="text-sm">{req.createdAt ? new Date(req.createdAt).toLocaleDateString() : "N/A"}</div>
                <div className="text-center">
                  <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(req.status)}`}>{req.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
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
      className={`w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition-all shadow-sm ${props.disabled ? 'bg-gray-50 text-gray-400' : ''}`}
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
