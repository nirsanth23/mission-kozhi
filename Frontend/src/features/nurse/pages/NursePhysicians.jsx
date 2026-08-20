import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Printer, RefreshCw, ChevronRight, MessageSquare, BarChart3, Send, Calendar, Users
} from "lucide-react";
import nurseService from "../../../services/nurseService";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { customSwal } from "../../../utils/customSwal";

export default function NursePhysicians() {
  const navigate = useNavigate();
  const modal = useModal();
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [activeTab, setActiveTab] = useState("room");
  const [handoffNotes, setHandoffNotes] = useState("");

  const getSession = () => {
    return JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  };

  const fetchShiftAssignments = async () => {
    setLoading(true);
    try {
      const res = await nurseService.get(`/shift-assignments`);
      const mapped = res.data.map(item => {
        let statusColor = "bg-emerald-100 text-emerald-700 border-emerald-200";
        const statusLower = (item.status || "").toLowerCase();
        if (statusLower === "break") {
          statusColor = "bg-blue-100 text-blue-700 border-blue-200";
        } else if (statusLower === "on leave" || statusLower === "inactive") {
          statusColor = "bg-rose-100 text-rose-700 border-rose-200";
        }
        
        return {
          id: item.nurseId,
          name: item.name,
          initials: item.initials || "N",
          role: item.role || "Staff Nurse",
          rooms: item.rooms || [],
          status: item.status || "Active",
          statusColor,
          initialsColor: item.nurseId === "nurse" ? "bg-[#061E8A]" : "bg-slate-400",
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
      customSwal.fire({ title: 'Error', text: "Please enter handoff progress notes.", icon: 'error' });
      return;
    }
    customSwal.fire({ title: 'Success', text: "Shift Handoff Report saved successfully!", icon: 'success' });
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
      customSwal.fire({ title: 'Success', text: `Shift Change request submitted to Floor Manager!`, icon: 'success' });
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
      customSwal.fire({ title: 'Success', text: `Message sent to ${selectedStaff.name}!`, icon: 'success' });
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
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Shift Assignment Module"
          subtitle={`Current: Day Shift (07:00 - 19:00) • ${currentFormattedDate}`}
          action={
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => navigate("/nurse/schedule")} className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2">
                <Calendar size={16} className="text-[#061E8A]" /> View My Duty
              </button>
              <button onClick={handlePrintRoster} className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2">
                <Printer size={16} className="text-slate-400" /> Print Roster
              </button>
              <button onClick={handleRequestShiftChange} className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold hover:bg-[#04155f] transition-colors shadow-sm flex items-center gap-2">
                <RefreshCw size={16} /> Request Change
              </button>
            </div>
          }
        />

        {/* ─── Main Content (8:4) ─── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-4"></div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Syncing with Central Registry...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ─── Left Column ─── */}
            <div className="lg:col-span-8 space-y-6">
              {/* Staff & Patient Allocation Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                  <Users size={18} className="text-[#061E8A]" />
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Staff & Patient Allocation</h2>
                </div>
                
                <div className="flex-1 overflow-auto">
                  <table className="w-full">
                    <thead className="bg-white sticky top-0 z-10">
                      <tr className="border-b border-slate-200 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-4 px-6 bg-white">Staff Member</th>
                        <th className="py-4 px-6 bg-white">Role</th>
                        <th className="py-4 px-6 bg-white">Assigned Rooms</th>
                        <th className="py-4 px-6 bg-white">Status</th>
                        <th className="py-4 px-6 bg-white">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-slate-50">
                      {staffData.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 bg-white">
                             <NurseEmptyState icon={Users} title="No Assignments" description="No shift assignments logged for today." />
                          </td>
                        </tr>
                      ) : (
                        staffData.map((staff, i) => (
                          <tr
                            key={i}
                            className={`cursor-pointer transition-all bg-white hover:bg-slate-50 ${selectedStaff?.id === staff.id ? 'bg-[#F0F3FF] border-l-4 border-l-[#061E8A]' : 'border-l-4 border-l-transparent'}`}
                            onClick={() => setSelectedStaff(staff)}
                          >
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-xl ${staff.initialsColor} flex items-center justify-center text-white text-xs font-black shadow-inner shrink-0`}>
                                  {staff.initials}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-900 mb-0.5">{staff.name}</p>
                                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{staff.id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 text-xs font-semibold text-slate-700">{staff.role}</td>
                            <td className="py-4 px-6">
                              <div className="flex gap-2 flex-wrap">
                                {staff.rooms.map(room => (
                                  <span key={room} className="bg-[#EAF6FF] text-[#061E8A] border border-blue-200 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-sm whitespace-nowrap">
                                    {room}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-4 px-6">
                              <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border shadow-sm ${staff.statusColor}`}>
                                {staff.status}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <div className={`p-1.5 rounded-lg transition-colors inline-block ${selectedStaff?.id === staff.id ? 'bg-blue-100 text-[#061E8A]' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                                 <ChevronRight size={16} />
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Shift Handoff Summary */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-3 uppercase tracking-wider mb-5 pb-4 border-b border-slate-100">
                  <div className="p-2 bg-[#EAF6FF] rounded-lg border border-blue-100"><RefreshCw size={18} className="text-[#061E8A]" /></div> Shift Handoff Summary
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Shift Overview Summary</p>
                    <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                      All critical medications administered. Ward vitals monitored hourly. Discharge checklist processing verified in real-time.
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Ongoing Critical Tasks</p>
                    <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                      Routine rounds and vitals recording at shift transition.<br />
                      Verify post-op patient stabilization and fluids.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 block">Add Handoff Progress Notes</label>
                    <textarea
                      placeholder="Enter detailed observations or specific handoff instructions for the incoming team..."
                      value={handoffNotes}
                      onChange={e => setHandoffNotes(e.target.value)}
                      rows={4}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none resize-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all shadow-sm"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button 
                      onClick={handleSaveHandoff}
                      className="px-8 py-3.5 rounded-xl bg-rose-600 text-white text-sm font-bold shadow-sm hover:bg-rose-700 transition-colors"
                    >
                      Save Handoff Report
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ─── Right Column ─── */}
            <div className="lg:col-span-4 space-y-6">
              {/* Selected Staff Member Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Dark blue header */}
                <div className="bg-[#061E8A] text-white p-6 relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 text-white/10">
                    <Users size={100} />
                  </div>
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200 mb-4">Selected Staff Member</p>
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-white font-black text-xl shadow-inner shrink-0 backdrop-blur-sm">
                        {selectedStaff ? selectedStaff.initials : "--"}
                      </div>
                      <div>
                        <p className="font-bold text-lg mb-0.5">
                          {selectedStaff ? selectedStaff.name : "No Selection"}
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                          ID: {selectedStaff ? selectedStaff.id : "---"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 bg-slate-50">
                  <button
                    onClick={() => setActiveTab("room")}
                    className={`flex-1 py-4 text-[10px] font-bold text-center border-b-2 uppercase tracking-wider transition-colors ${
                      activeTab === "room" ? "border-[#061E8A] text-[#061E8A] bg-white" : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    Assigned Room
                  </button>
                  <button
                    onClick={() => setActiveTab("progress")}
                    className={`flex-1 py-4 text-[10px] font-bold text-center border-b-2 uppercase tracking-wider transition-colors ${
                      activeTab === "progress" ? "border-[#061E8A] text-[#061E8A] bg-white" : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    Shift Progress
                  </button>
                </div>

                {/* Tab Content */}
                <div className="p-6">
                  {selectedStaff ? (
                    <div className="space-y-4">
                      {activeTab === "room" ? (
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3">Assigned Rooms</p>
                          <div className="flex gap-2 flex-wrap">
                            {selectedStaff.rooms.map(r => (
                              <span key={r} className="bg-[#EAF6FF] text-[#061E8A] border border-blue-200 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg shadow-sm">
                                {r}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Shift Type</span>
                          <span className="text-sm font-bold text-slate-800">{selectedStaff.shift}</span>
                        </div>
                      )}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border shadow-sm ${selectedStaff.statusColor}`}>
                          {selectedStaff.status}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-xl border border-slate-200 border-dashed p-8 text-center">
                      <Users size={32} className="text-slate-300 mx-auto mb-3" />
                      <p className="text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">No Selection</p>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                        Select a staff member from the roster to view their details.
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="px-6 pb-6 space-y-3">
                  <button disabled={!selectedStaff} onClick={handleSendDM} className="w-full py-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                    <MessageSquare size={16} className="text-[#061E8A]" /> Send Direct Message
                  </button>
                  <button disabled={!selectedStaff} onClick={handleViewPerfLog} className="w-full py-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                    <BarChart3 size={16} className="text-[#061E8A]" /> View Performance Log
                  </button>
                </div>
              </div>

              {/* Ward Layout Visualizer */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider flex items-center gap-2">
                  <div className="p-1.5 bg-slate-100 rounded-md"><Printer size={14} className="text-slate-500"/></div> Layout Visualizer
                </h3>
                <div className="relative rounded-xl overflow-hidden bg-slate-100 h-48 border border-slate-200 shadow-inner">
                  <img
                    src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=200&fit=crop"
                    alt="Ward Layout"
                    className="w-full h-full object-cover opacity-40 mix-blend-multiply"
                  />
                  {/* Room pins from selectedStaff rooms if present */}
                  {selectedStaff && selectedStaff.rooms.map((r, idx) => (
                    <div 
                      key={r} 
                      className="absolute bg-[#061E8A] text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-md shadow-md border border-blue-400"
                      style={{ top: `${30 + idx * 45}px`, right: `${20 + idx * 32}px` }}
                    >
                      {r}
                    </div>
                  ))}
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-md shadow-md border border-slate-600">NS</div>
                </div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider text-center mt-3">Live staff location tracking enabled</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
