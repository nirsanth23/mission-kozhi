import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import nurseService, { getDailyNotes, createDailyNote } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { FileText, Save, Clock, AlertCircle, Eye, Loader2, Edit3 } from "lucide-react";
import DOMPurify from "dompurify";
import { useNurseProfile } from "../context/NurseProfileContext";
import { customSwal } from "../../../utils/customSwal";

export default function NurseDailyNotes() {
  const navigate = useNavigate();
  const { profile, assignedWardCode, nurseContext } = useNurseProfile();
  const editorRef = useRef(null);

  const [category, setCategory] = useState("Shift Handover");
  const [priority, setPriority] = useState("Normal");
  const [history, setHistory] = useState([]);
  const [viewModal, setViewModal] = useState({ open: false, record: null });
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [filterCategory, setFilterCategory] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");
  const [filterDate, setFilterDate] = useState("");

  const handleConfirmClear = () => {
    setShowConfirm(false);
    setIsDirty(false);
    if (editorRef.current) editorRef.current.innerHTML = "";
    setCategory("Shift Handover");
    setPriority("Normal");
  };

  const handleCancelClear = () => {
    setShowConfirm(false);
  };

  useEffect(() => {
    fetchNotes();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const refreshTimer = setInterval(() => fetchNotes(), 15000);

    return () => {
      clearInterval(timer);
      clearInterval(refreshTimer);
    };
  }, []);

  const fetchNotes = async () => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") return;

    try {
      const res = await getDailyNotes();
      const mapped = res.data.map(n => {
        const d = n.createdAt ? new Date(n.createdAt) : null;
        return {
          id: n.id,
          rawDate: d,
          date: d ? d.toLocaleString() : "N/A",
          category: n.category || "General",
          priority: n.priority || "Normal",
          ward: n.wardBed || "N/A",
          nurse: n.nurseName || "Nurse",
          snippet: (n.noteContent || "").replace(/<[^>]+>/g, "").substring(0, 60) + "...",
          fullNote: n.noteContent || "",
        };
      });
      setHistory(mapped);
    } catch (error) {
      console.error("Error fetching notes:", error);
    }
  };

  const applyStyle = (command) => {
    document.execCommand(command, false, null);
    editorRef.current?.focus();
    setIsDirty(true);
  };

  const handleSave = async () => {
    setFormError("");
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") {
      setFormError("You must be on active duty to save ward logs.");
      return;
    }

    const htmlContent = editorRef.current?.innerHTML || "";
    // Quick frontend check for meaningful content
    const textContent = htmlContent.replace(/<[^>]*>/g, "").trim().replace(/&nbsp;/g, "");
    if (!textContent) {
      setFormError("Please write a meaningful ward log before saving.");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        shift: "General",
        category: category,
        priority: priority,
        noteContent: htmlContent
      };
      // Note: nurseId, nurseName, and assignedWard are derived strictly on the backend via Principal.
      await createDailyNote(payload);
      customSwal.fire({ title: 'Success', text: "Ward log recorded successfully!", icon: 'success' });
      if (editorRef.current) editorRef.current.innerHTML = "";
      setIsDirty(false);
      setCategory("Shift Handover");
      setPriority("Normal");
      fetchNotes();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error saving log:", error);
      customSwal.fire({ title: 'Error', text: "Failed to save ward log.", icon: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const filteredHistory = history.filter(item => {
    if (filterCategory !== "All" && item.category !== filterCategory) return false;
    if (filterPriority !== "All" && item.priority !== filterPriority) return false;
    if (filterDate && item.rawDate) {
      // Compare YYYY-MM-DD
      const itemDateStr = item.rawDate.toISOString().split('T')[0];
      if (itemDateStr !== filterDate) return false;
    }
    return true;
  });

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        
        <NursePageHeader 
          title="Ward Log & Handover"
          subtitle="Record shift handovers, incidents, and general ward observations."
          action={
            <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200 flex items-center gap-3">
              <Clock size={18} className="text-[#061E8A]" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Time</p>
                <p className="text-sm font-bold text-slate-800">{currentTime.toLocaleTimeString()} <span className="text-slate-500 text-xs font-medium ml-1">{currentTime.toLocaleDateString()}</span></p>
              </div>
            </div>
          }
        />

        {formError && (
          <div className="rounded-xl px-5 py-3 text-xs font-bold border bg-rose-50 border-rose-200 text-rose-700 flex items-center gap-2">
            <AlertCircle size={16} />
            {formError}
          </div>
        )}

        {/* Editor Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative">
          {/* Form Meta */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-2">Note Category</label>
              <select
                value={category}
                onChange={(e) => { setCategory(e.target.value); setIsDirty(true); }}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 bg-slate-50 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 focus:bg-white transition-all text-sm font-semibold text-slate-700 h-12"
              >
                <option value="Shift Handover">Shift Handover</option>
                <option value="Ward Incident">Ward Incident</option>
                <option value="General Observation">General Observation</option>
                <option value="Equipment/Supply Issue">Equipment/Supply Issue</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-2">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => { setPriority(e.target.value); setIsDirty(true); }}
                className={`h-12 w-full border rounded-xl px-4 py-3 outline-none transition-all text-sm font-semibold focus:ring-2 ${
                  priority === 'High' ? 'bg-amber-50 text-amber-800 border-amber-200 focus:border-amber-500 focus:ring-amber-500/20' :
                  priority === 'Critical' ? 'bg-rose-50 text-rose-800 border-rose-200 focus:border-rose-500 focus:ring-rose-500/20' :
                  'bg-slate-50 text-slate-700 border-slate-200 focus:border-[#061E8A] focus:ring-[#061E8A]/20 focus:bg-white'
                }`}
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-2">Assigned Ward</label>
              <div className="w-full border border-slate-100 rounded-xl px-4 py-3 bg-slate-100 text-slate-500 text-sm font-bold flex items-center h-12 cursor-not-allowed">
                {assignedWardCode || "General Duty"}
              </div>
            </div>
          </div>

          {/* Rich Text Editor */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-[#061E8A]/20 transition-all shadow-sm">
            {/* Toolbar */}
            <div className="bg-slate-50 border-b border-slate-200 p-3 flex flex-wrap gap-4 items-center text-slate-600 px-5 select-none">
              <div className="flex gap-3 border-r border-slate-200 pr-4">
                <button onClick={() => applyStyle('bold')} className="font-bold hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-sm">B</button>
                <button onClick={() => applyStyle('italic')} className="italic font-serif hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-sm">I</button>
                <button onClick={() => applyStyle('underline')} className="underline hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-sm">U</button>
              </div>
              <div className="flex gap-3 border-r border-slate-200 pr-4">
                <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-xs font-bold uppercase tracking-wider">Left</button>
                <button onClick={() => applyStyle('justifyCenter')} className="hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-xs font-bold uppercase tracking-wider">Center</button>
                <button onClick={() => applyStyle('justifyRight')} className="hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-xs font-bold uppercase tracking-wider">Right</button>
              </div>
              <div className="flex gap-3">
                <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-xs font-bold uppercase tracking-wider">• List</button>
                <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#061E8A] hover:bg-slate-200 px-2 py-1 rounded transition-colors text-xs font-bold uppercase tracking-wider">1. List</button>
              </div>
            </div>

            <div
              ref={editorRef}
              contentEditable
              onInput={() => setIsDirty(true)}
              className="w-full min-h-[250px] p-6 outline-none text-slate-800 bg-white leading-relaxed text-sm [&_ul]:list-disc [&_ul]:list-inside [&_ol]:list-decimal [&_ol]:list-inside [&_li]:mt-1"
              style={{ wordBreak: 'break-word' }}
              placeholder="Write your ward observation or handover notes here..."
            />

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end items-center gap-4">
              {isDirty && <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">Unsaved changes</span>}
              <button
                onClick={() => {
                  if (isDirty) setShowConfirm(true);
                  else handleConfirmClear();
                }}
                disabled={isSaving}
                className="bg-white text-slate-600 px-6 py-2.5 rounded-xl font-bold border border-slate-200 hover:bg-slate-100 disabled:opacity-70 disabled:cursor-not-allowed transition-colors text-sm"
              >
                Clear
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-[#061E8A] text-white px-8 py-2.5 rounded-xl font-bold shadow-sm hover:bg-[#04155f] disabled:opacity-70 disabled:cursor-not-allowed transition-colors flex items-center gap-2 text-sm"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {isSaving ? "Saving..." : "Save Log Entry"}
              </button>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-4">
          <div className="bg-slate-50 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between border-b border-slate-200 gap-4">
            <div className="flex items-center gap-3">
              <FileText size={20} className="text-[#061E8A]" />
              <h3 className="font-bold text-slate-800 text-lg">Ward Log History</h3>
            </div>
            
            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all"
              />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all"
              >
                <option value="All">All Categories</option>
                <option value="Shift Handover">Shift Handover</option>
                <option value="Ward Incident">Ward Incident</option>
                <option value="General Observation">General Observation</option>
                <option value="Equipment/Supply Issue">Equipment/Supply Issue</option>
                <option value="Other">Other</option>
              </select>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all"
              >
                <option value="All">All Priorities</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
              {(filterCategory !== "All" || filterPriority !== "All" || filterDate !== "") && (
                <button
                  onClick={() => {
                    setFilterCategory("All");
                    setFilterPriority("All");
                    setFilterDate("");
                  }}
                  className="text-[10px] font-bold text-[#061E8A] hover:bg-[#EAF6FF] px-3 py-2 rounded-xl uppercase tracking-wider transition-colors"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[950px]">
              <div className="px-6 py-4 grid grid-cols-[160px_160px_100px_120px_1fr_100px] gap-4 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 bg-white">
                <div>Date & Time</div>
                <div>Category</div>
                <div>Priority</div>
                <div>Author</div>
                <div>Log Summary</div>
                <div className="text-center">Action</div>
              </div>

              <div className="max-h-[500px] overflow-y-auto bg-white divide-y divide-slate-100">
                {filteredHistory.length > 0 ? filteredHistory.map((item) => (
                  <div key={item.id} className="px-6 py-4 grid grid-cols-[160px_160px_100px_120px_1fr_100px] gap-4 items-center hover:bg-slate-50 transition-colors text-sm">
                    <div className="text-xs text-slate-600 font-semibold">{item.date}</div>

                    <div>
                      <span className="text-xs font-bold text-slate-900">{item.category}</span>
                    </div>

                    <div>
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                        item.priority === 'High' ? 'bg-amber-100 text-amber-800' :
                        item.priority === 'Critical' ? 'bg-rose-100 text-rose-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {item.priority}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-slate-700 truncate">{item.nurse}</div>
                    </div>

                    <div className="text-xs font-medium text-slate-500 truncate pr-4">
                      {item.snippet}
                    </div>
                    
                    <div className="flex justify-center">
                       <button
                          onClick={() => setViewModal({ open: true, record: item })}
                          className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-[#061E8A] bg-white hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-sm"
                        >
                          <Eye size={14} /> Details
                        </button>
                    </div>
                  </div>
                )) : (
                  <div className="py-12">
                     <NurseEmptyState icon={Edit3} title="No Ward Logs" description="Logs recorded will appear here in real-time." />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* View Details Modal */}
        <Modal
          isOpen={viewModal.open}
          title="Ward Log Details"
          onClose={() => setViewModal({ open: false, record: null })}
        >
          {viewModal.record && (
             <div className="flex flex-col bg-white rounded-b-2xl">
               <div className="grid grid-cols-2 gap-6 p-6 bg-slate-50 border-b border-slate-200 text-sm">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Author</span>
                    <span className="font-bold text-[#061E8A]">{viewModal.record.nurse}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Date & Time</span>
                    <span className="font-bold text-slate-800">{viewModal.record.date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Category</span>
                    <span className="font-bold text-slate-800">{viewModal.record.category}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Priority</span>
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block ${
                      viewModal.record.priority === 'High' ? 'bg-amber-100 text-amber-800' :
                      viewModal.record.priority === 'Critical' ? 'bg-rose-100 text-rose-800' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {viewModal.record.priority}
                    </span>
                  </div>
               </div>
               <div 
                 className="p-8 text-slate-800 leading-loose text-sm min-h-[200px]" 
                 dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(viewModal.record.fullNote) }} 
               />
               <div className="p-5 flex justify-end bg-slate-50 border-t border-slate-200 rounded-b-2xl">
                 <button
                   className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl font-bold shadow-sm hover:bg-[#04155f] transition-colors text-sm"
                   onClick={() => setViewModal({ open: false, record: null })}
                 >
                   Close
                 </button>
               </div>
             </div>
          )}
        </Modal>

        {/* Dirty Form Confirmation Modal */}
        <NurseConfirmModal
          open={showConfirm}
          title="Clear unsaved ward log?"
          message="Your entered ward log has not been saved. Are you sure you want to clear it?"
          confirmText="Clear"
          cancelText="Continue Editing"
          iconType="warning"
          confirmColor="bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/20 text-white"
          onConfirm={handleConfirmClear}
          onCancel={handleCancelClear}
        />
      </div>
    </NurseLayout>
  );
}
