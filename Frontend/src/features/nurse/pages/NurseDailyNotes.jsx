import { useState, useRef, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NurseDailyNotes() {
  const { profile } = useNurseProfile();
  const [shift, setShift] = useState("Afternoon");
  const [patientId, setPatientId] = useState("");
  const [wardBed, setWardBed] = useState("");
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [viewModal, setViewModal] = useState({ open: false, content: "" });
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchNotes();
  }, []);

  // WHY: We fetch notes globally to show a history of all nursing activities recorded in the unit.
  const fetchNotes = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.get(`${API_BASE_URL}/api/nurse/daily-notes`, { headers });
      const mapped = response.data.map(note => ({
        id: note.id,
        date: note.createdAt ? new Date(note.createdAt).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) + " - " + new Date(note.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }) : "N/A",
        pid: note.patientId || "N/A",
        ward: note.wardBed || "N/A",
        nurse: note.nurseName || "N/A",
        shift: note.shift || "N/A",
        snippet: note.noteContent ? note.noteContent.substring(0, 30) + "..." : "Empty",
        fullNote: note.noteContent || "",
      }));
      setHistory(mapped);
    } catch (error) {
      console.error("Error fetching daily notes:", error);
    }
  };

  // --- Toolbar Logic ---
  const applyStyle = (command, value = null) => {
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      editorRef.current.focus();
      document.execCommand('insertImage', false, reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    editorRef.current.focus();
    document.execCommand('insertHTML', false, `<a href="${url}" target="_blank" style="color:#3B82F6;text-decoration:underline;">${file.name}</a>&nbsp;`);
    e.target.value = "";
  };

  // WHY: Captures the HTML from the rich text editor and sends it to the Backend
  const handleSave = async () => {
    const htmlContent = editorRef.current.innerHTML;
    if (htmlContent === "" || htmlContent === "<br>") {
      return alert("Please enter some notes first!");
    }

    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const payload = {
        patientId: patientId || "N/A",
        wardBed: wardBed || "N/A",
        nurseId: profile.id || "N/A",
        nurseName: profile.name || "Nurse",
        shift: shift,
        noteContent: htmlContent,
      };

      await axios.post(`${API_BASE_URL}/api/nurse/daily-notes`, payload, { headers });
      editorRef.current.innerHTML = "";
      setPatientId("");
      setWardBed("");
      fetchNotes(); // Refresh the list
    } catch (error) {
      console.error("Error saving note:", error);
      alert("Failed to save note!");
    }
  };

  return (
    <NurseLayout title="Daily Nursing Notes">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8">
        <div className="flex items-center gap-4 mb-4 flex-wrap">
          <div>
            <label className="font-semibold text-sm text-gray-700">Patient ID</label>
            <input
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              placeholder="e.g. HMS-18"
              className="ml-2 border border-gray-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent transition shadow-sm w-32"
            />
          </div>
          <div>
            <label className="font-semibold text-sm text-gray-700">Ward/Bed</label>
            <input
              value={wardBed}
              onChange={(e) => setWardBed(e.target.value)}
              placeholder="e.g. G-24/101"
              className="ml-2 border border-gray-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent transition shadow-sm w-32"
            />
          </div>
          <div>
            <label className="font-semibold text-sm text-gray-700">Shift <span className="text-red-500">*</span></label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              className="ml-2 border border-gray-300 rounded-lg px-4 py-2 bg-white outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent transition shadow-sm"
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Night</option>
            </select>
          </div>
        </div>

        {/* Rich Text Editor Container */}
        <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-[#53B4E4]/20 transition-all duration-200">

          {/* Toolbar */}
          <div className="bg-gray-50 border-b border-gray-200 p-2 flex flex-wrap gap-6 items-center text-gray-600 px-6 select-none">
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('bold')} className="font-bold hover:text-[#53B4E4] transition">B</button>
              <button onClick={() => applyStyle('italic')} className="italic font-serif hover:text-[#53B4E4] transition text-lg">I</button>
              <button onClick={() => applyStyle('underline')} className="underline hover:text-[#53B4E4] transition">U</button>
            </div>
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Left">⬅ Left</button>
              <button onClick={() => applyStyle('justifyCenter')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Center">⬛ Center</button>
              <button onClick={() => applyStyle('justifyRight')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Right">➡ Right</button>
            </div>
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Bullet List">• List</button>
              <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Number List">1. List</button>
            </div>
            <div className="flex gap-4">
              <button onClick={() => imageInputRef.current.click()} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium" title="Insert Image">🖼️ Image</button>
              <button onClick={() => fileInputRef.current.click()} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium" title="Attach File">📎 File</button>
            </div>
          </div>

          <input type="file" ref={imageInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
          <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />

          <div
            ref={editorRef}
            contentEditable
            className="w-full min-h-[300px] p-6 outline-none text-gray-800 bg-white leading-relaxed prose max-w-none"
            placeholder="Start typing notes..."
          />

          <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end">
            <button
              onClick={handleSave}
              className="bg-[#53B4E4] text-white px-8 py-2.5 rounded-xl font-bold shadow-md hover:bg-[#3D56A9] active:scale-95 transition"
            >
              Save Note
            </button>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-[#F1F1F1] px-6 py-4 grid grid-cols-[180px_130px_150px_150px_100px_1fr] gap-4 text-[#000000] font-[Poppins] text-[16px] font-medium items-center">
          <div>Date & Time</div>
          <div>Patient ID</div>
          <div>Ward / Bed</div>
          <div>Nurse</div>
          <div>Shift</div>
          <div>Notes</div>
        </div>

        <div className="max-h-[300px] overflow-y-auto">
          {history.length > 0 ? history.map((item) => (
            <div key={item.id} className="px-6 py-4 grid grid-cols-[180px_130px_150px_150px_100px_1fr] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition font-[Poppins] text-[14px] font-normal">
              <div>{item.date}</div>
              <div>{item.pid}</div>
              <div>{item.ward}</div>
              <div>{item.nurse}</div>
              <div><span className="bg-gray-100 px-2 py-0.5 rounded text-xs border border-gray-200">{item.shift}</span></div>
              <div
                className="font-medium cursor-pointer hover:underline truncate hover:text-[#53B4E4]"
                onClick={() => setViewModal({ open: true, content: item.fullNote })}
              >
                {item.snippet}
              </div>
            </div>
          )) : (
            <div className="px-6 py-10 text-center text-gray-400 italic font-[Poppins]">
              No daily notes recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Modal to view the full note */}
      <Modal
        isOpen={viewModal.open}
        title="Nursing Note Content"
        onClose={() => setViewModal({ open: false, content: "" })}
      >
        <div className="p-6 text-gray-800 leading-loose text-base border-b border-gray-200" dangerouslySetInnerHTML={{ __html: viewModal.content }}>
        </div>
        <div className="p-4 flex justify-end bg-gray-50 rounded-b-xl">
          <button
            className="px-6 py-2 bg-[#53B4E4] text-white rounded-xl font-bold shadow hover:bg-[#3D56A9] transition"
            onClick={() => setViewModal({ open: false, content: "" })}
          >
            Close View
          </button>
        </div>
      </Modal>
    </NurseLayout>
  );
}
