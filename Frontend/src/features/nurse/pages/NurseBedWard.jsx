import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BedDouble, CheckCircle2, LogOut, AlertTriangle,
  ZoomIn, ZoomOut, UserPlus, ArrowRightLeft, Wrench,
  Eye
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseBedWard() {
  const navigate = useNavigate();

  // Bed grid data — matches Figma 4C ward
  const bedData = [
    { id: "4C-01", patient: "John Doe", status: "occupied", detail: "CRITICAL CARE", icon: "bed" },
    { id: "4C-02", patient: null, status: "available", detail: "READY FOR CLEAN", icon: "bed" },
    { id: "4C-03", patient: "Maria G.", status: "discharging", detail: "DISCHARGE PROC.", icon: "exit" },
    { id: "4C-04", patient: "Samuel K.", status: "urgent", detail: "URGENT ACTION", icon: "alert" },
    { id: "4C-05", patient: "Alex Chen", status: "occupied", detail: null },
    { id: "4C-06", patient: "Elena S.", status: "occupied", detail: null },
    { id: "4C-07", patient: "Marcus L.", status: "occupied", detail: null },
    { id: "4C-08", patient: null, status: "available", detail: "Available" },
    { id: "4C-09", patient: "Sarah J.", status: "occupied", detail: null },
    { id: "4C-10", patient: null, status: "available", detail: "Available" },
    { id: "4C-11", patient: "Robert M.", status: "occupied", detail: null },
    { id: "4C-12", patient: "Linda P.", status: "occupied", detail: null },
  ];

  // Recent transitions
  const transitions = [
    { type: "admission", icon: "user-plus", color: "bg-blue-100 text-blue-700", title: "Admission: Bed 4C-05", desc: "Patient Alex Chen admitted by Dr. Smith", time: "12 minutes ago" },
    { type: "transfer", icon: "arrows", color: "bg-green-100 text-green-700", title: "Transfer: 4B-12 to 4C-01", desc: "John Doe moved to Intensive Care", time: "45 minutes ago" },
    { type: "transfer", icon: "arrows", color: "bg-green-100 text-green-700", title: "Transfer: 4B-12 to 4C-01", desc: "John Doe moved to Intensive Care", time: "45 minutes ago" },
    { type: "maintenance", icon: "wrench", color: "bg-blue-100 text-blue-700", title: "Maintenance: Bed 4C-02", desc: "Sanitization completed and ready", time: "1 hour ago" },
  ];

  // Staff assignment table
  const staffAssignments = [
    { bed: "4C-03", patient: "Maria Garcia", nurse: "Thomas H.", nurseInitials: "TH", nurseColor: "bg-blue-500", doctor: "Dr. Sarah Lee", lastRounds: "09:45 AM" },
    { bed: "4C-05", patient: "Alex Chen", nurse: "Elena Rodriguez", nurseInitials: "ER", nurseColor: "bg-green-500", doctor: "Dr. James Wilson", lastRounds: "Just Now" },
  ];

  const getBorderColor = (status) => {
    switch (status) {
      case "occupied": return "border-l-[#3B5BDB]";
      case "available": return "border-l-green-500";
      case "discharging": return "border-l-orange-400";
      case "urgent": return "border-l-[#C92A2A]";
      default: return "border-l-gray-300";
    }
  };

  const getTextColor = (status) => {
    switch (status) {
      case "occupied": return "text-[#3B5BDB]";
      case "available": return "text-green-600";
      case "discharging": return "text-orange-500";
      case "urgent": return "text-[#C92A2A]";
      default: return "text-gray-500";
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Title */}
        <h1 className="text-2xl font-black text-[#061E8A]">Bed Management</h1>

        {/* ─── Top Row: 4 Stat Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {/* Total Occupancy */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex justify-between items-start mb-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <BedDouble size={18} className="text-[#061E8A]" />
              </div>
              <span className="bg-green-100 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full">Active</span>
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Occupancy</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-[#041B83]">85%</span>
              <span className="text-xs text-gray-400 font-semibold">68/80 Beds</span>
            </div>
          </div>

          {/* Available Beds */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <CheckCircle2 size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Available Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">12</p>
          </div>

          {/* Pending Discharge */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <LogOut size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending Discharge</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">05</p>
          </div>

          {/* High Alert Beds */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center mb-3">
              <AlertTriangle size={18} className="text-[#C92A2A]" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">High Alert Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">03</p>
          </div>
        </div>

        {/* ─── Middle: Ward Layout + Transitions (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Ward Layout */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-1">
                <h2 className="text-base font-black text-gray-900">Interactive Ward Layout</h2>
                <div className="flex gap-2">
                  <button className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ZoomIn size={14} className="text-gray-500" /></button>
                  <button className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ZoomOut size={14} className="text-gray-500" /></button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mb-4">Ward 4C - Intensive Care Unit</p>

              {/* Legend */}
              <div className="flex gap-5 mb-4 text-[10px] font-semibold text-gray-500">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#3B5BDB]" /> Occupied</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Available</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Discharging</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C92A2A]" /> Urgent</span>
              </div>

              {/* Bed Grid 4×3 */}
              <div className="grid grid-cols-3 gap-3">
                {bedData.map(bed => (
                  <div
                    key={bed.id}
                    className={`rounded-xl border border-gray-100 p-3.5 border-l-4 ${getBorderColor(bed.status)} hover:shadow-md transition cursor-pointer min-h-[80px]`}
                  >
                    <div className="flex justify-between items-start">
                      <span className={`text-xs font-bold ${getTextColor(bed.status)}`}>{bed.id}</span>
                      {bed.icon === "bed" && <BedDouble size={14} className="text-gray-400" />}
                      {bed.icon === "exit" && <LogOut size={14} className="text-orange-400" />}
                      {bed.icon === "alert" && <AlertTriangle size={14} className="text-[#C92A2A]" />}
                    </div>
                    {bed.patient ? (
                      <>
                        <p className="text-sm font-bold text-gray-900 mt-1">{bed.patient}</p>
                        {bed.detail && <p className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${getTextColor(bed.status)}`}>{bed.detail}</p>}
                      </>
                    ) : bed.status === "available" ? (
                      <p className={`text-xs font-semibold mt-1 ${getTextColor(bed.status)}`}>Available</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Recent Transitions */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100">
                <h2 className="text-base font-black text-gray-900">Recent Transitions</h2>
                <button className="text-xs font-bold text-[#061E8A] hover:underline">View History</button>
              </div>

              <div className="px-5 py-4 space-y-4">
                {transitions.map((t, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${t.color}`}>
                      {t.type === "admission" && <UserPlus size={14} />}
                      {t.type === "transfer" && <ArrowRightLeft size={14} />}
                      {t.type === "maintenance" && <Wrench size={14} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900">{t.title}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">{t.desc}</p>
                      <p className="text-[9px] text-gray-400 mt-0.5">{t.time}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-5 pb-4">
                <button className="w-full py-3 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition flex items-center justify-center gap-2">
                  <UserPlus size={14} /> Add New Admission
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Bottom: Staff Assignment Overview ─── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-black text-gray-900">Staff Assignment Overview</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="py-3 px-6">Bed No.</th>
                  <th className="py-3 px-6">Patient Name</th>
                  <th className="py-3 px-6">Primary Nurse</th>
                  <th className="py-3 px-6">Attending Doctor</th>
                  <th className="py-3 px-6">Last Rounds</th>
                  <th className="py-3 px-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {staffAssignments.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-50/50">
                    <td className="py-4 px-6 text-sm font-bold text-gray-900">{row.bed}</td>
                    <td className="py-4 px-6 text-sm text-gray-700">{row.patient}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full ${row.nurseColor} flex items-center justify-center text-white text-[8px] font-bold`}>{row.nurseInitials}</div>
                        <span className="text-sm text-gray-700">{row.nurse}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-700">{row.doctor}</td>
                    <td className="py-4 px-6 text-sm text-gray-500">{row.lastRounds}</td>
                    <td className="py-4 px-6">
                      <button className="text-[#061E8A] hover:text-[#041B83]"><Eye size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
