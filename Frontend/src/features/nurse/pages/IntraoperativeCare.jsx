import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Scissors, Clock, User, HeartPulse, Save, Plus, CheckCircle, AlertTriangle, ArrowLeft, Check, FileText } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import NursePageHeader from "../components/common/NursePageHeader";
import { useNurseProfile } from "../context/NurseProfileContext";
import { customSwal } from "../../../utils/customSwal";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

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
  const [isFinalized, setIsFinalized] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [snapshot, setSnapshot] = useState(null);
  const [record, setRecord] = useState({
    safetyCheckConfirmed: false,
    positioning: "",
    skinPrepCompleted: false,
    surgicalCountsVerified: false,
    specimenCollected: false,
    equipmentVerified: false,
    signOutCompleted: false
  });
  
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [newEvent, setNewEvent] = useState({ eventType: "Nursing Note", note: "" });

  const [liveDuration, setLiveDuration] = useState("00:00:00");
  const [showSafetyCheckModal, setShowSafetyCheckModal] = useState(false);

  useEffect(() => {
    if (!surgeryId) {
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
    const interval = setInterval(fetchRecord, 10000); 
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
        if (res.data.record.signOutCompleted) {
          setIsFinalized(true);
        }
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
      if (dutyContextStatus !== "ACTIVE" && !isFinalized) {
        customSwal.fire({ title: 'Error', text: "You are off-duty. Cannot save record.", icon: 'error' });
        return;
      }
      if (isFinalized) {
        customSwal.fire({ title: 'Error', text: "Nursing sign-out is already completed. Record is read-only.", icon: 'error' });
        return;
      }

      if (!record.safetyCheckConfirmed) {
        setShowSafetyCheckModal(true);
        return;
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
         customSwal.fire({ title: 'Error', text: err.response?.data?.message || err.response?.data?.error || "Failed to save record.", icon: 'error' });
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
      surgicalCountsVerified: false,
      specimenCollected: false,
      equipmentVerified: false,
      signOutCompleted: false
    });
    setEvents([]);
    setLiveDuration("00:00:00");
    setIsFinalized(false);
    setLoading(true); 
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
      fetchRecord();
    } catch (err) {
      customSwal.fire({ title: 'Error', text: err.response?.data?.message || "Failed to add event.", icon: 'error' });
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleDownloadPDF = async () => {
    const element = document.getElementById("report-container");
    if (!element) return;
    
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Nursing_Report_${snapshot?.patientId}_${new Date().getTime()}.pdf`);
    } catch (error) {
      console.error("PDF generation error", error);
      customSwal.fire({ title: 'Error', text: "Failed to generate PDF report", icon: 'error' });
    } finally {
      setIsDownloading(false);
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="py-20 flex flex-col items-center justify-center">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#061E8A] mb-4"></div>
           <p className="text-slate-500 font-bold">Loading intraoperative record...</p>
        </div>
      </NurseLayout>
    );
  }

  if (error) {
    return (
      <NurseLayout>
        <NursePageHeader title="Intraoperative Care" subtitle="No Active Surgery" />
        <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-sm text-center max-w-2xl mx-auto mt-12">
          <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <HeartPulse size={40} className="text-rose-500" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">{error}</h3>
          <p className="text-slate-500 font-medium mb-8">
            Your assigned Operation Theatre currently has no active surgeries in progress. Please check the OT Schedule or wait for a surgery to begin.
          </p>
          <button onClick={() => navigate('/nurse/ot-schedule')} className="bg-[#061E8A] text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-900 transition-colors">
            View OT Schedule
          </button>
        </div>
      </NurseLayout>
    );
  }

  const isReadOnly = isFinalized;

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6 relative pb-20">
        
        {/* ================= HEADER ================= */}
        <div className="flex justify-between items-start bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
           <div className="flex items-center gap-4">
              <div className="p-3 bg-[#EAF6FF] rounded-xl"><HeartPulse size={28} className="text-[#061E8A]" /></div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                   Intraoperative Care - {snapshot?.patientName} ({snapshot?.patientId})
                </h1>
                <div className="flex items-center gap-4 mt-2">
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${snapshot?.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                    {snapshot?.status}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><Clock size={14} /> Scheduled: {snapshot?.scheduledStartTime}</span>
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1"><Clock size={14} /> Started: {snapshot?.actualStartTime ? new Date(snapshot.actualStartTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'N/A'}</span>
                  <span className="text-xs font-semibold text-slate-500">Room: {snapshot?.otRoom}</span>
                </div>
              </div>
           </div>
           
           <div className="flex flex-col items-end">
             <div className="bg-slate-50 border border-slate-200 px-6 py-3 rounded-2xl flex items-center gap-4 shadow-inner">
                <div className="text-right">
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duration</p>
                   <p className="text-2xl font-black text-[#061E8A] font-mono tracking-tight">{liveDuration}</p>
                </div>
                <Clock size={20} className={snapshot?.status !== "Completed" ? "animate-pulse text-[#061E8A]" : "text-slate-400"} />
             </div>
             {isFinalized && (
               <button 
                 onClick={handleDownloadPDF}
                 disabled={isDownloading}
                 className="mt-3 flex items-center gap-2 text-sm font-bold text-[#061E8A] bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-colors"
               >
                 <FileText size={16} /> {isDownloading ? "Generating PDF..." : "Download Report PDF"}
               </button>
             )}
           </div>
        </div>

        {/* ================= BANNERS ================= */}
        {snapshot?.status === "Completed" && (
          <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm mb-2">
             <div className="flex items-center gap-4">
                <div className="p-2 bg-emerald-100 rounded-xl border border-emerald-200"><CheckCircle size={24} className="text-emerald-700" /></div>
                <div>
                  <h3 className="text-emerald-800 font-bold">Surgery Completed by Doctor</h3>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                    {isFinalized ? "The doctor has officially ended this operation, and nursing sign-out is complete. The record is safely archived." : "The doctor has officially ended this operation. Please complete the form and perform the final nursing sign-out."}
                  </p>
                </div>
             </div>
             {isFinalized && (
               <button onClick={handleCloseRecord} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors whitespace-nowrap">
                  Return to OT Monitor
               </button>
             )}
          </div>
        )}

        {dutyContextStatus !== "ACTIVE" && !isFinalized && (
          <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex items-center gap-4 shadow-sm mb-2">
             <div className="p-2 bg-amber-100 rounded-xl border border-amber-200"><AlertTriangle size={24} className="text-amber-700" /></div>
             <div>
               <h3 className="text-amber-800 font-bold">Duty Ended</h3>
               <p className="text-xs font-semibold text-amber-700 mt-0.5">You are currently off-duty. You can view the record, but changes cannot be saved.</p>
             </div>
          </div>
        )}

        {/* ================= REPORT FORMAT VIEW (FINALIZED) ================= */}
        {isFinalized ? (
          <div id="report-container" className="bg-white p-8 md:p-12 rounded-2xl border border-slate-200 shadow-sm max-w-4xl mx-auto w-full mb-8">
             <div className="text-center border-b-2 border-slate-900 pb-6 mb-8">
                <h1 className="text-3xl font-black text-slate-900 uppercase tracking-widest">Nursing Operative Report</h1>
                <p className="text-slate-500 font-bold mt-2">Hospital Management System</p>
             </div>

             <div className="grid grid-cols-2 gap-y-6 gap-x-12 mb-10 text-sm">
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Patient Name</span><p className="font-bold text-slate-900 text-base">{snapshot?.patientName}</p></div>
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Patient ID</span><p className="font-bold text-slate-900 text-base">{snapshot?.patientId}</p></div>
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Procedure</span><p className="font-bold text-slate-900 text-base">{snapshot?.procedureName}</p></div>
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Surgeon</span><p className="font-bold text-slate-900 text-base">{snapshot?.doctorName}</p></div>
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Date & Time</span><p className="font-bold text-slate-900 text-base">{snapshot?.actualStartTime ? new Date(snapshot.actualStartTime).toLocaleString() : 'N/A'}</p></div>
                <div><span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider block mb-1">Total Duration</span><p className="font-bold text-slate-900 text-base">{snapshot?.totalDuration || liveDuration}</p></div>
             </div>

             <h2 className="text-lg font-black text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-6">Verification Checklist</h2>
             
             <div className="space-y-4 mb-10">
                <div className="flex items-center gap-3">
                   {record.safetyCheckConfirmed ? <CheckCircle className="text-emerald-500" size={20}/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
                   <span className="text-sm font-bold text-slate-700">Patient identity, procedure, site/side confirmed & time-out completed</span>
                </div>
                <div className="flex items-center gap-3">
                   {record.skinPrepCompleted ? <CheckCircle className="text-emerald-500" size={20}/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
                   <span className="text-sm font-bold text-slate-700">Skin Preparation Completed</span>
                </div>
                <div className="flex items-center gap-3">
                   <CheckCircle className="text-emerald-500" size={20}/>
                   <span className="text-sm font-bold text-slate-700">Patient Positioning: <span className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{record.positioning || "N/A"}</span></span>
                </div>
                <div className="flex items-center gap-3">
                   {record.surgicalCountsVerified ? <CheckCircle className="text-emerald-500" size={20}/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
                   <span className="text-sm font-bold text-slate-700">Surgical Counts Verified (Instruments, Sponges, Needles)</span>
                </div>
                <div className="flex items-center gap-3">
                   {record.specimenCollected ? <CheckCircle className="text-emerald-500" size={20}/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
                   <span className="text-sm font-bold text-slate-700">Specimens Collected & Labeled</span>
                </div>
                <div className="flex items-center gap-3">
                   {record.equipmentVerified ? <CheckCircle className="text-emerald-500" size={20}/> : <div className="w-5 h-5 rounded-full border-2 border-slate-300"></div>}
                   <span className="text-sm font-bold text-slate-700">Equipment & Devices Verified</span>
                </div>
             </div>

             <h2 className="text-lg font-black text-slate-900 uppercase tracking-widest border-b border-slate-200 pb-2 mb-6">Nursing Events & Notes</h2>
             {events.length > 0 ? (
               <div className="space-y-4">
                 {events.map((evt, idx) => (
                   <div key={idx} className="flex gap-4">
                      <p className="text-sm font-bold text-slate-500 whitespace-nowrap w-20">{new Date(evt.eventTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{evt.eventType}</p>
                        <p className="text-sm text-slate-700">{evt.note}</p>
                      </div>
                   </div>
                 ))}
               </div>
             ) : (
               <p className="text-sm text-slate-500 italic">No events recorded during this operation.</p>
             )}

             <div className="mt-16 pt-8 border-t-2 border-slate-900 flex justify-between items-end">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Final Sign-Out Status</p>
                  <p className="text-sm font-black text-emerald-600 flex items-center gap-1.5"><CheckCircle size={18}/> COMPLETED</p>
                  <p className="text-xs font-bold text-slate-400 mt-1">{record.signOutTime ? new Date(record.signOutTime).toLocaleString() : 'N/A'}</p>
                </div>
                <div className="text-right">
                   <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Signed Electronically By</p>
                   <p className="text-sm font-black text-slate-900">Nurse ID: {record.updatedBy || 'N/A'}</p>
                </div>
             </div>
          </div>
        ) : (
          /* ================= INPUT FORM VIEW (IN PROGRESS) ================= */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN - VERIFICATION CHECKLIST */}
            <div className="lg:col-span-2 space-y-6">
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-5">Verification Checklist</h2>
                <div className="space-y-5">
                  
                  <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                    <input type="checkbox" disabled={isReadOnly} checked={record.safetyCheckConfirmed} onChange={e => setRecord({...record, safetyCheckConfirmed: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                    <span className="text-sm font-bold text-slate-700">Patient identity, procedure, site/side confirmed & time-out completed</span>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                    <input type="checkbox" disabled={isReadOnly} checked={record.skinPrepCompleted} onChange={e => setRecord({...record, skinPrepCompleted: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                    <span className="text-sm font-bold text-slate-700">Skin Preparation Completed</span>
                  </label>
                  
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">Patient Positioning</label>
                    <select disabled={isReadOnly} value={record.positioning || ""} onChange={e => setRecord({...record, positioning: e.target.value})} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all">
                      <option value="">Select position...</option>
                      <option value="Supine">Supine</option>
                      <option value="Prone">Prone</option>
                      <option value="Lateral">Lateral</option>
                      <option value="Lithotomy">Lithotomy</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                    <input type="checkbox" disabled={isReadOnly} checked={record.surgicalCountsVerified} onChange={e => setRecord({...record, surgicalCountsVerified: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                    <span className="text-sm font-bold text-slate-700">Surgical Counts Verified (Instruments, Sponges, Needles)</span>
                  </label>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                      <input type="checkbox" disabled={isReadOnly} checked={record.specimenCollected} onChange={e => setRecord({...record, specimenCollected: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                      <span className="text-sm font-bold text-slate-700">Specimens Collected & Labeled</span>
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                      <input type="checkbox" disabled={isReadOnly} checked={record.equipmentVerified} onChange={e => setRecord({...record, equipmentVerified: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" />
                      <span className="text-sm font-bold text-slate-700">Equipment & Devices Verified</span>
                    </label>
                  </div>

                </div>
              </div>

              {/* Final Sign-Out Block */}
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex items-center justify-between shadow-sm">
                 <div>
                   <h2 className="text-[#061E8A] font-black text-sm uppercase tracking-widest mb-1">Nursing Sign-Out</h2>
                   {!record.signOutCompleted ? 
                     <span className="text-[10px] font-black bg-rose-100 text-rose-700 px-2 py-0.5 rounded tracking-widest uppercase">Nursing Sign-Out Not Completed</span>
                     :
                     <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded tracking-widest uppercase">Sign-Out Completed</span>
                   }
                 </div>
                 
                 <label className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${record.signOutCompleted ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-slate-200 hover:border-[#061E8A]'}`}>
                    <input type="checkbox" disabled={isReadOnly} checked={record.signOutCompleted} onChange={e => setRecord({...record, signOutCompleted: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
                    <span className="text-sm font-bold text-slate-800">Final Sign-Out Completed</span>
                 </label>
              </div>

            </div>

            {/* RIGHT COLUMN - EVENTS */}
            <div className="space-y-6">
              
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[500px]">
                <h2 className="text-[#061E8A] font-bold text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-4 shrink-0 flex items-center gap-2">
                  <FileText size={16}/> Nursing Events
                </h2>
                
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {events.length === 0 ? (
                     <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                        <Clock size={40} className="mb-2 text-slate-400" />
                        <p className="text-sm font-bold text-slate-500">No events recorded yet.</p>
                     </div>
                  ) : (
                    events.map((evt, idx) => (
                      <div key={idx} className="relative pl-4 border-l-2 border-slate-200 pb-4 last:pb-0">
                         <div className="absolute w-2.5 h-2.5 bg-[#061E8A] rounded-full -left-[6px] top-1.5 ring-4 ring-white"></div>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                           {new Date(evt.eventTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} &bull; {evt.nurseId}
                         </p>
                         <h4 className="text-sm font-bold text-[#061E8A] mb-1">{evt.eventType}</h4>
                         <p className="text-xs font-semibold text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">{evt.note}</p>
                      </div>
                    ))
                  )}
                </div>

                {!isReadOnly && (
                  <div className="pt-4 mt-4 border-t border-slate-100 shrink-0">
                    <select value={newEvent.eventType} onChange={e => setNewEvent({...newEvent, eventType: e.target.value})} className="w-full text-xs font-bold text-slate-700 border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-[#061E8A] mb-3">
                       <option value="Nursing Note">Nursing Note</option>
                       <option value="Vitals Update">Vitals Update</option>
                       <option value="Medication Administered">Medication Administered</option>
                       <option value="Fluid Administered">Fluid Administered</option>
                       <option value="Status Change">Status Change</option>
                       <option value="Alert / Critical">Alert / Critical</option>
                    </select>
                    <textarea value={newEvent.note} onChange={e => setNewEvent({...newEvent, note: e.target.value})} placeholder="Type event note..." className="w-full text-xs font-medium text-slate-700 border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-[#061E8A] resize-none mb-3" rows="2"></textarea>
                    <button onClick={handleAddEvent} disabled={isSaving || !newEvent.note.trim()} className="w-full bg-slate-100 hover:bg-[#061E8A] text-[#061E8A] hover:text-white font-bold text-xs py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
                       <Plus size={14} /> Add Event
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

      </div>

      {/* FIXED BOTTOM BAR */}
      {(!isReadOnly && (dutyContextStatus === "ACTIVE" || isFinalized)) && (
        <div className="fixed bottom-0 left-64 right-0 bg-white border-t border-slate-200 p-4 px-8 flex justify-end gap-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-40">
           <button onClick={handleCloseRecord} className="px-6 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors border border-slate-200">
             Close
           </button>
           <button onClick={handleSaveRecord} disabled={isSaving} className="px-8 py-2.5 rounded-xl font-bold text-white bg-[#061E8A] hover:bg-blue-900 transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50">
             <Save size={18} />
             {isSaving ? "Saving..." : "Save Record"}
           </button>
        </div>
      )}

      {/* Modals */}
      <NurseConfirmModal 
        isOpen={showSafetyCheckModal}
        title="Safety Checklist Required"
        message="Patient identity, procedure, site/side confirmation and time-out are mandatory before saving."
        confirmText="Acknowledge"
        onConfirm={() => setShowSafetyCheckModal(false)}
        onCancel={() => setShowSafetyCheckModal(false)}
        isWarning={true}
      />
    </NurseLayout>
  );
}
