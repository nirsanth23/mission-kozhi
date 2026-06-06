import React, { useState } from "react";
import {
  Users, AlertTriangle, LogOut, Printer, ArrowRightLeft,
  Heart, Eye, MoreVertical, ChevronLeft, ChevronRight
} from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseInventory() {
  const [activeFilter, setActiveFilter] = useState("All Patients");
  const [currentPage, setCurrentPage] = useState(1);

  const filters = ["All Patients", "My Patients", "Critical Care", "Post-op"];

  // Patient vitals table data
  const patientRows = [
    {
      initials: "JD", color: "bg-[#061E8A]", name: "John Doe", id: "#PT-88219",
      room: "Room 402-A", hr: 102, hrCritical: true, bp: "145/92", spo2: "94%", spo2Warn: true,
      status: "Critical", statusColor: "bg-red-100 text-red-700"
    },
    {
      initials: "MS", color: "bg-green-600", name: "Maria Santos", id: "#PT-90122",
      room: "Room 402-B", hr: 72, hrCritical: false, bp: "118/76", spo2: "98%", spo2Warn: false,
      status: "Stable", statusColor: "bg-gray-100 text-gray-700"
    },
    {
      initials: "RB", color: "bg-blue-500", name: "Robert Brown", id: "#PT-82231",
      room: "Room 405", hr: 85, hrCritical: false, bp: "130/85", spo2: "91%", spo2Warn: true,
      status: "Post-Op Observation", statusColor: "bg-blue-100 text-blue-700"
    },
    {
      initials: "EW", color: "bg-purple-500", name: "Elena White", id: "#PT-77110",
      room: "Room 410-C", hr: 68, hrCritical: false, bp: "110/70", spo2: "99%", spo2Warn: false,
      status: "Pending Discharge", statusColor: "bg-green-100 text-green-700"
    }
  ];

  // Staff cards
  const staffCards = [
    { name: "Dr. Alistair Lance", role: "Chief Medical Officer (On Duty)", image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=80&h=80&fit=crop" },
    { name: "Sarah Jenkins, RN", role: "Shift Lead • Floor 4", image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=80&h=80&fit=crop" }
  ];

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A]">Ward Management View</h1>
            <p className="text-sm text-gray-400 mt-1">Floor 4: Cardiology & Critical Care Unit</p>
          </div>
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition">
              <Printer size={16} /> Print Daily Round Report
            </button>
            <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition">
              <ArrowRightLeft size={16} /> Manage Patient Transfer
            </button>
          </div>
        </div>

        {/* ─── Top Row: 3 Stat Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Patient Count */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Users size={18} className="text-[#061E8A]" />
              </div>
              <span className="text-xs text-gray-400 font-semibold">Occupancy: 88%</span>
            </div>
            <div className="flex items-baseline gap-1 mt-3">
              <span className="text-3xl font-black text-[#041B83]">32</span>
              <span className="text-xl text-gray-400 font-bold">/ 36</span>
            </div>
            <p className="text-xs text-gray-400 font-semibold mt-1">Total Patient Count</p>
          </div>

          {/* Critical Care Alerts */}
          <div className="bg-white rounded-2xl border border-red-100 p-5 shadow-sm">
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center">
                <AlertTriangle size={18} className="text-[#C92A2A]" />
              </div>
              <span className="bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Urgent</span>
            </div>
            <p className="text-3xl font-black text-[#C92A2A] mt-3">05</p>
            <p className="text-xs text-[#C92A2A] font-semibold mt-1">Critical Care Alerts</p>
          </div>

          {/* Pending Discharges */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <LogOut size={18} className="text-[#061E8A]" />
              </div>
              <span className="text-xs text-gray-400 font-semibold">Today's Goal: 08</span>
            </div>
            <p className="text-3xl font-black text-[#041B83] mt-3">06</p>
            <p className="text-xs text-gray-400 font-semibold mt-1">Pending Discharges</p>
          </div>
        </div>

        {/* ─── Quick Filters ─── */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-500">Quick Filters:</span>
            {filters.map(f => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeFilter === f
                    ? "bg-[#061E8A] text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                } ${f === "Critical Care" && activeFilter !== f ? "flex items-center gap-1.5" : ""}`}
              >
                {f === "Critical Care" && <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />}
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 font-semibold">
            <span>Sort by:</span>
            <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold outline-none bg-white">
              <option>Room Number</option>
              <option>Patient Name</option>
              <option>Status</option>
            </select>
          </div>
        </div>

        {/* ─── Patient Vitals Table ─── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="py-3 px-6">Patient / ID</th>
                  <th className="py-3 px-6">Room</th>
                  <th className="py-3 px-6">Heart Rate (BPM)</th>
                  <th className="py-3 px-6">Blood Pressure</th>
                  <th className="py-3 px-6">SpO2 (%)</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {patientRows.map((p, i) => (
                  <tr key={i} className="hover:bg-gray-50/50 transition">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full ${p.color} flex items-center justify-center text-white text-xs font-bold`}>
                          {p.initials}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{p.name}</p>
                          <p className="text-[10px] text-gray-400">{p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600">{p.room}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5">
                        <Heart size={14} className={p.hrCritical ? "text-red-500 fill-red-500" : "text-gray-400"} />
                        <span className={`text-sm font-bold ${p.hrCritical ? 'text-red-600' : 'text-gray-700'}`}>{p.hr}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-700">{p.bp}</td>
                    <td className={`py-4 px-6 text-sm font-bold ${p.spo2Warn ? 'text-orange-500' : 'text-gray-700'}`}>{p.spo2}</td>
                    <td className="py-4 px-6">
                      <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${p.statusColor}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <button className="text-gray-400 hover:text-[#061E8A]"><Eye size={16} /></button>
                        <button className="text-gray-400 hover:text-gray-600"><MoreVertical size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex justify-between items-center px-6 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400 font-semibold">Showing 4 of 32 patients</p>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ChevronLeft size={14} className="text-gray-400" /></button>
              {[1, 2, 3].map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition ${
                    currentPage === page ? "bg-[#061E8A] text-white" : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50"><ChevronRight size={14} className="text-gray-400" /></button>
            </div>
          </div>
        </div>

        {/* ─── Bottom: Staffing + Shift Progress (8:4) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Ward Staffing & Assignments */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-base font-black text-gray-900 mb-4">Ward Staffing & Assignments</h2>
              <div className="grid grid-cols-2 gap-4">
                {staffCards.map((staff, i) => (
                  <div key={i} className="flex items-center gap-3 bg-[#F8FAFC] rounded-xl p-4 border border-gray-100">
                    <img src={staff.image} alt={staff.name} className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#061E8A]">{staff.name}</p>
                      <p className="text-[10px] text-gray-400 font-medium">{staff.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Shift Progress */}
          <div className="lg:col-span-4">
            <div className="bg-gradient-to-br from-[#061E8A] to-[#041B83] text-white rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-white/70">Shift Progress</h3>
              <p className="text-3xl font-black mt-1">04:22 Remaining</p>
              <p className="text-xs text-white/60 mt-2">Next handover: 07:00 PM</p>
              <button className="w-full mt-5 py-3 rounded-xl bg-white text-[#061E8A] text-xs font-bold shadow-md hover:bg-gray-100 active:scale-95 transition">
                Prepare Handover Notes
              </button>
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
