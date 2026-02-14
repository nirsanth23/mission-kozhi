import { useState, useRef } from "react";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";

export default function NurseDailyNotes() {
  const [shift, setShift] = useState("Afternoon");
  const editorRef = useRef(null);
  const [viewModal, setViewModal] = useState({ open: false, content: "" });

  const [history] = useState([
    { 
      id: 1, 
      date: "23 Aug 2025 - 10:45 AM", 
      pid: "HMS-18", 
      ward: "G-24 / 101", 
      nurse: "Nirukshith", 
      shift: "Afternoon", 
      snippet: "#1485DEF",
      fullNote: "Patient is stable and responding well to the new medication. No adverse reactions noted during the afternoon shift."
    },
    { 
      id: 2, 
      date: "23 Aug 2025 - 11:30 AM", 
      pid: "HMS-12", 
      ward: "ICU-1 / 101", 
      nurse: "Nirukshith", 
      shift: "Morning", 
      snippet: "#2290ABC",
      fullNote: "Morning routine completed. Wound dressing changed. Patient complained of mild discomfort in the lower back area."
    },
  ]);

  // --- Fixed Toolbar Logic ---
  const applyStyle = (command, value = null) => {
    // Focus the editor first so the command knows where to apply
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  const handleSave = () => {
    const htmlContent = editorRef.current.innerHTML;
    if (htmlContent === "" || htmlContent === "<br>") {
      return alert("Please enter some notes first!");
    }
    console.log("Saved Content:", htmlContent);
    alert(`✅ Note saved for the ${shift} shift!`);
    editorRef.current.innerHTML = ""; 
  };

  return (
    <NurseLayout title="Daily Nursing Notes">
      <div className="bg-white rounded-2xl border shadow-sm p-6 mb-8">
        <div className="flex items-center gap-4 mb-4">
          <label className="font-semibold text-sm">Shift <span className="text-red-500">*</span></label>
          <select 
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            className="border rounded-lg px-4 py-2 bg-[#EAF2F9] outline-none focus:ring-2 focus:ring-[#53B4E4]"
          >
            <option>Morning</option>
            <option>Afternoon</option>
            <option>Night</option>
          </select>
        </div>

        {/* Rich Text Editor Container */}
        <div className="border rounded-xl overflow-hidden border-gray-300">
          
          {/* Toolbar with Specific Browser Commands */}
          <div className="bg-white border-b p-2 flex flex-wrap gap-6 items-center text-gray-600 px-6 select-none">
            <div className="flex gap-4 border-r pr-4">
              <button onClick={() => applyStyle('bold')} className="font-bold hover:text-[#53B4E4] transition">B</button>
              <button onClick={() => applyStyle('italic')} className="italic font-serif hover:text-[#53B4E4] transition text-lg">I</button>
              <button onClick={() => applyStyle('underline')} className="underline hover:text-[#53B4E4] transition">U</button>
            </div>
            
            {/* FIXED COMMANDS HERE */}
            <div className="flex gap-6 border-r pr-4">
              <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#53B4E4] transition text-sm font-medium">Align Left</button>
              <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium">Bullet List</button>
              <button onClick={() => applyStyle('insertOrderedList')} className="hover:text-[#53B4E4] transition text-sm font-medium">Number List</button>
            </div>
            
            <div className="flex gap-6">
              <button onClick={() => {
                const url = prompt("Enter image URL:");
                if(url) applyStyle('insertImage', url);
              }} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium">🖼️ Image</button>
              
              <button onClick={() => {
                const url = prompt("Enter link URL:");
                if(url) applyStyle('createLink', url);
              }} className="flex items-center gap-1 hover:text-[#53B4E4] text-sm font-medium">🔗 Link</button>
            </div>
          </div>

          {/* Actual Editable Area */}
          <div 
            ref={editorRef}
            contentEditable
            className="w-full min-h-[250px] p-6 outline-none text-[#1D242E] bg-white leading-relaxed"
            placeholder="Start typing notes..."
          />

          <div className="p-4 border-t bg-gray-50 flex justify-end">
            <button 
              onClick={handleSave}
              className="bg-[#53B4E4] text-white px-10 py-2 rounded-xl font-bold shadow-md hover:opacity-90 active:scale-95 transition"
            >
              Save Note
            </button>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="bg-[#F1F1F1] px-6 py-4 font-semibold grid grid-cols-12 gap-3 text-[#1D242E] text-sm">
          <div className="col-span-3">Date & Time</div>
          <div className="col-span-2">Patient ID</div>
          <div className="col-span-2">Ward / Bed</div>
          <div className="col-span-2">Nurse ID</div>
          <div className="col-span-1">Shift</div>
          <div className="col-span-2">Notes Snippet</div>
        </div>

        <div className="max-h-[300px] overflow-y-auto">
          {history.map((item) => (
            <div key={item.id} className="px-6 py-4 grid grid-cols-12 gap-3 items-center border-t text-[#1D242E] text-sm hover:bg-gray-50 transition">
              <div className="col-span-3">{item.date}</div>
              <div className="col-span-2 font-medium">{item.pid}</div>
              <div className="col-span-2 text-gray-500">{item.ward}</div>
              <div className="col-span-2">{item.nurse}</div>
              <div className="col-span-1">{item.shift}</div>
              <div 
                className="col-span-2 text-[#53B4E4] font-bold cursor-pointer hover:underline"
                onClick={() => setViewModal({ open: true, content: item.fullNote })}
              >
                {item.snippet}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal to view the full note */}
      <Modal 
        open={viewModal.open} 
        title="Nursing Note Content" 
        onClose={() => setViewModal({ open: false, content: "" })}
      >
        <div className="p-6 text-[#1D242E] leading-loose text-lg border-b">
          {viewModal.content}
        </div>
        <div className="p-4 flex justify-end">
          <button 
            className="px-8 py-2 bg-[#53B4E4] text-white rounded-xl font-bold shadow hover:opacity-90 transition"
            onClick={() => setViewModal({ open: false, content: "" })}
          >
            Close View
          </button>
        </div>
      </Modal>
    </NurseLayout>
  );
}