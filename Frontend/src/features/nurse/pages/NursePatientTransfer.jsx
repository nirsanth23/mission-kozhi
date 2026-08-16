import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import nurseService, { getNurseBeds } from "../../../services/nurseService";
import toast from "react-hot-toast";
import { ArrowRightLeft, Check, RefreshCw } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NursePatientTransfer() {
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState("");
  const [matched, setMatched] = useState(null);
  const [transferWard, setTransferWard] = useState("");
  const [transferBed, setTransferBed] = useState("");
  const [doctorApproved, setDoctorApproved] = useState(false);
  const [reason, setReason] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [allInpatients, setAllInpatients] = useState([]);
  const [allBeds, setAllBeds] = useState([]);
  
  const { profile, hasReliableContext, assignedWardCode, assignmentType } = useNurseProfile();
  const isRestrictedWard = hasReliableContext && (assignmentType === "WARD_NURSE" || assignmentType === "STAFF_NURSE" || assignmentType === "WARD_INCHARGE_NURSE");

  useEffect(() => { 
    if (profile?.nurseId) {
      loadData(); 
    }
    if (isRestrictedWard && assignedWardCode) {
      setTransferWard(assignedWardCode);
    }
  }, [isRestrictedWard, assignedWardCode, profile?.nurseId]);

  const loadData = async () => {
    try {
      const qs = profile?.nurseId ? `?assignedTo=${profile.nurseId}` : '';
      const [patientsRes, bedsRes] = await Promise.all([
        nurseService.get(`/patients${qs}`),
        getNurseBeds()
      ]);
      setAllInpatients(patientsRes.data);
      setAllBeds(bedsRes.data);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const wardOptions = useMemo(() => {
    const wards = [...new Set(allBeds.map(b => b.wardUnit).filter(Boolean))];
    return wards;
  }, [allBeds]);

  const availableBedsForWard = useMemo(() => {
    if (!transferWard) return [];
    return allBeds
      .filter(b => b.wardUnit === transferWard && (b.status === "Available" || b.status === "Vacant"))
      .map(b => String(b.bedNumber));
  }, [allBeds, transferWard]);

  const transferablePatients = useMemo(() => {
    return allInpatients.filter(p => {
      if (!p.bed || p.bed === "-" || p.bed.trim() === "") return false;
      if (isRestrictedWard && assignedWardCode && p.room !== assignedWardCode) return false;
      return true;
    });
  }, [allInpatients, isRestrictedWard, assignedWardCode]);

  const handleIdChange = (val) => {
    setPatientId(val);
    setSuccessMsg("");
    if (!val) {
      setMatched(null);
      return;
    }
    const found = allInpatients.find(p => p.patientId === val);
    if (found) {
      if (isRestrictedWard && assignedWardCode && found.room !== assignedWardCode) {
        toast.error("You can only transfer patients who are admitted to your assigned ward.");
        setPatientId("");
        return;
      }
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
    if (!matched) { toast.error("Please enter a valid Patient ID first."); return; }
    if (!transferWard || !transferBed) { toast.error("Please select a target Ward and Bed."); return; }
    if (!doctorApproved) { toast.error("Transfer requires doctor approval confirmation."); return; }
    if (matched.currentWard === transferWard && matched.currentBed === transferBed) {
      toast.error("Target bed cannot be the same as the current bed."); return;
    }
    try {
      await nurseService.post(`/transfers`, {
        patientId: patientId.toUpperCase(),
        patientName: matched.name,
        fromWard: matched.currentWard,
        fromBed: matched.currentBed,
        toWard: transferWard,
        toBed: transferBed,
        reason: reason,
        doctorApproved: doctorApproved,
        transferredBy: "Nurse",
      });
      setSuccessMsg(`Patient ${matched.name} (${patientId.toUpperCase()}) transferred to ${transferWard}-${transferBed}`);
      toast.success(`${matched.name} successfully transferred to ${transferWard}-${transferBed}`);
      setTransferWard("");
      setTransferBed("");
      setDoctorApproved(false);
      setReason("");
      loadData();
    } catch (error) {
      console.error("Error creating transfer:", error);
      toast.error("Failed to process transfer!");
    }
  };

  const handleReset = () => {
    setPatientId("");
    setMatched(null);
    if (!isRestrictedWard) {
      setTransferWard("");
    }
    setTransferBed("");
    setDoctorApproved(false);
    setReason("");
    setSuccessMsg("");
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Patient Transfer</h1>
            <p className="text-sm text-gray-500 mt-1">Transfer patients between wards and beds with doctor approval.</p>
          </div>
          <button 
            onClick={() => navigate("/nurse/beds")} 
            className="px-4 py-2 rounded-xl border border-gray-250 text-gray-750 text-xs font-bold hover:bg-gray-50 transition"
          >
            ← Back to Bed Management
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-5xl">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-100">
            <ArrowRightLeft size={20} className="text-[#061E8A]" />
            <h3 className="text-lg font-bold text-[#061E8A]">Transfer Request Form</h3>
          </div>

          {/* Patient Selection Dropdown */}
          <div className="mb-8">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Select Patient</label>
            <select
              value={patientId}
              onChange={(e) => handleIdChange(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] transition shadow-sm text-sm font-semibold cursor-pointer"
            >
              <option value="">-- Choose a patient to transfer --</option>
              {transferablePatients.map(p => (
                <option key={p.patientId} value={p.patientId}>
                  {p.patientName} ({p.patientId}) - Current Bed: {p.bed}
                </option>
              ))}
            </select>
          </div>

          {/* Form Body */}
          {matched && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {/* Current Status */}
              <div className="space-y-5">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Current Status</h4>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Patient Name</label>
                  <input value={matched.name} disabled className="w-full rounded-xl border border-gray-200 bg-[#FAFBFF] text-gray-500 px-4 py-3 cursor-not-allowed text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Current Ward</label>
                    <input value={matched.currentWard} disabled className="w-full rounded-xl border border-gray-200 bg-[#FAFBFF] text-gray-500 px-4 py-3 cursor-not-allowed text-sm" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Current Bed</label>
                    <input value={matched.currentBed} disabled className="w-full rounded-xl border border-gray-200 bg-[#FAFBFF] text-gray-500 px-4 py-3 cursor-not-allowed text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Doctor Approval</label>
                  <label
                    onClick={() => setDoctorApproved(!doctorApproved)}
                    className={`flex items-center gap-3 cursor-pointer group p-4 rounded-xl border transition bg-[#FAFBFF] hover:bg-white ${
                      doctorApproved ? 'border-[#061E8A] bg-[#F0F3FF]' : 'border-gray-200 border-dashed'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                      doctorApproved ? 'bg-[#061E8A] border-[#061E8A] text-white' : 'border-gray-300'
                    }`}>
                      {doctorApproved && <Check size={12} strokeWidth={3} />}
                    </div>
                    <span className={`text-xs font-bold ${doctorApproved ? 'text-[#061E8A]' : 'text-gray-600'}`}>Doctor Approval Confirmed</span>
                  </label>
                </div>
              </div>

              {/* Transfer Details */}
              <div className="space-y-5">
                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Transfer Details</h4>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-2 block">Transfer To Ward <span className="text-red-500">*</span></label>
                    <select
                      value={transferWard}
                      onChange={(e) => { setTransferWard(e.target.value); setTransferBed(""); }}
                      disabled={isRestrictedWard}
                      className={`w-full rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold outline-none ${isRestrictedWard ? "bg-gray-100 cursor-not-allowed text-gray-600" : "bg-white focus:border-[#061E8A] cursor-pointer"}`}
                    >
                      <option value="">-- Select Ward --</option>
                      {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                    {isRestrictedWard && (
                      <p className="text-[10px] text-gray-400 mt-1">Locked to your assigned ward for internal transfers.</p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-2 block">Transfer Bed <span className="text-red-500">*</span></label>
                    <select
                      value={transferBed}
                      disabled={!transferWard}
                      onChange={(e) => setTransferBed(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] disabled:bg-gray-50 disabled:text-gray-400 transition text-sm font-semibold"
                    >
                      <option value="">Select Bed</option>
                      {availableBedsForWard.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 block">Reason for Transfer</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Enter clinical reason for transfer..."
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#061E8A] resize-none transition text-sm"
                  />
                </div>

                {successMsg && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs font-bold text-emerald-600">
                    {successMsg}
                  </div>
                )}

                <div className="flex justify-end gap-4 pt-6 border-t border-gray-100 mt-4">
                  <button onClick={handleReset} className="px-8 py-3 rounded-xl border border-gray-200 hover:bg-gray-50 font-bold text-gray-600 transition text-sm">
                    Cancel
                  </button>
                  <button onClick={handleTransfer} className="px-8 py-3 rounded-xl bg-[#061E8A] text-white font-bold shadow-md hover:bg-[#04155f] transition text-sm">
                    Confirm Transfer
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </NurseLayout>
  );
}
