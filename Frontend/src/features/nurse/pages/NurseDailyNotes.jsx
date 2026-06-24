import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import { useNurseProfile } from "../context/NurseProfileContext";
import { FileText, Image, Paperclip, Save } from "lucide-react";
import toast from "react-hot-toast";

export default function NurseDailyNotes() {
  const navigate = useNavigate();
  const { profile } = useNurseProfile();
  const [searchParams] = useSearchParams();
  const patientIdParam = searchParams.get("patientId") || "";
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [patientId, setPatientId] = useState(patientIdParam);
  const [wardBed, setWardBed] = useState("");
  const [shift, setShift] = useState("Morning");
  const [history, setHistory] = useState([]);
  const [viewModal, setViewModal] = useState({ open: false, content: "" });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  useEffect(() => {
    fetchNotes();
    if (patientIdParam) {
      fetchPatientWardBed(patientIdParam);
    }
  }, [patientIdParam]);

  const fetchPatientWardBed = async (pId) => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const res = await axios.get(`${API_BASE_URL}/api/inpatient`, { headers });
      const found = res.data.find(p => p.patientId === pId);
      if (found) {
        setWardBed(`${found.room}/${found.bed}`);
      }
    } catch (e) {
      console.error("Error fetching patient ward bed:", e);
    }
  };

  const fetchNotes = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const res = await axios.get(`${API_BASE_URL}/api/nurse/daily-notes`, { headers });
      const mapped = res.data.map(n => ({
        id: n.id,
        date: n.createdAt ? new Date(n.createdAt).toLocaleString() : "N/A",
        pid: n.patientId || "N/A",
        ward: n.wardBed || "N/A",
        nurse: n.nurseName || "Nurse",
        shift: n.shift || "General",
        snippet: n.noteContent?.replace(/<[^>]+>/g, "").substring(0, 60) + "..." || "",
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
    const link = `<a href="#" style="color:#061E8A;font-weight:bold;">📎 ${file.name}</a>`;
    document.execCommand("insertHTML", false, link);
  };

  const handleSave = async () => {
    const htmlContent = editorRef.current?.innerHTML || "";
    if (!htmlContent.trim() || htmlContent === "<br>") {
      toast.error("Please write something before saving.");
      return;
    }
    try {
      const { API_BASE_URL, headers } = getApiConfig();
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
      fetchNotes();
    } catch (error) {
      console.error("Error saving note:", error);
      toast.error("Failed to save note!");
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Daily Nursing Notes</h1>
            <p className="text-sm text-gray-500 mt-1">Document patient observations, shift reports, and clinical notes.</p>
          </div>
          <button 
            onClick={() => navigate("/nurse/beds")} 
            className="px-4 py-2 rounded-xl border border-gray-250 text-gray-750 text-xs font-bold hover:bg-gray-50 transition"
          >
            ← Back to Bed Management
          </button>
        </div>

        {/* Editor Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          {/* Meta Inputs */}
          <div className="flex items-center gap-4 mb-5 flex-wrap">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Patient ID</label>
              <input
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder="e.g. HMS-18"
                className="mt-1 block border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#061E8A] transition text-sm w-32"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Ward/Bed</label>
              <input
                value={wardBed}
                onChange={(e) => setWardBed(e.target.value)}
                placeholder="e.g. G-24/101"
                className="mt-1 block border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#061E8A] transition text-sm w-32"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Shift <span className="text-red-500">*</span></label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="mt-1 block border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#061E8A] transition text-sm"
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Night</option>
              </select>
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
                <button onClick={() => applyStyle('justifyLeft')} className="hover:text-[#061E8A] text-xs font-bold">⬅ Left</button>
                <button onClick={() => applyStyle('justifyCenter')} className="hover:text-[#061E8A] text-xs font-bold">⬛ Center</button>
                <button onClick={() => applyStyle('justifyRight')} className="hover:text-[#061E8A] text-xs font-bold">➡ Right</button>
              </div>
              <div className="flex gap-3 border-r border-gray-200 pr-3">
                <button onClick={() => applyStyle('insertUnorderedList')} className="hover:text-[#061E8A] text-xs font-bold">• List</button>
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
              className="w-full min-h-[250px] p-6 outline-none text-gray-800 bg-white leading-relaxed text-sm"
              style={{ wordBreak: 'break-word' }}
            />

            <div className="p-4 border-t border-gray-200 bg-[#FAFBFF] flex justify-end">
              <button
                onClick={handleSave}
                className="bg-[#061E8A] text-white px-8 py-2.5 rounded-xl font-bold shadow-md hover:bg-[#04155f] transition flex items-center gap-2 text-sm"
              >
                <Save size={16} /> Save Note
              </button>
            </div>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-[#F5F8FF] px-6 py-4 flex items-center gap-3 border-b border-gray-100">
            <FileText size={18} className="text-[#061E8A]" />
            <h3 className="font-bold text-[#061E8A] text-sm uppercase tracking-wider">Notes History</h3>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              <div className="px-6 py-3 grid grid-cols-[160px_100px_120px_120px_80px_1fr] gap-4 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">
                <div>Date & Time</div>
                <div>Patient ID</div>
                <div>Ward / Bed</div>
                <div>Nurse</div>
                <div>Shift</div>
                <div>Notes</div>
              </div>

              <div className="max-h-[300px] overflow-y-auto">
                {history.length > 0 ? history.map((item) => (
                  <div key={item.id} className="px-6 py-3.5 grid grid-cols-[160px_100px_120px_120px_80px_1fr] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition text-sm">
                    <div className="text-xs text-gray-600">{item.date}</div>
                    <div className="text-xs font-bold text-gray-700">{item.pid}</div>
                    <div className="text-xs text-gray-600">{item.ward}</div>
                    <div className="text-xs text-gray-600">{item.nurse}</div>
                    <div>
                      <span className="bg-[#F0F3FF] text-[#061E8A] px-2 py-0.5 rounded-md text-[10px] font-bold border border-[#D6DEFF]">{item.shift}</span>
                    </div>
                    <div
                      className="text-xs font-medium cursor-pointer hover:text-[#061E8A] truncate transition"
                      onClick={() => setViewModal({ open: true, content: item.fullNote })}
                    >
                      {item.snippet}
                    </div>
                  </div>
                )) : (
                  <div className="px-6 py-10 text-center text-gray-400 italic text-sm">
                    No daily notes recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* View Modal */}
        <Modal
          isOpen={viewModal.open}
          title="Nursing Note Content"
          onClose={() => setViewModal({ open: false, content: "" })}
        >
          <div className="p-6 text-gray-800 leading-loose text-sm border-b border-gray-200" dangerouslySetInnerHTML={{ __html: viewModal.content }} />
          <div className="p-4 flex justify-end bg-gray-50 rounded-b-xl">
            <button
              className="px-6 py-2 bg-[#061E8A] text-white rounded-xl font-bold shadow hover:bg-[#04155f] transition text-sm"
              onClick={() => setViewModal({ open: false, content: "" })}
            >
              Close View
            </button>
          </div>
        </Modal>
      </div>
    </NurseLayout>
  );
}
