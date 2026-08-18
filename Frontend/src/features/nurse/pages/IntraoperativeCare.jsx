import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Scissors, Clock, User, HeartPulse, Save, Plus, CheckCircle, AlertTriangle } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import AdminConfirmModal from "../../admin/components/AdminConfirmModal";
import { useNurseProfile } from "../context/NurseProfileContext";
import toast from "react-hot-toast";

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
      setError(err.response?.data?.error || "Failed to fetch intraoperative record.");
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
        toast.error("You are off-duty. Cannot save record.");
        return;
      }
      if (snapshot.status === "Completed") {
        toast.error("Surgery is completed. Record is read-only.");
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
        toast.error("Count discrepancy note is mandatory when a discrepancy is selected.");
        return;
      }
      
      if ((record.equipmentIdentifier || record.equipmentNote) && !record.equipmentDeviceName) {
         toast("Warning: Equipment ID or Note provided without a Device Name.", { icon: "⚠️" });
      }

      setIsSaving(true);
      await nurseService.post(`/surgeries/${surgeryId}/record`, record);
      toast.success("Nursing record saved successfully.");
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      fetchRecord();
    } catch (err) {
      if (err.response?.status === 403) {
         refreshContext();
      } else {
         toast.error(err.response?.data?.message || err.response?.data?.error || "Failed to save record.");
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
        toast.error("You are off-duty. Cannot add events.");
        return;
      }
      if (!newEvent.note.trim()) {
        toast.error("Event note cannot be empty.");
        return;
      }
      setIsSaving(true);
      await nurseService.post(`/surgeries/${surgeryId}/events`, newEvent);
      toast.success("Event added.");
      setNewEvent({ eventType: "Nursing Note", note: "" });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      fetchRecord();
    } catch (err) {
      if (err.response?.status === 403) {
         refreshContext();
      } else {
         toast.error(err.response?.data?.message || err.response?.data?.error || "Failed to add event.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-64 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </NurseLayout>
    );
  }

  if (error) {
    return (
      <NurseLayout>
        <div className="flex flex-col gap-6 px-2 py-4">
           <div className="bg-red-50 text-red-700 p-6 rounded-xl border border-red-200 shadow-sm text-center">
             <AlertTriangle size={32} className="mx-auto mb-3" />
             <h2 className="text-lg font-bold">{error}</h2>
           </div>
        </div>
      </NurseLayout>
    );
  }

  const isReadOnly = snapshot?.status === "Completed";

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-end border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-2">
              <HeartPulse size={24} />
              Intraoperative Care {snapshot?.patientName ? `- ${snapshot.patientName} (${snapshot.patientId})` : ''}
            </h1>
            <p className="text-sm text-gray-500 font-medium mt-1">
              Surgery Status: <span className={`font-bold ${isReadOnly ? 'text-green-600' : 'text-blue-600'}`}>{snapshot?.status}</span>
              {snapshot?.scheduledStartTime && ` • Scheduled: ${snapshot.scheduledStartTime}`}
              {snapshot?.actualStartTime && ` • Started: ${new Date(snapshot.actualStartTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}`}
              {snapshot?.procedureName && ` • ${snapshot.procedureName}`}
              {snapshot?.otRoom && ` • Room: ${snapshot.otRoom}`}
              {snapshot?.doctorName && ` • Surgeon: ${snapshot.doctorName}`}
            </p>
          </div>
          <div className="text-right">
            <div className="bg-[#061E8A] text-white px-4 py-2 rounded-xl text-lg font-bold tracking-widest shadow-inner">
              {liveDuration}
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Duration</p>
          </div>
        </div>

        {/* Completed Banner */}
        {isReadOnly && (
          <div className="bg-green-50 border border-green-200 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
             <div className="flex items-center gap-3">
                <CheckCircle size={28} className="text-green-600" />
                <div>
                  <h3 className="text-green-800 font-bold text-lg">Surgery Completed</h3>
                  <p className="text-sm text-green-700 mt-0.5">The doctor has officially ended this operation. The record has been safely archived in the OT Schedule history.</p>
                </div>
             </div>
             <button onClick={handleCloseRecord} className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition whitespace-nowrap">
                Return to OT Monitor
             </button>
          </div>
        )}

        {dutyContextStatus !== "ACTIVE" && (
          <div className="bg-yellow-50 border border-yellow-200 p-6 rounded-2xl flex items-center gap-4 shadow-sm mb-2">
             <AlertTriangle size={28} className="text-yellow-600" />
             <div>
               <h3 className="text-yellow-800 font-bold text-lg">Duty Ended</h3>
               <p className="text-sm text-yellow-700 mt-0.5">You are currently off-duty. You can view the record, but changes cannot be saved.</p>
             </div>
          </div>
        )}

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COLUMN */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Safety & Positioning */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Preparation & Safety</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="space-y-2 md:col-span-2">
                   <h3 className="text-sm font-bold text-gray-700">Surgical Safety Checklist</h3>
                   <label className="flex items-center gap-3 cursor-pointer">
                     <input type="checkbox" disabled={isReadOnly} checked={record.safetyCheckConfirmed} onChange={e => setRecord({...record, safetyCheckConfirmed: e.target.checked})} className="w-4 h-4 rounded border-gray-300 text-[#061E8A]" />
                     <span className="text-sm font-medium text-gray-700">Patient identity, procedure, site/side confirmed & time-out completed</span>
                   </label>
                </div>

                <div className="md:col-span-2 border-t border-gray-100 pt-4 mt-2">
                  <label className="flex items-center gap-3 cursor-pointer mb-2">
                    <input type="checkbox" disabled={isReadOnly} checked={record.skinPrepCompleted} onChange={e => setRecord({...record, skinPrepCompleted: e.target.checked})} className="w-5 h-5 rounded border-gray-300 text-[#061E8A]" />
                    <span className="text-sm font-semibold text-gray-700">Skin Preparation Completed</span>
                  </label>
                </div>
                <div className="md:col-span-2 mt-2">
                  <label className="block text-xs font-bold text-gray-500 mb-1">Patient Positioning</label>
                  <select disabled={isReadOnly} value={record.positioning} onChange={e => setRecord({...record, positioning: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2.5 text-sm font-medium">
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
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Surgical Counts</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Initial Count */}
                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">Initial Count</h3>
                  {['Instruments', 'Sponges', 'Needles'].map(item => (
                    <div key={item} className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">{item}</span>
                      <div className="flex gap-2">
                        <label className="text-xs flex items-center gap-1 cursor-pointer">
                          <input type="radio" disabled={isReadOnly} name={`initial${item}`} checked={record[`initial${item}Status`] === "Correct"} onChange={() => setRecord({...record, [`initial${item}Status`]: "Correct"})} /> Correct
                        </label>
                        <label className="text-xs flex items-center gap-1 cursor-pointer text-red-600">
                          <input type="radio" disabled={isReadOnly} name={`initial${item}`} checked={record[`initial${item}Status`] === "Discrepancy"} onChange={() => setRecord({...record, [`initial${item}Status`]: "Discrepancy"})} /> Discrepancy
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Final Count */}
                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">Final Count</h3>
                  {['Instruments', 'Sponges', 'Needles'].map(item => (
                    <div key={item} className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">{item}</span>
                      <div className="flex gap-2">
                        <label className="text-xs flex items-center gap-1 cursor-pointer">
                          <input type="radio" disabled={isReadOnly} name={`final${item}`} checked={record[`final${item}Status`] === "Correct"} onChange={() => setRecord({...record, [`final${item}Status`]: "Correct"})} /> Correct
                        </label>
                        <label className="text-xs flex items-center gap-1 cursor-pointer text-red-600">
                          <input type="radio" disabled={isReadOnly} name={`final${item}`} checked={record[`final${item}Status`] === "Discrepancy"} onChange={() => setRecord({...record, [`final${item}Status`]: "Discrepancy"})} /> Discrepancy
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discrepancy Note */}
              <div className="mt-4">
                 <label className="block text-xs font-bold text-gray-500 mb-1">Discrepancy Note (Mandatory if Discrepancy selected)</label>
                 <textarea disabled={isReadOnly} value={record.countDiscrepancyNote} onChange={e => setRecord({...record, countDiscrepancyNote: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2.5 text-sm" rows="2" placeholder="Explain discrepancy..."></textarea>
              </div>
            </div>

            {/* Specimens & Equipment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Specimens</h2>
                <label className="flex items-center gap-3 cursor-pointer mb-3">
                  <input type="checkbox" disabled={isReadOnly} checked={record.specimenCollected} onChange={e => setRecord({...record, specimenCollected: e.target.checked})} className="w-5 h-5 rounded border-gray-300 text-[#061E8A]" />
                  <span className="text-sm font-semibold text-gray-700">Specimen Collected</span>
                </label>
                {record.specimenCollected && (
                  <div className="space-y-3">
                    <input type="text" disabled={isReadOnly} placeholder="Description" value={record.specimenDescription} onChange={e => setRecord({...record, specimenDescription: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm" />
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                       <input type="checkbox" disabled={isReadOnly} checked={record.specimenLabelConfirmed} onChange={e => setRecord({...record, specimenLabelConfirmed: e.target.checked})} /> Label Confirmed
                    </label>
                    <input type="text" disabled={isReadOnly} placeholder="Status / Destination (e.g. Sent to Lab)" value={record.specimenDestination} onChange={e => setRecord({...record, specimenDestination: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm" />
                  </div>
                )}
              </div>
              
              <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Equipment / Devices</h2>
                <div className="space-y-3">
                    <input type="text" disabled={isReadOnly} placeholder="Item / Device Name" value={record.equipmentDeviceName || ''} onChange={e => setRecord({...record, equipmentDeviceName: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm" />
                    <input type="text" disabled={isReadOnly} placeholder="Identifier / Lot #" value={record.equipmentIdentifier || ''} onChange={e => setRecord({...record, equipmentIdentifier: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm" />
                    <textarea disabled={isReadOnly} placeholder="Note" value={record.equipmentNote || ''} onChange={e => setRecord({...record, equipmentNote: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm" rows="2" />
                </div>
              </div>
            </div>

            {/* Sign Out */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
              <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Nursing Sign-Out</h2>
              <div className="flex items-center justify-between">
                 <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" disabled={isReadOnly} checked={record.signOutCompleted} onChange={e => setRecord({...record, signOutCompleted: e.target.checked})} className="w-5 h-5 rounded border-gray-300 text-[#061E8A]" />
                    <span className="text-sm font-semibold text-gray-700">Final Sign-Out Completed</span>
                 </label>
                 {isReadOnly && !record.signOutCompleted && (
                    <span className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1 rounded-lg">Nursing sign-out not completed before surgery end</span>
                 )}
              </div>
            </div>

            {!isReadOnly && (
              <div className="flex justify-end">
                <button disabled={isSaving || dutyContextStatus !== "ACTIVE"} onClick={handleSaveRecord} className="bg-[#061E8A] disabled:opacity-50 text-white px-6 py-3 rounded-xl font-bold shadow hover:bg-[#041B83] active:scale-95 transition flex items-center gap-2">
                   <Save size={18} /> {isSaving ? "Saving..." : "Save Record"}
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            
            {/* Timeline */}
            <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm h-full flex flex-col">
              <h2 className="text-[#061E8A] font-black text-base border-b border-gray-100 pb-3 mb-4">Nursing Events</h2>
              
              <div className="flex-1 overflow-y-auto mb-4 space-y-4 max-h-96 pr-2">
                 {events.length === 0 ? (
                   <p className="text-sm text-gray-400 italic text-center mt-4">No events recorded yet.</p>
                 ) : (
                   events.map(ev => {
                     let detailsObj = null;
                     if (ev.details) {
                       try { detailsObj = JSON.parse(ev.details); } catch(e){}
                     }
                     return (
                     <div key={ev.id} onClick={() => setSelectedEvent({...ev, detailsObj})} className="border-l-2 border-[#061E8A] pl-3 py-1 cursor-pointer hover:bg-gray-50 transition-colors rounded-r-md">
                        <p className="text-[10px] font-bold text-gray-400 mb-0.5">
                           {new Date(ev.eventTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} • {ev.nurseId}
                        </p>
                        <p className="text-xs font-bold text-[#061E8A]">{ev.eventType}</p>
                        <p className="text-sm text-gray-700 mt-1">{ev.note}</p>
                        {detailsObj && detailsObj.changes && detailsObj.changes.length > 0 ? (
                           <div className="mt-1.5 flex flex-wrap gap-1">
                              {detailsObj.changes.map((c, i) => (
                                 <span key={i} className="bg-blue-50 text-[#061E8A] text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider border border-blue-100">{c.field}</span>
                              ))}
                           </div>
                        ) : detailsObj && detailsObj.updatedFields && detailsObj.updatedFields.length > 0 && (
                           <div className="mt-1.5 flex flex-wrap gap-1">
                              {detailsObj.updatedFields.map((f, i) => (
                                 <span key={i} className="bg-blue-50 text-[#061E8A] text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider border border-blue-100">{f}</span>
                              ))}
                           </div>
                        )}
                     </div>
                     );
                   })
                 )}
              </div>

              {!isReadOnly && (
                <div className="border-t border-gray-100 pt-4 space-y-3">
                   <select value={newEvent.eventType} onChange={e => setNewEvent({...newEvent, eventType: e.target.value})} className="w-full rounded-xl border border-gray-200 p-2 text-sm font-medium">
                     <option>Nursing Note</option>
                     <option>Safety Check</option>
                     <option>Equipment Issue</option>
                     <option>Specimen</option>
                     <option>Count Issue</option>
                     <option>Other</option>
                   </select>
                   <textarea value={newEvent.note} onChange={e => setNewEvent({...newEvent, note: e.target.value})} placeholder="Add event details..." className="w-full rounded-xl border border-gray-200 p-2 text-sm" rows="2"></textarea>
                   <button disabled={isSaving || dutyContextStatus !== "ACTIVE"} onClick={handleAddEvent} className="w-full bg-blue-50 text-[#061E8A] disabled:opacity-50 hover:bg-blue-100 font-bold py-2 rounded-xl border border-blue-200 transition flex items-center justify-center gap-2">
                     <Plus size={16} /> {isSaving ? "Adding..." : "Add Event"}
                   </button>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
           <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center">
                 <h3 className="text-white font-bold flex items-center gap-2">
                    <Clock size={18} /> Event Details
                 </h3>
                 <button onClick={() => setSelectedEvent(null)} className="text-white/70 hover:text-white transition">
                    ✕
                 </button>
              </div>
              <div className="p-6">
                 <div className="mb-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Time & User</p>
                    <p className="text-sm font-medium text-gray-800">
                       {new Date(selectedEvent.eventTime).toLocaleString()} by {selectedEvent.nurseId}
                    </p>
                 </div>
                 <div className="mb-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Event Type</p>
                    <p className="text-sm font-bold text-[#061E8A]">{selectedEvent.eventType}</p>
                 </div>
                 <div className="mb-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Note</p>
                    <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-xl border border-gray-100 mt-1">{selectedEvent.note}</p>
                 </div>
                 
                 {selectedEvent.detailsObj && selectedEvent.detailsObj.changes && selectedEvent.detailsObj.changes.length > 0 ? (
                    <div>
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Fields Updated</p>
                       <ul className="text-sm text-gray-700 space-y-2">
                          {selectedEvent.detailsObj.changes.map((c, i) => (
                             <li key={i} className="bg-blue-50 border border-blue-100 p-2 rounded-lg">
                                <span className="font-bold text-[#061E8A] block mb-1 text-xs">{c.field}</span>
                                <div className="flex items-center gap-2 text-xs">
                                   <span className="text-gray-500 line-through truncate max-w-[120px]">{c.old}</span>
                                   <span className="text-gray-400">→</span>
                                   <span className="font-bold text-green-600 truncate max-w-[120px]">{c.new}</span>
                                </div>
                             </li>
                          ))}
                       </ul>
                    </div>
                 ) : selectedEvent.detailsObj && selectedEvent.detailsObj.updatedFields && selectedEvent.detailsObj.updatedFields.length > 0 ? (
                    <div>
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Fields Updated</p>
                       <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                          {selectedEvent.detailsObj.updatedFields.map((f, i) => (
                             <li key={i}><strong>{f}</strong> was modified</li>
                          ))}
                       </ul>
                    </div>
                 ) : (
                    selectedEvent.eventType === "Record Update" && (
                       <p className="text-xs text-gray-400 italic">No detailed changes available for this older record.</p>
                    )
                 )}
              </div>
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                 <button onClick={() => setSelectedEvent(null)} className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-xl font-bold text-sm hover:bg-gray-50 transition">
                    Close
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Safety Check Warning Modal */}
      <AdminConfirmModal
        open={showSafetyCheckModal}
        title="Safety Check Not Confirmed"
        message="The WHO Surgical Safety Checklist has not been confirmed. It is strongly recommended to confirm it before saving the intraoperative record. Do you want to proceed anyway?"
        confirmText="Proceed Without Confirming"
        cancelText="Go Back"
        iconType="warning"
        confirmColor="bg-amber-600 hover:bg-amber-700 focus:ring-amber-500/20"
        onConfirm={() => {
          setShowSafetyCheckModal(false);
          // Bypass the safety check block and save directly
          setIsSaving(true);
          nurseService.post(`/surgeries/${surgeryId}/record`, record)
            .then(() => {
              toast.success("Nursing record saved successfully.");
              window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
              fetchRecord();
            })
            .catch((err) => {
              if (err.response?.status === 403) {
                refreshContext();
              } else {
                toast.error(err.response?.data?.message || err.response?.data?.error || "Failed to save record.");
              }
            })
            .finally(() => setIsSaving(false));
        }}
        onCancel={() => setShowSafetyCheckModal(false)}
      />

    </NurseLayout>
  );
}
