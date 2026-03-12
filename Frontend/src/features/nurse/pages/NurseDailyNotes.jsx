import { useState, useRef } from "react";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import { useNurseProfile } from "../context/NurseProfileContext";

export default function NurseDailyNotes() {
  const { profile } = useNurseProfile();
  const [shift, setShift] = useState("Afternoon");
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const [viewModal, setViewModal] = useState({ open: false, content: "" });

  const [history, setHistory] = useState([
    {
      id: 1,
      date: "23 Aug 2025 - 10:45 AM",
      pid: "HMS-18",
      ward: "G-24 / 101",
      nurse: "Vibhushan",
      shift: "Afternoon",
      snippet: "#1485DEF",
      fullNote: "Patient is stable and responding well to the new medication. No adverse reactions noted during the afternoon shift."
    },
    {
      id: 2,
      date: "23 Aug 2025 - 11:30 AM",
      pid: "HMS-12",
      ward: "ICU-1 / 101",
      nurse: "Vibhushan",
      shift: "Morning",
      snippet: "#2290ABC",
      fullNote: "Morning routine completed. Wound dressing changed. Patient complained of mild discomfort in the lower back area."
    },
  ]);

  // --- Toolbar Logic ---
  const applyStyle = (command, value = null) => {
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  // Image file picker handler — reads as base64 and inserts into editor
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      editorRef.current.focus();
      document.execCommand('insertImage', false, reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = ""; // reset so same file can be re-selected
  };

  // File/link picker handler — creates object URL and inserts as a link
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    editorRef.current.focus();
    document.execCommand('insertHTML', false, `<a href="${url}" target="_blank" style="color:#3B82F6;text-decoration:underline;">${file.name}</a>&nbsp;`);
    e.target.value = "";
  };

  const handleSave = () => {
    const htmlContent = editorRef.current.innerHTML;
    if (htmlContent === "" || htmlContent === "<br>") {
      return alert("Please enter some notes first!");
    }
    const plainText = editorRef.current.innerText;
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
      + " - " + now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
    const newNote = {
      id: Date.now(),
      date: dateStr,
      pid: "HMS-18",
      ward: "G-24 / 101",
      nurse: profile.name.split(" ")[0],
      shift: shift,
      snippet: "#" + Math.random().toString(16).substring(2, 9).toUpperCase(),
      fullNote: htmlContent,
    };
    setHistory(prev => [newNote, ...prev]);
    editorRef.current.innerHTML = "";
  };

  return (
    <NurseLayout title="Daily Nursing Notes">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8">
        <div className="flex items-center gap-4 mb-4">
          <label className="font-semibold text-sm text-gray-700">Shift <span className="text-red-500">*</span></label>
          <select
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 bg-white outline-none focus:ring-2 focus:ring-[#53B4E4] focus:border-transparent transition shadow-sm"
          >
            <option>Morning</option>
            <option>Afternoon</option>
            <option>Night</option>
          </select>
        </div>

        {/* Rich Text Editor Container */}
        <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-[#53B4E4]/20 transition-all duration-200">

          {/* Toolbar */}
          <div className="bg-gray-50 border-b border-gray-200 p-2 flex flex-wrap gap-6 items-center text-gray-600 px-6 select-none">
            {/* Bold / Italic / Underline */}
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('bold')} className="font-bold hover:text-[#53B4E4] transition">B</button>
              <button onClick={() => applyStyle('italic')} className="italic font-serif hover:text-[#53B4E4] transition text-lg">I</button>
              <button onClick={() => applyStyle('underline')} className="underline hover:text-[#53B4E4] transition">U</button>
            </div>

            {/* Alignment */}
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Left">⬅ Left</button>
              <button onClick={() => applyStyle('justifyCenter')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Center">⬛ Center</button>
              <button onClick={() => applyStyle('justifyRight')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Align Right">➡ Right</button>
            </div>

            {/* Lists */}
            <div className="flex gap-4 border-r border-gray-300 pr-4">
              <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Bullet List">• List</button>
              <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium" title="Number List">1. List</button>
            </div>

            {/* Image & File */}
            <div className="flex gap-4">
              <button onClick={() => imageInputRef.current.click()} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium" title="Insert Image">🖼️ Image</button>
              <button onClick={() => fileInputRef.current.click()} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium" title="Attach File">📎 File</button>
            </div>
          </div>

          {/* Hidden file inputs */}
          <input type="file" ref={imageInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
          <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />

          {/* Actual Editable Area */}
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
      <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4 mb-8">
        <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
          <div className="grid grid-cols-[180px_130px_150px_150px_100px_1fr] gap-4 text-base font-semibold text-gray-800">
            <div>Date & Time</div>
            <div>Patient ID</div>
            <div>Ward / Bed</div>
            <div>Nurse ID</div>
            <div>Shift</div>
            <div>Notes Snippet</div>
          </div>
        </div>

        <div className="px-4 pb-4">
          <div className="mt-2 space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar">
            {history.map((item) => (
              <div key={item.id} className="grid grid-cols-[180px_130px_150px_150px_100px_1fr] gap-4 items-center rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 relative">
                <div>{item.date}</div>
                <div>{item.pid}</div>
                <div>{item.ward}</div>
                <div>{item.nurse}</div>
                <div><span className="bg-gray-100 px-2 py-0.5 rounded text-xs border border-gray-200">{item.shift}</span></div>
                <div
                  className="font-bold cursor-pointer hover:underline truncate hover:text-[#53B4E4]"
                  onClick={() => setViewModal({ open: true, content: item.fullNote })}
                >
                  {item.snippet}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal to view the full note */}
      <Modal
        open={viewModal.open}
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