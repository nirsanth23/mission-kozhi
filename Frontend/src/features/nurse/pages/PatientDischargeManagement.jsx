import React, { useState } from "react";
import {
  User, FileText, ClipboardList, Paperclip, CheckCircle2, Circle, 
  ChevronRight, Settings, Clock
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function PatientDischargeManagement() {
  const [clinicalSummary, setClinicalSummary] = useState("");
  const [homeInstructions, setHomeInstructions] = useState("");
  const [dischargeDate, setDischargeDate] = useState("");
  const [dischargeType, setDischargeType] = useState("Routine / Recovered");
  const [physician, setPhysician] = useState("Dr. Sarah Thompson");

  // Workflow tracking items
  const workflowItems = [
    { status: true, item: "Marked for Discharge", timestamp: "2023-10-24 09:15 AM", authorizedBy: "Dr. Sarah Thompson" },
    { status: true, item: "Pharmacy/Service Orders Clearance", timestamp: "2023-10-24 10:45 AM", authorizedBy: "Pharm. Michael Chen" },
    { status: false, item: "Billing Clearance", timestamp: "--:--", authorizedBy: "PENDING", pending: true },
    { status: false, item: "Physical Discharge", timestamp: "--:--", authorizedBy: "Awaiting Billing", grayed: true }
  ];

  // Discharge readiness checklist
  const readinessItems = [
    { label: "Clinical orders finalized", done: true },
    { label: "Pharmacy clearance received", done: true },
    { label: "Billing clearance pending", done: false },
    { label: "Transport arranged", done: false }
  ];

  const completionPct = Math.round((readinessItems.filter(r => r.done).length / readinessItems.length) * 100);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A]">Patient Discharge Management</h1>
            <p className="text-sm text-gray-400 mt-1">Manage clinical and administrative workflows for patient checkout.</p>
          </div>
          <div className="flex gap-3">
            <button className="px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition">
              Save Draft
            </button>
            <button className="px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition">
              Finalize Discharge
            </button>
          </div>
        </div>

        {/* ─── Main Content (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ─── Left Column ─── */}
          <div className="lg:col-span-8 space-y-6">
            {/* Patient Location + Active Patient */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">Patient Location</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Ward Name</label>
                    <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700">General Surgery - Wing-A</div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Room / Bed No.</label>
                    <select className="w-full rounded-xl bg-white border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none appearance-none">
                      <option>Room 204 - Bed B</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">Active Patient</h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                    <User size={18} className="text-[#061E8A]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Johnathan Smith</p>
                    <p className="text-[10px] text-gray-400">ID: #PX-99281</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Discharge Details */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="bg-[#061E8A] text-white px-6 py-3">
                <h3 className="text-xs font-bold uppercase tracking-wider">DISCHARGE DETAILS</h3>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Discharge Date & Time</label>
                  <input
                    type="text"
                    placeholder="mm/dd/yyyy, --:-- --"
                    value={dischargeDate}
                    onChange={e => setDischargeDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Discharge Type</label>
                  <select
                    value={dischargeType}
                    onChange={e => setDischargeType(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none"
                  >
                    <option>Routine / Recovered</option>
                    <option>Against Medical Advice</option>
                    <option>Transfer to Another Facility</option>
                    <option>Deceased</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Attending Physician</label>
                  <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <User size={14} className="text-gray-400" /> {physician}
                  </div>
                </div>
              </div>
            </div>

            {/* Discharge Workflow Tracking */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="bg-[#061E8A] text-white px-6 py-3">
                <h3 className="text-xs font-bold uppercase tracking-wider">DISCHARGE WORKFLOW TRACKING</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <th className="py-3 px-6">Status</th>
                      <th className="py-3 px-6">Checklist Item</th>
                      <th className="py-3 px-6">Timestamp</th>
                      <th className="py-3 px-6">Authorized By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {workflowItems.map((item, i) => (
                      <tr key={i} className={item.grayed ? "opacity-50" : ""}>
                        <td className="py-4 px-6">
                          {item.status ? (
                            <CheckCircle2 size={18} className="text-[#061E8A]" />
                          ) : (
                            <Circle size={18} className="text-gray-300" />
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-sm font-semibold ${item.status ? 'text-[#061E8A]' : item.grayed ? 'text-gray-400' : 'text-[#061E8A]'}`}>
                            {item.item}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-500">{item.timestamp}</td>
                        <td className="py-4 px-6">
                          {item.pending ? (
                            <span className="bg-red-100 text-red-700 text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase">PENDING</span>
                          ) : (
                            <span className={`text-sm ${item.grayed ? 'text-gray-400' : 'text-gray-700'}`}>{item.authorizedBy}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ─── Right Column ─── */}
          <div className="lg:col-span-4 space-y-6">
            {/* Vertical icons bar + Discharge Remarks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="text-base font-black text-[#061E8A] mb-1">Discharge Remarks</h3>
              <p className="text-[10px] text-gray-400 mb-4">Add final clinical observations and discharge instructions.</p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Clinical Summary</label>
                  <textarea
                    placeholder="Enter clinical summary..."
                    value={clinicalSummary}
                    onChange={e => setClinicalSummary(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1.5">Home Care Instructions</label>
                  <textarea
                    placeholder="Enter instructions for patient..."
                    value={homeInstructions}
                    onChange={e => setHomeInstructions(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                  />
                </div>
                <button className="text-xs font-bold text-[#061E8A] flex items-center gap-1.5 hover:underline">
                  <Paperclip size={14} /> Attach Patient Summary PDF
                </button>
              </div>
            </div>

            {/* Discharge Readiness Card */}
            <div className="bg-[#061E8A] text-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-black">Discharge Readiness</h3>
              <div className="flex justify-between items-center mt-3 mb-2">
                <span className="text-xs text-white/70">Completion Status</span>
                <span className="text-sm font-bold">{completionPct}%</span>
              </div>
              <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                <div className="bg-blue-400 h-full rounded-full transition-all" style={{ width: `${completionPct}%` }} />
              </div>
              <div className="mt-4 space-y-2.5">
                {readinessItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {item.done 
                      ? <CheckCircle2 size={16} className="text-green-400" />
                      : <Circle size={16} className="text-white/40" />
                    }
                    <span className={`text-xs font-semibold ${item.done ? 'text-white' : 'text-white/60'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
