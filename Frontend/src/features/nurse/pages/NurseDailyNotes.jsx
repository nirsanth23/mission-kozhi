import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import nurseService, { getDailyNotes, createDailyNote } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import { FileText, Save, Clock, AlertCircle, Eye, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import DOMPurify from "dompurify";
import { useNurseProfile } from "../context/NurseProfileContext";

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
      toast.success("Ward log recorded successfully!");
      if (editorRef.current) editorRef.current.innerHTML = "";
      setIsDirty(false);
      setCategory("Shift Handover");
      setPriority("Normal");
      fetchNotes();
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
    } catch (error) {
      console.error("Error saving log:", error);
      toast.error("Failed to save ward log.");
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
      <div className="flex flex-col gap-6 font-sans max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight mb-1">Ward Log & Handover</h1>
            <p className="text-gray-500 text-sm font-medium">Record shift handovers, incidents, and general ward observations.</p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
            <Clock size={18} className="text-[#061E8A]" />
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Current Time</p>
              <p className="text-sm font-bold text-gray-800">{currentTime.toLocaleTimeString()} <span className="text-gray-500 text-xs font-medium ml-1">{currentTime.toLocaleDateString()}</span></p>
            </div>
          </div>
        </div>

        {formError && (
          <div className="rounded-xl px-5 py-3 text-xs font-bold border bg-red-50 border-red-200 text-red-700">
            {formError}
          </div>
        )}

        {/* Editor Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative">
          {/* Form Meta */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Note Category</label>
              <select
                value={category}
                onChange={(e) => { setCategory(e.target.value); setIsDirty(true); }}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 outline-none focus:border-[#061E8A] focus:bg-white transition text-sm font-bold text-gray-700 h-11"
              >
                <option value="Shift Handover">Shift Handover</option>
                <option value="Ward Incident">Ward Incident</option>
                <option value="General Observation">General Observation</option>
                <option value="Equipment/Supply Issue">Equipment/Supply Issue</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => { setPriority(e.target.value); setIsDirty(true); }}
                className={`h-11 w-full border border-gray-200 rounded-xl px-4 py-3 outline-none transition text-sm font-bold ${
                  priority === 'High' ? 'bg-orange-50 text-orange-700 focus:border-orange-500' :
                  priority === 'Critical' ? 'bg-red-50 text-red-700 focus:border-red-500' :
                  'bg-gray-50 text-gray-700 focus:border-[#061E8A] focus:bg-white'
                }`}
              >
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Assigned Ward</label>
              <div className="w-full border border-gray-100 rounded-xl px-4 py-3 bg-gray-100 text-gray-500 text-sm font-bold flex items-center cursor-not-allowed">
                {assignedWardCode || "General Duty"}
              </div>
            </div>
          </div>

          {/* Rich Text Editor */}
          <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#061E8A]/20 transition-all">
            {/* Toolbar */}
            <div className="bg-[#F5F8FF] border-b border-gray-200 p-2.5 flex flex-wrap gap-4 items-center text-gray-600 px-5 select-none">
              <div className="flex gap-3 border-r border-gray-200 pr-3">
                <button onClick={() => applyStyle('bold')} className="font-bold hover:text-[#061E8A] transition text-sm">B</button>
                <button onClick={() => applyStyle('italic')} className="italic font-serif hover:text-[#061E8A] transition text-sm">I</button>
                <button onClick={() => applyStyle('underline')} className="underline hover:text-[#061E8A] transition text-sm">U</button>
              </div>
              <div className="flex gap-3 border-r border-gray-200 pr-3">
                <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#061E8A] text-xs font-bold">Left</button>
                <button onClick={() => applyStyle('justifyCenter')} className="hover:text-[#061E8A] text-xs font-bold">Center</button>
                <button onClick={() => applyStyle('justifyRight')} className="hover:text-[#061E8A] text-xs font-bold">Right</button>
              </div>
              <div className="flex gap-3">
                <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#061E8A] text-xs font-bold">List</button>
                <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#061E8A] text-xs font-bold">1. List</button>
              </div>
            </div>

            <div
              ref={editorRef}
              contentEditable
              onInput={() => setIsDirty(true)}
              className="w-full min-h-[200px] p-6 outline-none text-gray-800 bg-white leading-relaxed text-sm"
              style={{ wordBreak: 'break-word' }}
              placeholder="Write your ward observation or handover notes here..."
            />

            <div className="p-4 border-t border-gray-200 bg-[#FAFBFF] flex justify-end items-center gap-4">
              {isDirty && <span className="text-xs text-orange-500 font-bold">Unsaved changes</span>}
              <button
                onClick={() => {
                  if (isDirty) setShowConfirm(true);
                  else handleConfirmClear();
                }}
                disabled={isSaving}
                className="bg-white text-gray-600 px-6 py-3 rounded-xl font-bold border border-gray-200 hover:bg-gray-50 disabled:opacity-70 disabled:cursor-not-allowed transition-all text-sm"
              >
                Clear
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-[#061E8A] text-white px-8 py-3 rounded-xl font-bold shadow-md shadow-[#061E8A]/20 hover:bg-[#04155f] disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5 transition-all flex items-center gap-2 text-sm"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {isSaving ? "Saving..." : "Save Log Entry"}
              </button>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-2">
          <div className="bg-[#F5F8FF] px-6 py-4 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-3">
              <FileText size={18} className="text-[#061E8A]" />
              <h3 className="font-bold text-[#061E8A] text-sm uppercase tracking-wider">Ward Log History</h3>
            </div>
            
            {/* Filters */}
            <div className="flex gap-3">
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600 outline-none focus:border-[#061E8A]"
              />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600 outline-none focus:border-[#061E8A]"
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
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600 outline-none focus:border-[#061E8A]"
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
                  className="text-xs font-bold text-[#061E8A] hover:underline px-2"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[950px]">
              <div className="px-6 py-3 grid grid-cols-[160px_160px_100px_120px_1fr_100px] gap-4 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 bg-gray-50/50">
                <div>Date & Time</div>
                <div>Category</div>
                <div>Priority</div>
                <div>Author</div>
                <div>Log Summary</div>
                <div className="text-center">Action</div>
              </div>

              <div className="max-h-[500px] overflow-y-auto">
                {filteredHistory.length > 0 ? filteredHistory.map((item) => (
                  <div key={item.id} className="px-6 py-4 grid grid-cols-[160px_160px_100px_120px_1fr_100px] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition text-sm">
                    <div className="text-xs text-gray-600 font-medium">{item.date}</div>

                    <div>
                      <span className="text-xs font-bold text-gray-800">{item.category}</span>
                    </div>

                    <div>
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        item.priority === 'High' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                        item.priority === 'Critical' ? 'bg-red-50 text-red-600 border-red-200' :
                        'bg-blue-50 text-blue-600 border-blue-200'
                      }`}>
                        {item.priority}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-gray-700 truncate">{item.nurse}</div>
                    </div>

                    <div className="text-xs font-medium text-gray-500 truncate pr-4">
                      {item.snippet}
                    </div>
                    
                    <div className="flex justify-center">
                       <button
                          onClick={() => setViewModal({ open: true, record: item })}
                          className="px-3 py-1.5 rounded-md text-xs font-bold border border-gray-200 text-[#061E8A] hover:bg-gray-50 transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Eye size={14} /> Details
                        </button>
                    </div>
                  </div>
                )) : (
                  <div className="px-6 py-12 text-center flex flex-col items-center justify-center text-gray-400">
                    <AlertCircle size={32} className="mb-3 text-gray-300" />
                    <p className="text-sm font-medium">No ward logs found.</p>
                    <p className="text-xs mt-1">Logs recorded will appear here in real-time.</p>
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
             <div className="flex flex-col">
               <div className="grid grid-cols-2 gap-4 p-5 bg-[#F5F8FF] border-b border-gray-200 text-sm">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Author</span>
                    <span className="font-bold text-[#061E8A]">{viewModal.record.nurse}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Date & Time</span>
                    <span className="font-bold text-gray-700">{viewModal.record.date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Category</span>
                    <span className="font-bold text-gray-700">{viewModal.record.category}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Priority</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border inline-block ${
                      viewModal.record.priority === 'High' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                      viewModal.record.priority === 'Critical' ? 'bg-red-50 text-red-600 border-red-200' :
                      'bg-blue-50 text-blue-600 border-blue-200'
                    }`}>
                      {viewModal.record.priority}
                    </span>
                  </div>
               </div>
               <div 
                 className="p-6 text-gray-800 leading-loose text-sm min-h-[150px] bg-white" 
                 dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(viewModal.record.fullNote) }} 
               />
               <div className="p-4 flex justify-end bg-gray-50 border-t border-gray-200 rounded-b-xl">
                 <button
                   className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl font-bold shadow hover:bg-[#04155f] transition text-sm"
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
          onConfirm={handleConfirmClear}
          onCancel={handleCancelClear}
        />
      </div>
    </NurseLayout>
  );
}
