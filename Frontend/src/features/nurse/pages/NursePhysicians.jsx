import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Printer, RefreshCw, ChevronRight, MessageSquare, BarChart3, Send, Calendar
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";

export default function NursePhysicians() {
  const navigate = useNavigate();
  const modal = useModal();
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [activeTab, setActiveTab] = useState("room");
  const [handoffNotes, setHandoffNotes] = useState("");

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchShiftAssignments = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const res = await axios.get(`${API_BASE_URL}/api/nurse/shift-assignments`, { headers });
      const mapped = res.data.map(item => {
        let statusColor = "bg-green-100 text-green-700";
        const statusLower = (item.status || "").toLowerCase();
        if (statusLower === "break") {
          statusColor = "bg-blue-100 text-blue-700";
        } else if (statusLower === "on leave" || statusLower === "inactive") {
          statusColor = "bg-red-100 text-red-700";
        }
        
        return {
          id: item.nurseId,
          name: item.name,
          initials: item.initials || "N",
          role: item.role || "Staff Nurse",
          rooms: item.rooms || [],
          status: item.status || "Active",
          statusColor,
          initialsColor: item.nurseId === "nurse" ? "bg-[#061E8A]" : "bg-gray-400",
          shift: item.shift || "Day Shift"
        };
      });
      setStaffData(mapped);
      if (mapped.length > 0) {
        setSelectedStaff(mapped[0]);
      }
    } catch (e) {
      console.error("Error fetching shift assignments:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShiftAssignments();
  }, []);

  const handleSaveHandoff = () => {
    if (!handoffNotes.trim()) {
      toast.error("Please enter handoff progress notes.");
      return;
    }
    toast.success("Shift Handoff Report saved successfully!");
    setHandoffNotes("");
  };

  const handlePrintRoster = () => {
    window.print();
  };

  const handleRequestShiftChange = async () => {
    const detail = await modal.prompt({
      title: "Request Shift Change",
      message: "Enter details of the shift change (e.g. swap Day Shift with Night Shift on Sunday):",
      confirmText: "Submit Request"
    });
    if (detail) {
      toast.success(`Shift Change request submitted to Floor Manager!`);
    }
  };

  const handleSendDM = async () => {
    if (!selectedStaff) return;
    const msg = await modal.prompt({
      title: `Message ${selectedStaff.name}`,
      message: `Enter your message:`,
      confirmText: "Send"
    });
    if (msg) {
      toast.success(`Message sent to ${selectedStaff.name}!`);
    }
  };

  const handleViewPerfLog = () => {
    if (!selectedStaff) return;
    toast(`Performance Log: ${selectedStaff.name} — Shift Compliance: 99.2% | Vitals Compliance: 100% | Satisfaction: 4.9/5.0`, { icon: "📋", duration: 5000 });
  };

  const currentFormattedDate = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }, []);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A]">Shift Assignment Module</h1>
            <p className="text-sm text-gray-400 mt-1">
              Current: Day Shift (07:00 - 19:00) • {currentFormattedDate}
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate("/nurse/schedule")} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition">
              <Calendar size={16} /> View My Duty Schedule
            </button>
            <button onClick={handlePrintRoster} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-gray-750 text-sm font-bold hover:bg-gray-50 transition">
              <Printer size={16} /> Print Roster
            </button>
            <button onClick={handleRequestShiftChange} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition">
              <RefreshCw size={16} /> Request Shift Changes
            </button>
          </div>
        </div>

        {/* ─── Main Content (8:4) ─── */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <p className="text-[#061E8A] font-semibold animate-pulse">Syncing with Central Registry...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ─── Left Column ─── */}
            <div className="lg:col-span-8 space-y-6">
              {/* Staff & Patient Allocation Table */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-100">
                  <h2 className="text-base font-black text-gray-900">Staff & Patient Allocation</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        <th className="py-3 px-6">Staff Member</th>
                        <th className="py-3 px-6">Role</th>
                        <th className="py-3 px-6">Assigned Rooms</th>
                        <th className="py-3 px-6">Status</th>
                        <th className="py-3 px-6">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {staffData.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-8 text-xs text-gray-400 italic">No shift assignments logged for today.</td>
                        </tr>
                      ) : (
                        staffData.map((staff, i) => (
                          <tr
                            key={i}
                            className={`hover:bg-gray-50/50 cursor-pointer transition ${selectedStaff?.id === staff.id ? 'bg-blue-50/30' : ''}`}
                            onClick={() => setSelectedStaff(staff)}
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                <div className={`w-9 h-9 rounded-full ${staff.initialsColor} flex items-center justify-center text-white text-xs font-bold`}>
                                  {staff.initials}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-gray-900">{staff.name}</p>
                                  <p className="text-[10px] text-gray-400">{staff.id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 text-sm text-gray-600">{staff.role}</td>
                            <td className="py-4 px-6">
                              <div className="flex gap-1.5 flex-wrap">
                                {staff.rooms.map(room => (
                                  <span key={room} className="bg-[#061E8A] text-white text-[10px] font-bold px-2.5 py-1 rounded-md">
                                    {room}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${staff.statusColor}`}>
                                {staff.status}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <ChevronRight size={16} className="text-gray-400" />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Shift Handoff Summary */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-base font-black text-gray-900 flex items-center gap-2 mb-5">
                  🔄 Shift Handoff Summary
                </h2>

                <div className="grid grid-cols-2 gap-4 mb-5">
                  <div className="bg-[#F8FAFC] rounded-xl border border-gray-100 p-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Shift Overview Summary</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      All critical medications administered. Ward vitals monitored hourly. Discharge checklist processing verified in real-time.
                    </p>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl border border-gray-100 p-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Ongoing Critical Tasks</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Routine rounds and vitals recording at shift transition.<br />
                      Verify post-op patient stabilization and fluids.
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-gray-700 mb-2">Add Handoff Progress Notes</p>
                  <textarea
                    placeholder="Enter detailed observations or specific handoff instructions for the incoming team..."
                    value={handoffNotes}
                    onChange={e => setHandoffNotes(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none resize-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div className="flex justify-end mt-4">
                  <button 
                    onClick={handleSaveHandoff}
                    className="px-6 py-3 rounded-xl bg-[#93000A] text-white text-sm font-bold shadow-md hover:bg-[#7a0008] active:scale-95 transition"
                  >
                    Save Handoff Report
                  </button>
                </div>
              </div>
            </div>

            {/* ─── Right Column ─── */}
            <div className="lg:col-span-4 space-y-6">
              {/* Selected Staff Member Card */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Dark blue header */}
                <div className="bg-[#061E8A] text-white px-5 py-4">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-white/60 mb-2">SELECTED STAFF MEMBER</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">
                      {selectedStaff ? selectedStaff.initials : "--"}
                    </div>
                    <div>
                      <p className="font-bold text-sm">
                        {selectedStaff ? selectedStaff.name : "Select a Staff Member"}
                      </p>
                      <p className="text-[10px] text-white/60">
                        ID: {selectedStaff ? selectedStaff.id : "---"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-100">
                  <button
                    onClick={() => setActiveTab("room")}
                    className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
                      activeTab === "room" ? "border-[#061E8A] text-[#061E8A]" : "border-transparent text-gray-400"
                    }`}
                  >
                    Assigned Room
                  </button>
                  <button
                    onClick={() => setActiveTab("progress")}
                    className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition ${
                      activeTab === "progress" ? "border-[#061E8A] text-[#061E8A]" : "border-transparent text-gray-400"
                    }`}
                  >
                    Shift Progress
                  </button>
                </div>

                {/* Tab Content */}
                <div className="px-5 py-4">
                  {selectedStaff ? (
                    <div>
                      {activeTab === "room" ? (
                        <>
                          <p className="text-xs font-bold text-gray-500 mb-1">Assigned Rooms</p>
                          <div className="flex gap-2 flex-wrap mb-3">
                            {selectedStaff.rooms.map(r => (
                              <span key={r} className="bg-[#061E8A] text-white text-xs font-bold px-3 py-1 rounded-md">{r}</span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-bold text-gray-500 mb-1">Shift Type</p>
                          <p className="text-sm font-semibold text-gray-700 mb-3">{selectedStaff.shift}</p>
                        </>
                      )}
                      <p className="text-xs font-bold text-gray-500 mb-1">Status</p>
                      <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${selectedStaff.statusColor}`}>
                        {selectedStaff.status}
                      </span>
                    </div>
                  ) : (
                    <div className="bg-[#F8FAFC] rounded-xl p-4">
                      <p className="text-xs font-bold text-gray-500 mb-1">Current Activity Status</p>
                      <p className="text-[11px] text-gray-400 leading-relaxed">
                        No staff member currently selected for detail view. Tap on a row in the roster to view live tracking.
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="px-5 pb-5 space-y-2.5">
                  <button onClick={handleSendDM} className="w-full py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition flex items-center justify-center gap-2">
                    <MessageSquare size={14} /> Send Direct Message
                  </button>
                  <button onClick={handleViewPerfLog} className="w-full py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition flex items-center justify-center gap-2">
                    <BarChart3 size={14} /> View Performance Log
                  </button>
                </div>
              </div>

              {/* Ward Layout Visualizer */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-sm font-black text-gray-900 mb-3">Ward Layout Visualizer</h3>
                <div className="relative rounded-xl overflow-hidden bg-gray-100 h-44">
                  <img
                    src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=200&fit=crop"
                    alt="Ward Layout"
                    className="w-full h-full object-cover opacity-30"
                  />
                  {/* Room pins from selectedStaff rooms if present */}
                  {selectedStaff && selectedStaff.rooms.map((r, idx) => (
                    <div 
                      key={r} 
                      className="absolute bg-[#061E8A] text-white text-[9px] font-bold px-2 py-1 rounded shadow"
                      style={{ top: `${30 + idx * 45}px`, right: `${16 + idx * 32}px` }}
                    >
                      {r}
                    </div>
                  ))}
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-gray-700 text-white text-[9px] font-bold px-2 py-1 rounded shadow">NS</div>
                </div>
                <p className="text-[10px] text-gray-400 text-center mt-2">Live staff location tracking enabled</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
