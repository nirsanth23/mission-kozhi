import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Scissors, Clock, User, HeartPulse, Save, Plus, CheckCircle, AlertTriangle, ArrowLeft } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import NursePageHeader from "../components/common/NursePageHeader";
import { useNurseProfile } from "../context/NurseProfileContext";
import { customSwal } from "../../../utils/customSwal";

export default function IntraoperativeCare() {
  const location = useLocation();
  const { nurseContext, dutyContextStatus, refreshContext } = useNurseProfile();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  const initialSurgeryId = queryParams.get("surgeryId");

  const [surgeryId, setSurgeryId] = useState(initialSurgeryId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [snapshot, setSnapshot] = useState(null);
  const [record, setRecord] = useState({
    safetyCheckConfirmed: false,
    positioning: "",
    skinPrepCompleted: false,
    initialInstrumentsStatus: "",
    initialSpongesStatus: "",
    initialNeedlesStatus: "",
    finalInstrumentsStatus: "",
    finalSpongesStatus: "",
    finalNeedlesStatus: "",
    countDiscrepancyNote: "",
    specimenCollected: false,
    specimenDescription: "",
    specimenLabelConfirmed: false,
    specimenDestination: "",
    specimenNote: "",
    equipmentDeviceName: "",
    equipmentIdentifier: "",
    equipmentNote: "",
    signOutCompleted: false
  });
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  const [newEvent, setNewEvent] = useState({ eventType: "Nursing Note", note: "" });

  const [liveDuration, setLiveDuration] = useState("00:00:00");
  const [showSafetyCheckModal, setShowSafetyCheckModal] = useState(false);

  useEffect(() => {
    if (!surgeryId) {
      // Resolve current surgery
      nurseService.get("/surgeries/current")
        .then(res => {
          if (res.data && res.data.surgery) {
            setSurgeryId(res.data.surgery.id);
          } else {
            setError("No surgery is currently in progress in your assigned Operation Theatre.");
            setLoading(false);
          }
        })
        .catch(err => {
          setError("Failed to resolve current surgery.");
          setLoading(false);
        });
    }
  }, [surgeryId]);

  useEffect(() => {
    if (!surgeryId) return;

    fetchRecord();
    const interval = setInterval(fetchRecord, 10000); // poll every 10s
    return () => clearInterval(interval);
  }, [surgeryId]);

  const fetchRecord = async () => {
    try {
      const res = await nurseService.get(`/surgeries/${surgeryId}/record`);
      setSnapshot({
        status: res.data.status,
        actualStartTime: res.data.actualStartTime,
        actualEndTime: res.data.actualEndTime,
        totalDuration: res.data.totalDuration,
        scheduledStartTime: res.data.scheduledStartTime,
        patientName: res.data.patientName,
        patientId: res.data.patientId,
        procedureName: res.data.procedureName,
        doctorName: res.data.doctorName,
        otRoom: res.data.otRoom
      });
      if (res.data.record) {
        setRecord(res.data.record);
      }
      if (res.data.events) {
        setEvents(res.data.events);
      }
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Failed to fetch intraoperative record.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!snapshot || !snapshot.actualStartTime) return;
    
    if (snapshot.status === "Completed") {
       setLiveDuration(snapshot.totalDuration || "00:00:00");
       return;
    }

    const interval = setInterval(() => {
      const start = new Date(snapshot.actualStartTime).getTime();
      const now = new Date().getTime();
      const diff = Math.floor((now - start) / 1000);
      
      const hours = String(Math.floor(diff / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
      const seconds = String(diff % 60).padStart(2, '0');
      setLiveDuration(`${hours}:${minutes}:${seconds}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [snapshot]);

  const handleSaveRecord = async () => {
    try {
      if (dutyContextStatus !== "ACTIVE") {
        customSwal.fire({ title: 'Error', text: "You are off-duty. Cannot save record.", icon: 'error' });
        return;
      }
      if (snapshot.status === "Completed") {
        customSwal.fire({ title: 'Error', text: "Surgery is completed. Record is read-only.", icon: 'error' });
        return;
      }

      if (!record.safetyCheckConfirmed) {
        setShowSafetyCheckModal(true);
        return;
      }
      
      const hasDiscrepancy = [
        record.initialInstrumentsStatus, record.initialSpongesStatus, record.initialNeedlesStatus,
        record.finalInstrumentsStatus, record.finalSpongesStatus, record.finalNeedlesStatus
      ].includes("Discrepancy");

      if (hasDiscrepancy && !record.countDiscrepancyNote?.trim()) {
        customSwal.fire({ title: 'Error', text: "Count discrepancy note is mandatory when a discrepancy is selected.", icon: 'error' });
        return;
      }
      
      if ((record.equipmentIdentifier || record.equipmentNote) && !record.equipmentDeviceName) {
         toast("Warning: Equipment ID or Note provided without a Device Name.", { icon: "⚠️" });
      }

      setIsSaving(true);
      await nurseService.post(`/surgeries/${surgeryId}/record`, record);
      customSwal.fire({ title: 'Success', text: "Nursing record saved successfully.", icon: 'success' });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      fetchRecord();
    } catch (err) {
      if (err.response?.status === 403) {
         refreshContext();
      } else {
         customSwal.fire({ title: 'Error', text: err.response?.data?.message || err.response?.data?.message || err.response?.data?.error || "Failed to save record.", icon: 'error' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseRecord = () => {
    if (initialSurgeryId) {
      navigate('/nurse/intraoperative-care', { replace: true });
    }
    setSurgeryId(null);
    setSnapshot(null);
    setRecord({
      safetyCheckConfirmed: false,
      positioning: "",
      skinPrepCompleted: false,
      initialInstrumentsStatus: "",
      initialSpongesStatus: "",
      initialNeedlesStatus: "",
      finalInstrumentsStatus: "",
      finalSpongesStatus: "",
      finalNeedlesStatus: "",
      countDiscrepancyNote: "",
      specimenCollected: false,
      specimenDescription: "",
      specimenLabelConfirmed: false,
      specimenDestination: "",
      specimenNote: "",
      equipmentDeviceName: "",
      equipmentIdentifier: "",
      equipmentNote: "",
      signOutCompleted: false
    });
    setEvents([]);
    setLiveDuration("00:00:00");
    setLoading(true); // Triggers the useEffect to fetch /surgeries/current again
  };

  const handleAddEvent = async () => {
    try {
      if (dutyContextStatus !== "ACTIVE") {
        customSwal.fire({ title: 'Error', text: "You are off-duty. Cannot add events.", icon: 'error' });
        return;
      }
      if (!newEvent.note.trim()) {
        customSwal.fire({ title: 'Error', text: "Event note cannot be empty.", icon: 'error' });
        return;
      }
      setIsSaving(true);
      await nurseService.post(`/surgeries/${surgeryId}/events`, newEvent);
      customSwal.fire({ title: 'Success', text: "Event added.", icon: 'success' });
      setNewEvent({ eventType: "Nursing Note", note: "" });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      fetchRecord();
    } catch (err) {
      if (err.response?.status === 403) {
         refreshContext();
      } else {
         customSwal.fire({ title: 'Error', text: err.response?.data?.message || err.response?.data?.message || err.response?.data?.error || "Failed to add event.", icon: 'error' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="flex justify-center items-center py-12 max-w-7xl mx-auto">
          <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-[#061E8A] border-t-transparent"></div>
        </div>
      </NurseLayout>
    );
  }

  if (error) {
    return (
      <NurseLayout>
        <div className="flex flex-col gap-6 max-w-7xl mx-auto">
          <NursePageHeader 
            title="Intraoperative Care"
            subtitle="Record and monitor surgical nursing care."
          />
          <div className="bg-rose-50 border border-rose-200 p-8 rounded-2xl flex flex-col items-center justify-center shadow-sm text-center">
             <AlertTriangle size={48} className="text-rose-500 mb-4" />
             <h2 className="text-lg font-bold text-rose-800 mb-2">{error}</h2>
             <button onClick={() => navigate('/nurse/ot-schedule')} className="mt-4 px-6 py-2.5 bg-white border border-rose-200 text-rose-700 font-bold rounded-xl shadow-sm hover:bg-rose-50 transition-colors flex items-center gap-2">
               <ArrowLeft size={18} /> Return to OT Schedule
             </button>
          </div>
        </div>
      </NurseLayout>
    );
  }

  const isReadOnly = snapshot?.status === "Completed";

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-slate-200 pb-4 gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-3">
              <div className="p-2 bg-[#EAF6FF] rounded-xl border border-blue-100 shadow-sm"><HeartPulse size={24} className="text-[#061E8A]" /></div>
              Intraoperative Care {snapshot?.patientName ? `- ${snapshot.patientName} (${snapshot.patientId})` : ''}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-600 items-center">
              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${isReadOnly ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                {snapshot?.status}
              </span>
              {snapshot?.scheduledStartTime && <span className="flex items-center gap-1.5"><Clock size={12} className="text-slate-400"/> Scheduled: {snapshot.scheduledStartTime}</span>}
              {snapshot?.actualStartTime && <span className="flex items-center gap-1.5 border-l border-slate-300 pl-2"><Clock size={12} className="text-slate-400"/> Started: {new Date(snapshot.actualStartTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>}
              {snapshot?.otRoom && <span className="flex items-center gap-1.5 border-l border-slate-300 pl-2">Room: {snapshot.otRoom}</span>}
            </div>
          </div>
          <div className="text-right bg-slate-50 border border-slate-200 px-5 py-3 rounded-2xl shadow-sm min-w-[160px]">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Duration</p>
            <div className="text-[#061E8A] text-2xl font-black tracking-wider flex items-center justify-end gap-2">
              <Clock size={20} className={!isReadOnly ? "animate-pulse" : ""} />
              {liveDuration}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-semibold text-slate-700 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          {snapshot?.procedureName && <div className="flex gap-2"><span className="text-slate-400 w-24">Procedure:</span> <span className="text-slate-900">{snapshot.procedureName}</span></div>}
          {snapshot?.doctorName && <div className="flex gap-2"><span className="text-slate-400 w-24">Surgeon:</span> <span className="text-slate-900">{snapshot.doctorName}</span></div>}
        </div>

        {/* Completed Banner */}
        {isReadOnly && (
          <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
             <div className="flex items-center gap-4">
                <div className="p-2 bg-emerald-100 rounded-xl border border-emerald-200"><CheckCircle size={24} className="text-emerald-700" /></div>
                <div>
                  <h3 className="text-emerald-800 font-bold">Surgery Completed</h3>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5">The doctor has officially ended this operation. The record has been safely archived in the OT Schedule history.</p>
                </div>
             </div>
             <button onClick={handleCloseRecord} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors whitespace-nowrap">
                Return to OT Monitor
             </button>
          </div>
        )}

        {dutyContextStatus !== "ACTIVE" && (
          <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex items-center gap-4 shadow-sm mb-2">
             <div className="p-2 bg-amber-100 rounded-xl border border-amber-200"><AlertTriangle size={24} className="text-amber-700" /></div>
             <div>
               <h3 className="text-amber-800 font-bold">Duty Ended</h3>
               <p className="text-xs font-semibold text-amber-700 mt-0.5">You are currently off-duty. You can view the record, but changes cannot be saved.</p>
             </div>
          </div>
        )}

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Safety & Positioning */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Preparation & Safety</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                <div className="space-y-3 md:col-span-2">
                   <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Surgical Safety Checklist</h3>
                   <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                     <input type="checkbox" disabled={isReadOnly} checked={record.safetyCheckConfirmed} onChange={e => setRecord({...record, safetyCheckConfirmed: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                     <span className="text-sm font-bold text-slate-700">Patient identity, procedure, site/side confirmed & time-out completed</span>
                   </label>
                </div>

                <div className="md:col-span-2 border-t border-slate-100 pt-5 mt-2">
                  <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                    <input type="checkbox" disabled={isReadOnly} checked={record.skinPrepCompleted} onChange={e => setRecord({...record, skinPrepCompleted: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                    <span className="text-sm font-bold text-slate-700">Skin Preparation Completed</span>
                  </label>
                </div>
                
                <div className="md:col-span-2 mt-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Patient Positioning</label>
                  <select disabled={isReadOnly} value={record.positioning} onChange={e => setRecord({...record, positioning: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all">
                    <option value="">Select position...</option>
                    <option value="Supine">Supine</option>
                    <option value="Prone">Prone</option>
                    <option value="Lateral">Lateral</option>
                    <option value="Lithotomy">Lithotomy</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Surgical Counts */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Surgical Counts</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Initial Count */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-4 pb-2 border-b border-slate-200">Initial Count</h3>
                  {['Instruments', 'Sponges', 'Needles'].map(item => (
                    <div key={item} className="flex justify-between items-center mb-4 last:mb-0">
                      <span className="text-sm font-bold text-slate-700">{item}</span>
                      <div className="flex gap-3">
                        <label className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer text-slate-600">
                          <input type="radio" disabled={isReadOnly} name={`initial${item}`} checked={record[`initial${item}Status`] === "Correct"} onChange={() => setRecord({...record, [`initial${item}Status`]: "Correct"})} className="text-[#061E8A] focus:ring-[#061E8A]" /> Correct
                        </label>
                        <label className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer text-rose-600">
                          <input type="radio" disabled={isReadOnly} name={`initial${item}`} checked={record[`initial${item}Status`] === "Discrepancy"} onChange={() => setRecord({...record, [`initial${item}Status`]: "Discrepancy"})} className="text-rose-600 focus:ring-rose-500" /> Discrepancy
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Final Count */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-4 pb-2 border-b border-slate-200">Final Count</h3>
                  {['Instruments', 'Sponges', 'Needles'].map(item => (
                    <div key={item} className="flex justify-between items-center mb-4 last:mb-0">
                      <span className="text-sm font-bold text-slate-700">{item}</span>
                      <div className="flex gap-3">
                        <label className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer text-slate-600">
                          <input type="radio" disabled={isReadOnly} name={`final${item}`} checked={record[`final${item}Status`] === "Correct"} onChange={() => setRecord({...record, [`final${item}Status`]: "Correct"})} className="text-[#061E8A] focus:ring-[#061E8A]" /> Correct
                        </label>
                        <label className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer text-rose-600">
                          <input type="radio" disabled={isReadOnly} name={`final${item}`} checked={record[`final${item}Status`] === "Discrepancy"} onChange={() => setRecord({...record, [`final${item}Status`]: "Discrepancy"})} className="text-rose-600 focus:ring-rose-500" /> Discrepancy
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discrepancy Note */}
              <div className="mt-5">
                 <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Discrepancy Note (Mandatory if Discrepancy selected)</label>
                 <textarea disabled={isReadOnly} value={record.countDiscrepancyNote} onChange={e => setRecord({...record, countDiscrepancyNote: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none shadow-sm" rows="3" placeholder="Explain discrepancy..."></textarea>
              </div>
            </div>

            {/* Specimens & Equipment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Specimens</h2>
                <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors mb-4">
                  <input type="checkbox" disabled={isReadOnly} checked={record.specimenCollected} onChange={e => setRecord({...record, specimenCollected: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                  <span className="text-sm font-bold text-slate-700">Specimen Collected</span>
                </label>
                {record.specimenCollected && (
                  <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Description</label>
                      <input type="text" disabled={isReadOnly} placeholder="Specimen Description" value={record.specimenDescription} onChange={e => setRecord({...record, specimenDescription: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                    <label className="flex items-center gap-3 cursor-pointer text-sm font-bold text-slate-700">
                       <input type="checkbox" disabled={isReadOnly} checked={record.specimenLabelConfirmed} onChange={e => setRecord({...record, specimenLabelConfirmed: e.target.checked})} className="w-4 h-4 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" /> Label Confirmed
                    </label>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Destination</label>
                      <input type="text" disabled={isReadOnly} placeholder="e.g. Sent to Lab" value={record.specimenDestination} onChange={e => setRecord({...record, specimenDestination: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                  </div>
                )}
              </div>
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Equipment / Devices</h2>
                <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Device Name</label>
                      <input type="text" disabled={isReadOnly} placeholder="Item / Device Name" value={record.equipmentDeviceName || ''} onChange={e => setRecord({...record, equipmentDeviceName: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Identifier / Lot #</label>
                      <input type="text" disabled={isReadOnly} placeholder="Identifier / Lot #" value={record.equipmentIdentifier || ''} onChange={e => setRecord({...record, equipmentIdentifier: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Note</label>
                      <textarea disabled={isReadOnly} placeholder="Note" value={record.equipmentNote || ''} onChange={e => setRecord({...record, equipmentNote: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none" rows="2" />
                    </div>
                </div>
              </div>
            </div>

            {/* Sign Out */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider mb-2">Nursing Sign-Out</h2>
                {isReadOnly && !record.signOutCompleted && (
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-md uppercase tracking-wider">Nursing sign-out not completed</span>
                )}
              </div>
              <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors bg-slate-50 w-full sm:w-auto">
                <input type="checkbox" disabled={isReadOnly} checked={record.signOutCompleted} onChange={e => setRecord({...record, signOutCompleted: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                <span className="text-sm font-bold text-slate-700">Final Sign-Out Completed</span>
              </label>
            </div>

            {!isReadOnly && (
              <div className="flex justify-end pt-2">
                <button disabled={isSaving || dutyContextStatus !== "ACTIVE"} onClick={handleSaveRecord} className="bg-[#061E8A] disabled:opacity-50 text-white px-8 py-3.5 rounded-xl font-bold shadow-sm hover:bg-[#04155f] transition-colors flex items-center gap-2">
                   <Save size={18} /> {isSaving ? "Saving..." : "Save Record"}
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            
            {/* Timeline */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-full flex flex-col">
              <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Nursing Events</h2>
              
              <div className="flex-1 overflow-y-auto mb-6 space-y-4 max-h-[500px] pr-2">
                 {events.length === 0 ? (
                   <div className="py-12 flex flex-col items-center justify-center text-center opacity-50">
                     <Clock size={32} className="text-slate-400 mb-3" />
                     <p className="text-sm font-bold text-slate-500">No events recorded yet.</p>
                   </div>
                 ) : (
                   events.map(ev => {
                     let detailsObj = null;
                     if (ev.details) {
                       try { detailsObj = JSON.parse(ev.details); } catch(e){}
                     }
                     return (
                     <div key={ev.id} onClick={() => setSelectedEvent({...ev, detailsObj})} className="border-l-4 border-[#061E8A] pl-4 py-2 cursor-pointer hover:bg-slate-50 transition-colors rounded-r-xl bg-slate-50/50">
                        <p className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                           {new Date(ev.eventTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} • {ev.nurseId}
                        </p>
                        <p className="text-xs font-bold text-[#061E8A] mb-1">{ev.eventType}</p>
                        <p className="text-sm text-slate-700 font-semibold">{ev.note}</p>
                        {detailsObj && detailsObj.changes && detailsObj.changes.length > 0 ? (
                           <div className="mt-2 flex flex-wrap gap-1.5">
                              {detailsObj.changes.map((c, i) => (
                                 <span key={i} className="bg-white text-[#061E8A] text-[9px] px-2 py-1 rounded-md font-bold uppercase tracking-wider border border-blue-100 shadow-sm">{c.field}</span>
                              ))}
                           </div>
                        ) : detailsObj && detailsObj.updatedFields && detailsObj.updatedFields.length > 0 && (
                           <div className="mt-2 flex flex-wrap gap-1.5">
                              {detailsObj.updatedFields.map((f, i) => (
                                 <span key={i} className="bg-white text-[#061E8A] text-[9px] px-2 py-1 rounded-md font-bold uppercase tracking-wider border border-blue-100 shadow-sm">{f}</span>
                              ))}
                           </div>
                        )}
                     </div>
                     );
                   })
                 )}
              </div>

              {!isReadOnly && (
                <div className="border-t border-slate-100 pt-5 space-y-4">
                   <div className="space-y-2">
                     <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Event Type</label>
                     <select value={newEvent.eventType} onChange={e => setNewEvent({...newEvent, eventType: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all">
                       <option>Nursing Note</option>
                       <option>Safety Check</option>
                       <option>Equipment Issue</option>
                       <option>Specimen</option>
                       <option>Count Issue</option>
                       <option>Other</option>
                     </select>
                   </div>
                   <div className="space-y-2">
                     <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Details</label>
                     <textarea value={newEvent.note} onChange={e => setNewEvent({...newEvent, note: e.target.value})} placeholder="Add event details..." className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none shadow-sm" rows="3"></textarea>
                   </div>
                   <button disabled={isSaving || dutyContextStatus !== "ACTIVE"} onClick={handleAddEvent} className="w-full bg-[#EAF6FF] text-[#061E8A] disabled:opacity-50 hover:bg-blue-100 font-bold py-3 rounded-xl border border-blue-200 shadow-sm transition-colors flex items-center justify-center gap-2 text-sm">
                     <Plus size={18} /> {isSaving ? "Adding..." : "Add Event"}
                   </button>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[2000] transition-opacity" onClick={() => setSelectedEvent(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-[2001] p-4 pointer-events-none">
             <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200 pointer-events-auto">
                <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center">
                   <h3 className="text-white font-bold flex items-center gap-2 text-sm uppercase tracking-wider">
                      <Clock size={18} /> Event Details
                   </h3>
                   <button onClick={() => setSelectedEvent(null)} className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                      ✕
                   </button>
                </div>
                <div className="p-6">
                   <div className="mb-5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Time & User</p>
                      <p className="text-sm font-bold text-slate-900">
                         {new Date(selectedEvent.eventTime).toLocaleString()} <span className="text-slate-400 font-medium px-2">by</span> {selectedEvent.nurseId}
                      </p>
                   </div>
                   <div className="mb-5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Event Type</p>
                      <p className="text-sm font-bold text-[#061E8A]">{selectedEvent.eventType}</p>
                   </div>
                   <div className="mb-5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Note</p>
                      <p className="text-sm text-slate-800 font-semibold bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed">{selectedEvent.note}</p>
                   </div>
                   
                   {selectedEvent.detailsObj && selectedEvent.detailsObj.changes && selectedEvent.detailsObj.changes.length > 0 ? (
                      <div>
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Fields Updated</p>
                         <ul className="text-sm text-slate-700 space-y-3">
                            {selectedEvent.detailsObj.changes.map((c, i) => (
                               <li key={i} className="bg-blue-50 border border-blue-100 p-3 rounded-xl">
                                  <span className="font-bold text-[#061E8A] block mb-2 text-xs uppercase tracking-wider">{c.field}</span>
                                  <div className="flex items-center gap-3 text-xs font-semibold bg-white p-2 rounded-lg border border-blue-100 shadow-sm">
                                     <span className="text-slate-500 line-through truncate flex-1 text-center">{c.old || "None"}</span>
                                     <span className="text-blue-300">→</span>
                                     <span className="text-emerald-600 truncate flex-1 text-center">{c.new || "None"}</span>
                                  </div>
                               </li>
                            ))}
                         </ul>
                      </div>
                   ) : selectedEvent.detailsObj && selectedEvent.detailsObj.updatedFields && selectedEvent.detailsObj.updatedFields.length > 0 ? (
                      <div>
                         <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Fields Updated</p>
                         <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200 font-medium">
                            {selectedEvent.detailsObj.updatedFields.map((f, i) => (
                               <li key={i}><strong>{f}</strong> was modified</li>
                            ))}
                         </ul>
                      </div>
                   ) : (
                      selectedEvent.eventType === "Record Update" && (
                         <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">No detailed changes available for this older record.</p>
                      )
                   )}
                </div>
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                   <button onClick={() => setSelectedEvent(null)} className="bg-white border border-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors shadow-sm">
                      Close
                   </button>
                </div>
             </div>
          </div>
        </>
      )}

      {/* Safety Check Warning Modal */}
      <NurseConfirmModal
        open={showSafetyCheckModal}
        title="Safety Check Not Confirmed"
        message="The WHO Surgical Safety Checklist has not been confirmed. It is strongly recommended to confirm it before saving the intraoperative record. Do you want to proceed anyway?"
        confirmText="Proceed Without Confirming"
        cancelText="Go Back"
        iconType="warning"
        confirmColor="bg-amber-600 hover:bg-amber-700 focus:ring-amber-500/20 text-white"
        onConfirm={() => {
          setShowSafetyCheckModal(false);
          // Bypass the safety check block and save directly
          setIsSaving(true);
          nurseService.post(`/surgeries/${surgeryId}/record`, record)
            .then(() => {
              customSwal.fire({ title: 'Success', text: "Nursing record saved successfully.", icon: 'success' });
              window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
              fetchRecord();
            })
            .catch((err) => {
              if (err.response?.status === 403) {
                refreshContext();
              } else {
                customSwal.fire({ title: 'Error', text: err.response?.data?.message || err.response?.data?.message || err.response?.data?.error || "Failed to save record.", icon: 'error' });
              }
            })
            .finally(() => setIsSaving(false));
        }}
        onCancel={() => setShowSafetyCheckModal(false)}
      />

    </NurseLayout>
  );
}
