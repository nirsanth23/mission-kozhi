import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  User, FileText, ClipboardList, Paperclip, CheckCircle2, Circle, 
  ChevronRight, Settings, Clock
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";

export default function PatientDischargeManagement() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const patientIdParam = searchParams.get("patientId") || "";

  const [inpatients, setInpatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(patientIdParam);
  const [loading, setLoading] = useState(true);

  // Discharge checklist state
  const [checklist, setChecklist] = useState({
    patientId: "",
    markedForDischarge: false,
    markedForDischargeBy: null,
    markedForDischargeAt: null,
    pharmacyClearance: false,
    pharmacyClearanceBy: null,
    pharmacyClearanceAt: null,
    billingClearance: false,
    billingClearanceBy: null,
    billingClearanceAt: null,
    physicalDischarge: false,
    physicalDischargeBy: null,
    physicalDischargeAt: null,
    clinicalSummary: "",
    homeCareInstructions: "",
    dischargeType: "Routine / Recovered",
    dischargeDate: ""
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers, session };
  };

  const fetchInpatients = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      // Fetch all admitted patients from receptionist inpatient endpoint to get doctorName/dates
      const res = await axios.get(`${API_BASE_URL}/api/inpatient`, { headers });
      // Filter out discharged ones
      const activeInpatients = res.data.filter(p => p.status !== "DISCHARGED");
      setInpatients(activeInpatients);
    } catch (error) {
      console.error("Failed to fetch inpatients:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChecklist = async (patientId) => {
    if (!patientId) return;
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const res = await axios.get(`${API_BASE_URL}/api/nurse/discharge-checklist/${patientId}`, { headers });
      if (res.data) {
        setChecklist({
          patientId: res.data.patientId || patientId,
          markedForDischarge: res.data.markedForDischarge || false,
          markedForDischargeBy: res.data.markedForDischargeBy || null,
          markedForDischargeAt: res.data.markedForDischargeAt || null,
          pharmacyClearance: res.data.pharmacyClearance || false,
          pharmacyClearanceBy: res.data.pharmacyClearanceBy || null,
          pharmacyClearanceAt: res.data.pharmacyClearanceAt || null,
          billingClearance: res.data.billingClearance || false,
          billingClearanceBy: res.data.billingClearanceBy || null,
          billingClearanceAt: res.data.billingClearanceAt || null,
          physicalDischarge: res.data.physicalDischarge || false,
          physicalDischargeBy: res.data.physicalDischargeBy || null,
          physicalDischargeAt: res.data.physicalDischargeAt || null,
          clinicalSummary: res.data.clinicalSummary || "",
          homeCareInstructions: res.data.homeCareInstructions || "",
          dischargeType: res.data.dischargeType || "Routine / Recovered",
          dischargeDate: res.data.dischargeDate || ""
        });
      }
    } catch (e) {
      console.error("Error fetching checklist:", e);
    }
  };

  useEffect(() => {
    fetchInpatients();
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      fetchChecklist(selectedPatientId);
    }
  }, [selectedPatientId]);

  const selectedPatient = useMemo(() => {
    return inpatients.find(p => p.patientId === selectedPatientId);
  }, [inpatients, selectedPatientId]);

  const handlePatientChange = (e) => {
    const pId = e.target.value;
    setSelectedPatientId(pId);
    if (!pId) {
      setChecklist({
        patientId: "",
        markedForDischarge: false,
        markedForDischargeBy: null,
        markedForDischargeAt: null,
        pharmacyClearance: false,
        pharmacyClearanceBy: null,
        pharmacyClearanceAt: null,
        billingClearance: false,
        billingClearanceBy: null,
        billingClearanceAt: null,
        physicalDischarge: false,
        physicalDischargeBy: null,
        physicalDischargeAt: null,
        clinicalSummary: "",
        homeCareInstructions: "",
        dischargeType: "Routine / Recovered",
        dischargeDate: ""
      });
    }
  };

  const handleToggleChecklist = (field) => {
    const currentVal = !!checklist[field];
    const newVal = !currentVal;
    const { session } = getApiConfig();
    const username = session.username || "Nurse";
    const now = new Date().toISOString().substring(0, 19);

    setChecklist(prev => ({
      ...prev,
      [field]: newVal,
      [`${field}By`]: newVal ? username : null,
      [`${field}At`]: newVal ? now : null
    }));
  };

  const formatTimestamp = (isoString) => {
    if (!isoString) return "--:--";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString() + " " + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return isoString;
    }
  };

  const handleSave = async (isFinal = false) => {
    if (!selectedPatientId) {
      toast.error("Please select a patient first.");
      return;
    }

    const { API_BASE_URL, headers, session } = getApiConfig();
    const username = session.username || "Nurse";
    const now = new Date().toISOString().substring(0, 19);

    let toSend = { 
      ...checklist,
      patientId: selectedPatientId
    };

    if (isFinal) {
      toSend.physicalDischarge = true;
      toSend.physicalDischargeBy = username;
      toSend.physicalDischargeAt = now;
    }

    try {
      await axios.post(`${API_BASE_URL}/api/nurse/discharge-checklist`, toSend, { headers });
      toast.success(isFinal ? "Discharge finalized successfully!" : "Draft saved successfully!");
      if (isFinal) {
        navigate("/nurse/beds");
      } else {
        fetchChecklist(selectedPatientId);
      }
    } catch (e) {
      console.error("Error saving discharge checklist:", e);
      toast.error("Failed to save discharge checklist.");
    }
  };

  // Workflow items built dynamically from state
  const workflowItems = useMemo(() => {
    return [
      { 
        status: checklist.markedForDischarge, 
        item: "Marked for Discharge", 
        timestamp: formatTimestamp(checklist.markedForDischargeAt), 
        authorizedBy: checklist.markedForDischargeBy || "Click to Authorize",
        field: "markedForDischarge"
      },
      { 
        status: checklist.pharmacyClearance, 
        item: "Pharmacy/Service Orders Clearance", 
        timestamp: formatTimestamp(checklist.pharmacyClearanceAt), 
        authorizedBy: checklist.pharmacyClearanceBy || "Click to Authorize",
        field: "pharmacyClearance"
      },
      { 
        status: checklist.billingClearance, 
        item: "Billing Clearance", 
        timestamp: formatTimestamp(checklist.billingClearanceAt), 
        authorizedBy: checklist.billingClearanceBy || "Click to Authorize",
        field: "billingClearance"
      },
      { 
        status: checklist.physicalDischarge, 
        item: "Physical Discharge", 
        timestamp: formatTimestamp(checklist.physicalDischargeAt), 
        authorizedBy: checklist.physicalDischargeBy || "Click to Authorize",
        field: "physicalDischarge"
      }
    ];
  }, [checklist]);

  const completionPct = useMemo(() => {
    const doneCount = [
      checklist.markedForDischarge,
      checklist.pharmacyClearance,
      checklist.billingClearance,
      checklist.physicalDischarge
    ].filter(Boolean).length;
    return Math.round((doneCount / 4) * 100);
  }, [checklist]);

  const readinessItems = useMemo(() => {
    return [
      { label: "Clinical orders finalized", done: checklist.markedForDischarge },
      { label: "Pharmacy clearance received", done: checklist.pharmacyClearance },
      { label: "Billing clearance received", done: checklist.billingClearance },
      { label: "Physical discharge completed", done: checklist.physicalDischarge }
    ];
  }, [checklist]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A]">Patient Discharge Management</h1>
            <p className="text-sm text-gray-400 mt-1">Manage clinical and administrative workflows for patient checkout.</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => handleSave(false)}
              className="px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition"
            >
              Save Draft
            </button>
            <button 
              onClick={() => handleSave(true)}
              className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition"
            >
              Finalize Discharge
            </button>
          </div>
        </div>

        {/* ─── Main Content (8:4) ─── */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <p className="text-[#061E8A] font-semibold animate-pulse">Loading patient and checklist details...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ─── Left Column ─── */}
            <div className="lg:col-span-8 space-y-6">
              {/* Patient Location + Active Patient */}
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">Patient Location</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 mb-1.5">Ward Name</label>
                      <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700">
                        {selectedPatient ? selectedPatient.ward : "N/A"}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 mb-1.5">Room / Bed No.</label>
                      <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700">
                        {selectedPatient ? selectedPatient.room : "N/A"}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">Active Patient</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                        <User size={18} className="text-[#061E8A]" />
                      </div>
                      <div className="flex-1">
                        <select
                          value={selectedPatientId}
                          onChange={handlePatientChange}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 outline-none"
                        >
                          <option value="">-- Select Admitted Patient --</option>
                          {inpatients.map(p => (
                            <option key={p.patientId} value={p.patientId}>
                              {p.patientName} ({p.patientId})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    {selectedPatient && (
                      <div className="text-xs text-gray-500 font-medium">
                        Diagnosis: <span className="font-bold text-gray-700">{selectedPatient.diagnosis}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Discharge Details */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="bg-[#061E8A] text-white px-6 py-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider">DISCHARGE DETAILS</h3>
                </div>
                <div className="p-6 grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Discharge Date & Time</label>
                    <input
                      type="text"
                      placeholder="YYYY-MM-DD, HH:mm"
                      value={checklist.dischargeDate}
                      onChange={e => setChecklist(prev => ({ ...prev, dischargeDate: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Discharge Type</label>
                    <select
                      value={checklist.dischargeType}
                      onChange={e => setChecklist(prev => ({ ...prev, dischargeType: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none"
                    >
                      <option>Routine / Recovered</option>
                      <option>Against Medical Advice</option>
                      <option>Transfer to Another Facility</option>
                      <option>Deceased</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Attending Physician</label>
                    <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 flex items-center gap-2">
                      <User size={14} className="text-gray-400" /> {selectedPatient ? selectedPatient.doctorName : "N/A"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Discharge Workflow Tracking */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="bg-[#061E8A] text-white px-6 py-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider">DISCHARGE WORKFLOW TRACKING</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        <th className="py-3 px-6 w-16">Status</th>
                        <th className="py-3 px-6">Checklist Item</th>
                        <th className="py-3 px-6">Timestamp</th>
                        <th className="py-3 px-6">Authorized By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {workflowItems.map((item, i) => (
                        <tr 
                          key={i} 
                          onClick={() => handleToggleChecklist(item.field)}
                          className="hover:bg-gray-50 cursor-pointer transition"
                        >
                          <td className="py-4 px-6">
                            {item.status ? (
                              <CheckCircle2 size={18} className="text-[#061E8A]" />
                            ) : (
                              <Circle size={18} className="text-gray-300" />
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <span className={`text-sm font-semibold ${item.status ? 'text-[#061E8A]' : 'text-gray-500'}`}>
                              {item.item}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-sm text-gray-500">{item.timestamp}</td>
                          <td className="py-4 px-6">
                            {!item.status ? (
                              <span className="bg-gray-100 text-gray-500 text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                                PENDING
                              </span>
                            ) : (
                              <span className="text-sm font-semibold text-gray-700">{item.authorizedBy}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* ─── Right Column ─── */}
            <div className="lg:col-span-4 space-y-6">
              {/* Vertical icons bar + Discharge Remarks */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-base font-black text-[#061E8A] mb-1">Discharge Remarks</h3>
                <p className="text-[10px] text-gray-400 mb-4">Add final clinical observations and discharge instructions.</p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Clinical Summary</label>
                    <textarea
                      placeholder="Enter clinical summary..."
                      value={checklist.clinicalSummary}
                      onChange={e => setChecklist(prev => ({ ...prev, clinicalSummary: e.target.value }))}
                      rows={3}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1.5">Home Care Instructions</label>
                    <textarea
                      placeholder="Enter instructions for patient..."
                      value={checklist.homeCareInstructions}
                      onChange={e => setChecklist(prev => ({ ...prev, homeCareInstructions: e.target.value }))}
                      rows={3}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                    />
                  </div>
                  <button className="text-xs font-bold text-[#061E8A] flex items-center gap-1.5 hover:underline">
                    <Paperclip size={14} /> Attach Patient Summary PDF
                  </button>
                </div>
              </div>

              {/* Discharge Readiness Card */}
              <div className="bg-[#061E8A] text-white rounded-2xl p-6 shadow-sm">
                <h3 className="text-base font-black">Discharge Readiness</h3>
                <div className="flex justify-between items-center mt-3 mb-2">
                  <span className="text-xs text-white/70">Completion Status</span>
                  <span className="text-sm font-bold">{completionPct}%</span>
                </div>
                <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="bg-blue-400 h-full rounded-full transition-all" style={{ width: `${completionPct}%` }} />
                </div>
                <div className="mt-4 space-y-2.5">
                  {readinessItems.map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {item.done 
                        ? <CheckCircle2 size={16} className="text-green-400" />
                        : <Circle size={16} className="text-white/40" />
                      }
                      <span className={`text-xs font-semibold ${item.done ? 'text-white' : 'text-white/60'}`}>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
