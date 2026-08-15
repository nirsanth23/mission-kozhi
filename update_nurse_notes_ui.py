file_path = "Frontend/src/features/nurse/pages/NurseDailyNotes.jsx"

new_content = """import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import nurseService, { getDailyNotes, createDailyNote } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import { useNurseProfile } from "../context/NurseProfileContext";
import { FileText, Image, Paperclip, Save, Clock, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function NurseDailyNotes() {
  const navigate = useNavigate();
  const { profile, assignedWardCode } = useNurseProfile();
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [category, setCategory] = useState("Shift Handover");
  const [priority, setPriority] = useState("Normal");
  const [shift, setShift] = useState("Morning");
  const [history, setHistory] = useState([]);
  const [viewModal, setViewModal] = useState({ open: false, content: "" });
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchNotes();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const refreshTimer = setInterval(() => fetchNotes(), 15000); // Auto-refresh every 15s

    return () => {
      clearInterval(timer);
      clearInterval(refreshTimer);
    };
  }, []);

  const fetchNotes = async () => {
    try {
      const res = await getDailyNotes();
      const mapped = res.data.map(n => ({
        id: n.id,
        date: n.createdAt ? new Date(n.createdAt).toLocaleString() : "N/A",
        category: n.category || "General",
        priority: n.priority || "Normal",
        ward: n.wardBed || "N/A",
        nurse: n.nurseName || "Nurse",
        shift: n.shift || "General",
        snippet: (n.noteContent || "").replace(/<[^>]+>/g, "").substring(0, 60) + "...",
        fullNote: n.noteContent || "",
      }));
      setHistory(mapped);
    } catch (error) {
      console.error("Error fetching notes:", error);
    }
  };

  const applyStyle = (command) => {
    document.execCommand(command, false, null);
    editorRef.current?.focus();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      document.execCommand("insertImage", false, ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const link = `<a href="#" style="color:#061E8A;font-weight:bold;">&#128194; ${file.name}</a>`;
    document.execCommand("insertHTML", false, link);
  };

  const handleSave = async () => {
    const htmlContent = editorRef.current?.innerHTML || "";
    if (!htmlContent.trim() || htmlContent === "<br>") {
      toast.error("Please write something before saving.");
      return;
    }
    try {
      const payload = {
        patientId: "N/A", // Deprecated for general notes
        wardBed: assignedWardCode || "General Ward",
        nurseId: profile?.nurseId || profile?.id || "N-001",
        nurseName: profile?.name || "Nurse",
        shift: shift,
        category: category,
        priority: priority,
        noteContent: htmlContent
      };
      await createDailyNote(payload);
      toast.success("Ward note recorded successfully!");
      if (editorRef.current) editorRef.current.innerHTML = "";
      setCategory("Shift Handover");
      setPriority("Normal");
      fetchNotes();
    } catch (error) {
      console.error("Error saving note:", error);
      toast.error("Failed to save note.");
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] mb-1">General Ward Log</h1>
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

        {/* Editor Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative">
          
          {/* Form Meta */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Note Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 outline-none focus:border-[#061E8A] focus:bg-white transition text-sm font-bold text-gray-700"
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
                onChange={(e) => setPriority(e.target.value)}
                className={`w-full border border-gray-200 rounded-xl px-4 py-3 outline-none transition text-sm font-bold ${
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
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Duty Shift</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 outline-none focus:border-[#061E8A] focus:bg-white transition text-sm font-bold text-gray-700"
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Night</option>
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
              <div className="flex gap-3 border-r border-gray-200 pr-3">
                <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#061E8A] text-xs font-bold">List</button>
                <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#061E8A] text-xs font-bold">1. List</button>
              </div>
              <div className="flex gap-3">
                <button onClick={() => imageInputRef.current.click()} className="flex items-center gap-1 hover:text-[#061E8A] text-xs font-bold">
                  <Image size={14} /> Image
                </button>
                <button onClick={() => fileInputRef.current.click()} className="flex items-center gap-1 hover:text-[#061E8A] text-xs font-bold">
                  <Paperclip size={14} /> File
                </button>
              </div>
            </div>

            <input type="file" ref={imageInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />

            <div
              ref={editorRef}
              contentEditable
              className="w-full min-h-[200px] p-6 outline-none text-gray-800 bg-white leading-relaxed text-sm"
              style={{ wordBreak: 'break-word' }}
              placeholder="Write your ward observation or handover notes here..."
            />

            <div className="p-4 border-t border-gray-200 bg-[#FAFBFF] flex justify-end">
              <button
                onClick={handleSave}
                className="bg-[#061E8A] text-white px-8 py-3 rounded-xl font-bold shadow-md shadow-[#061E8A]/20 hover:bg-[#04155f] hover:-translate-y-0.5 transition-all flex items-center gap-2 text-sm"
              >
                <Save size={16} /> Save Log Entry
              </button>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-[#F5F8FF] px-6 py-4 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-3">
              <FileText size={18} className="text-[#061E8A]" />
              <h3 className="font-bold text-[#061E8A] text-sm uppercase tracking-wider">Ward Log History</h3>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 bg-white px-3 py-1 rounded-full border border-gray-200">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              Live Sync Active
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <div className="min-w-[900px]">
              <div className="px-6 py-3 grid grid-cols-[160px_160px_100px_100px_120px_1fr] gap-4 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50 bg-gray-50/50">
                <div>Date & Time</div>
                <div>Category</div>
                <div>Priority</div>
                <div>Ward</div>
                <div>Author (Shift)</div>
                <div>Log Summary</div>
              </div>

              <div className="max-h-[400px] overflow-y-auto">
                {history.length > 0 ? history.map((item) => (
                  <div key={item.id} className="px-6 py-4 grid grid-cols-[160px_160px_100px_100px_120px_1fr] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition text-sm">
                    <div className="text-xs text-gray-600 font-medium">{item.date}</div>
                    
                    <div>
                      <span className="text-xs font-bold text-gray-800">{item.category}</span>
                    </div>

                    <div>
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${
                        item.priority === 'High' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                        item.priority === 'Critical' ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' :
                        'bg-gray-50 text-gray-500 border-gray-200'
                      }`}>
                        {item.priority}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-[#061E8A]">{item.ward}</div>
                    
                    <div>
                      <div className="text-xs font-bold text-gray-700">{item.nurse}</div>
                      <div className="text-[10px] text-gray-400 uppercase mt-0.5">{item.shift}</div>
                    </div>
                    
                    <div
                      className="text-xs font-medium text-gray-600 cursor-pointer hover:text-[#061E8A] hover:underline truncate transition pr-4"
                      onClick={() => setViewModal({ open: true, content: item.fullNote })}
                    >
                      {item.snippet}
                    </div>
                  </div>
                )) : (
                  <div className="px-6 py-12 text-center flex flex-col items-center justify-center text-gray-400">
                    <AlertCircle size={32} className="mb-3 text-gray-300" />
                    <p className="text-sm font-medium">No ward logs recorded yet.</p>
                    <p className="text-xs mt-1">Logs recorded by any staff member in this ward will appear here in real-time.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* View Modal */}
        <Modal
          isOpen={viewModal.open}
          title="Ward Log Details"
          onClose={() => setViewModal({ open: false, content: "" })}
        >
          <div className="p-6 text-gray-800 leading-loose text-sm border-b border-gray-200" dangerouslySetInnerHTML={{ __html: viewModal.content }} />
          <div className="p-4 flex justify-end bg-gray-50 rounded-b-xl">
            <button
              className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl font-bold shadow hover:bg-[#04155f] transition text-sm"
              onClick={() => setViewModal({ open: false, content: "" })}
            >
              Close
            </button>
          </div>
        </Modal>
      </div>
    </NurseLayout>
  );
}
"""

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_content)

print("Updated NurseDailyNotes.jsx")
