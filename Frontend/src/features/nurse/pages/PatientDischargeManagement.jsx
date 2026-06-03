import React, { useState, useEffect, useMemo } from "react";
import { Search, Plus, Calendar, FileText, ChevronDown, Check, X, ShieldAlert, FileClock } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function PatientDischargeManagement() {
  const [patientSearch, setPatientSearch] = useState("");
  const [patient, setPatient] = useState(null);

  const [form, setForm] = useState({
    dischargeDate: new Date().toISOString().split("T")[0],
    dischargeType: "Routine / Recovered",
    attendingPhysician: "Dr. Sarah Thompson",
    clinicalSummary: "",
    homeCareInstructions: ""
  });

  const [checklist, setChecklist] = useState({
    markedForDischarge: false,
    markedForDischargeBy: "",
    markedForDischargeAt: null,
    pharmacyClearance: false,
    pharmacyClearanceBy: "",
    pharmacyClearanceAt: null,
    billingClearance: false,
    billingClearanceBy: "",
    billingClearanceAt: null,
    physicalDischarge: false,
    physicalDischargeBy: "",
    physicalDischargeAt: null
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const handlePatientSearch = async () => {
    if (!patientSearch.trim()) return;
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/inpatient/${patientSearch.toUpperCase()}`, { headers });
      setPatient({
        id: response.data.patientId,
        name: response.data.patientName,
        ward: response.data.room, // Ward / Unit
        room: response.data.bed    // Bed / Room
      });
      setForm(prev => ({
        ...prev,
        attendingPhysician: response.data.doctorName || "Dr. Sarah Thompson"
      }));

      // Fetch discharge checklist
      try {
        const checkRes = await axios.get(`${API_BASE_URL}/api/nurse/discharge-checklist/${response.data.patientId}`, { headers });
        if (checkRes.data && checkRes.data.id) {
          setChecklist(checkRes.data);
          setForm({
            dischargeDate: checkRes.data.dischargeDate || new Date().toISOString().split("T")[0],
            dischargeType: checkRes.data.dischargeType || "Routine / Recovered",
            attendingPhysician: response.data.doctorName || "Dr. Sarah Thompson",
            clinicalSummary: checkRes.data.clinicalSummary || "",
            homeCareInstructions: checkRes.data.homeCareInstructions || ""
          });
        } else {
          // Reset checklist for new patient search
          setChecklist({
            markedForDischarge: false,
            markedForDischargeBy: "",
            markedForDischargeAt: null,
            pharmacyClearance: false,
            pharmacyClearanceBy: "",
            pharmacyClearanceAt: null,
            billingClearance: false,
            billingClearanceBy: "",
            billingClearanceAt: null,
            physicalDischarge: false,
            physicalDischargeBy: "",
            physicalDischargeAt: null
          });
        }
      } catch (err) {
        console.error("Failed to load checklist from server:", err);
      }
    } catch (error) {
      console.error("Failed to find inpatient details:", error);
      alert("Active inpatient not found. Please verify the Patient ID.");
    }
  };

  const toggleChecklist = (field) => {
    setChecklist(prev => {
      const newStatus = !prev[field];
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const author = session?.username || "Lead Nurse";
      const timestampField = field + "At";
      const authorField = field + "By";
      return {
        ...prev,
        [field]: newStatus,
        [timestampField]: newStatus ? new Date().toISOString() : null,
        [authorField]: newStatus ? author : null
      };
    });
  };

  const handleSaveDischarge = async (isFinal = false) => {
    if (!patient) return alert("Please specify an active patient first.");
    
    // Build payload
    const payload = {
      ...checklist,
      patientId: patient.id,
      clinicalSummary: form.clinicalSummary,
      homeCareInstructions: form.homeCareInstructions,
      dischargeType: form.dischargeType,
      dischargeDate: form.dischargeDate
    };

    if (isFinal) {
      if (!payload.markedForDischarge || !payload.pharmacyClearance || !payload.billingClearance) {
        alert("Cannot finalize discharge. Please ensure Doctor Clearance, Pharmacy Clearance, and Billing Clearance are all checked.");
        return;
      }
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const author = session?.username || "Lead Nurse";
      payload.physicalDischarge = true;
      payload.physicalDischargeBy = author;
      payload.physicalDischargeAt = new Date().toISOString();
    }

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/nurse/discharge-checklist`, payload, { headers });
      
      if (isFinal) {
        alert("Discharge finalized successfully! The bed has been marked as Available.");
        setPatient(null);
        setPatientSearch("");
        setChecklist({
          markedForDischarge: false,
          markedForDischargeBy: "",
          markedForDischargeAt: null,
          pharmacyClearance: false,
          pharmacyClearanceBy: "",
          pharmacyClearanceAt: null,
          billingClearance: false,
          billingClearanceBy: "",
          billingClearanceAt: null,
          physicalDischarge: false,
          physicalDischargeBy: "",
          physicalDischargeAt: null
        });
      } else {
        alert("Draft checklist saved successfully.");
      }
    } catch (error) {
      console.error("Error saving discharge checklist:", error);
      alert("Failed to save discharge checklist details.");
    }
  };

  const checklistItems = useMemo(() => {
    return [
      { 
        field: "markedForDischarge", 
        item: "Marked for Discharge (Doctor Clearance)", 
        timestamp: checklist.markedForDischargeAt ? new Date(checklist.markedForDischargeAt).toLocaleString() : "--:--", 
        author: checklist.markedForDischargeBy || "PENDING", 
        checked: !!checklist.markedForDischarge 
      },
      { 
        field: "pharmacyClearance", 
        item: "Pharmacy/Service Orders Clearance", 
        timestamp: checklist.pharmacyClearanceAt ? new Date(checklist.pharmacyClearanceAt).toLocaleString() : "--:--", 
        author: checklist.pharmacyClearanceBy || "PENDING", 
        checked: !!checklist.pharmacyClearance 
      },
      { 
        field: "billingClearance", 
        item: "Billing Clearance (Account Settlement)", 
        timestamp: checklist.billingClearanceAt ? new Date(checklist.billingClearanceAt).toLocaleString() : "--:--", 
        author: checklist.billingClearanceBy || "PENDING", 
        checked: !!checklist.billingClearance 
      },
      { 
        field: "physicalDischarge", 
        item: "Physical Discharge (Nurse Checklist complete)", 
        timestamp: checklist.physicalDischargeAt ? new Date(checklist.physicalDischargeAt).toLocaleString() : "--:--", 
        author: checklist.physicalDischargeBy || "PENDING", 
        checked: !!checklist.physicalDischarge 
      }
    ];
  }, [checklist]);

  const completionPercentage = useMemo(() => {
    let count = 0;
    if (checklist.markedForDischarge) count += 25;
    if (checklist.pharmacyClearance) count += 25;
    if (checklist.billingClearance) count += 25;
    if (checklist.physicalDischarge) count += 25;
    return count;
  }, [checklist]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          patient discharge
        </div>

        {/* Title Block */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Patient Discharge Management</h1>
            <p className="text-sm text-gray-500 mt-1">Manage clinical and administrative workflows for patient checkout.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => handleSaveDischarge(false)}
              className="border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              Save Draft
            </button>
            <button 
              onClick={() => handleSaveDischarge(true)}
              className="rounded-xl bg-blue-900 px-6 py-2.5 text-white text-sm font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
            >
              Finalize Discharge
            </button>
          </div>
        </div>

        {/* Search patient */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex gap-4 max-w-xl">
          <input 
            placeholder="Type patient ID (e.g. HMS-PAT-001 or P001)..."
            value={patientSearch}
            onChange={(e) => setPatientSearch(e.target.value)}
            className="flex-1 rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
          />
          <button 
            onClick={handlePatientSearch}
            className="bg-blue-900 text-white px-5 rounded-xl text-xs font-bold shadow-sm hover:bg-blue-800"
          >
            Search Inpatient
          </button>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Panel */}
          <div className="lg:col-span-8 space-y-6">
            {/* Details Card */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-bold text-gray-800 text-sm border-b pb-2 mb-4">Patient Location</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">Ward Name</label>
                    <p className="font-bold text-gray-900">{patient ? patient.ward : "—"}</p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 uppercase mb-1">Room / Bed No.</label>
                    <p className="font-bold text-gray-900">{patient ? `Room ${patient.room}` : "—"}</p>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-sm border-b pb-2 mb-4">Active Patient</h3>
                {patient ? (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-800 flex items-center justify-center font-bold text-sm">
                      {patient.name.split(" ").map(n => n[0]).join("")}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{patient.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">ID: {patient.id}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">No active patient loaded</p>
                )}
              </div>
            </div>

            {/* Discharge Form details */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-800 border-b pb-3 mb-2 flex items-center gap-2">
                📋 Discharge Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Discharge Date & Time</label>
                  <input
                    type="date"
                    value={form.dischargeDate}
                    onChange={(e) => setForm(p => ({ ...p, dischargeDate: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Discharge Type</label>
                  <select
                    value={form.dischargeType}
                    onChange={(e) => setForm(p => ({ ...p, dischargeType: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-3 text-sm font-semibold text-gray-700 outline-none"
                  >
                    <option>Routine / Recovered</option>
                    <option>Discharge Against Medical Advice (DAMA)</option>
                    <option>Referral to Other Facility</option>
                    <option>Expired</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Attending Physician</label>
                  <input
                    type="text"
                    disabled
                    value={form.attendingPhysician}
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 text-gray-500 px-4 py-3 text-sm font-semibold outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Discharge Workflow Tracking */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-gray-800 border-b pb-2 mb-1">
                ⚙️ Discharge Workflow Tracking
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="text-xs font-bold text-gray-400 uppercase border-b border-gray-100">
                      <th className="py-2.5 px-3 text-center w-16">Status</th>
                      <th className="py-2.5 px-3">Checklist Item</th>
                      <th className="py-2.5 px-3">Timestamp</th>
                      <th className="py-2.5 px-3">Authorized By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-semibold text-gray-700">
                    {checklistItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/20 transition-colors">
                        <td className="py-4 px-3 text-center">
                          <div 
                            onClick={() => toggleChecklist(item.field)}
                            className={`mx-auto w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer transition ${
                              item.checked ? 'bg-blue-900 border-blue-900 text-white' : 'border-gray-300 hover:border-blue-900'
                            }`}
                          >
                            {item.checked && <Check size={14} strokeWidth={3} />}
                          </div>
                        </td>
                        <td className="py-4 px-3 text-gray-900">{item.item}</td>
                        <td className="py-4 px-3 text-xs text-gray-500">{item.timestamp}</td>
                        <td className="py-4 px-3">
                          <span className={`px-2.5 py-0.5 rounded-md text-[10px] uppercase font-black tracking-wider ${
                            item.author === 'PENDING' ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {item.author}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="lg:col-span-4 space-y-6">
            {/* Remarks Form */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-5">
              <h3 className="font-bold text-gray-800 text-sm border-b pb-2 mb-1">
                ✍️ Discharge Remarks
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Clinical Summary</label>
                  <textarea
                    rows={3}
                    placeholder="Enter clinical summary..."
                    value={form.clinicalSummary}
                    onChange={(e) => setForm(p => ({ ...p, clinicalSummary: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none resize-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Home Care Instructions</label>
                  <textarea
                    rows={3}
                    placeholder="Enter instructions for patient..."
                    value={form.homeCareInstructions}
                    onChange={(e) => setForm(p => ({ ...p, homeCareInstructions: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none resize-none font-semibold"
                  />
                </div>
                <button 
                  type="button"
                  className="w-full py-2.5 border border-dashed border-gray-300 hover:border-blue-900 rounded-xl text-xs font-bold text-gray-500 hover:text-blue-900 flex items-center justify-center gap-2 transition"
                >
                  <FileClock size={16} />
                  Attach Patient Summary PDF
                </button>
              </div>
            </div>

            {/* Discharge Readiness Card */}
            <div className="bg-blue-950 text-white rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-sm border-b border-white/10 pb-2 mb-1">
                Discharge Readiness
              </h3>
              <div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-white/60 font-semibold">Completion Status</span>
                  <span className="font-bold">{completionPercentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden mt-2">
                  <div className="bg-blue-400 h-full transition-all duration-300" style={{ width: `${completionPercentage}%` }}></div>
                </div>
              </div>
              <div className="space-y-2 mt-4 text-xs font-semibold text-white/80">
                <div className="flex items-center gap-2">
                  <span className={checklist.markedForDischarge ? "text-green-400" : "text-white/40"}>✓</span>
                  <span className={checklist.markedForDischarge ? "" : "line-through text-white/40"}>Doctor clearance (Marked)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={checklist.pharmacyClearance ? "text-green-400" : "text-white/40"}>✓</span>
                  <span className={checklist.pharmacyClearance ? "" : "line-through text-white/40"}>Pharmacy clearance received</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={checklist.billingClearance ? "text-green-400" : "text-white/40"}>✓</span>
                  <span className={checklist.billingClearance ? "" : "line-through text-white/40"}>Billing clearance received</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={checklist.physicalDischarge ? "text-green-400" : "text-white/40"}>✓</span>
                  <span className={checklist.physicalDischarge ? "" : "line-through text-white/40"}>Physical discharge completed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
