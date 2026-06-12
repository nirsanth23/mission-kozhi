import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  BedDouble, CheckCircle2, LogOut, AlertTriangle,
  ZoomIn, ZoomOut, UserPlus, ArrowRightLeft, Wrench,
  Eye
} from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseBedWard() {
  const navigate = useNavigate();

  const [beds, setBeds] = useState([]);
  const [inpatients, setInpatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [zoomScale, setZoomScale] = useState(1);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const [bedsRes, inpatientsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers }),
        axios.get(`${API_BASE_URL}/api/inpatient`, { headers })
      ]);
      setBeds(bedsRes.data);
      setInpatients(inpatientsRes.data.filter(p => p.status !== "DISCHARGED"));
    } catch (error) {
      console.error("Failed to fetch bed ward data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Bed grid data — mapped dynamically from database beds
  const bedData = useMemo(() => {
    return beds.map(b => {
      const isOccupied = (b.status || "").toLowerCase() === "occupied";
      const isUrgent = (b.status || "").toLowerCase() === "urgent" || (b.status || "").toLowerCase() === "critical";
      const isAvailable = (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant";
      const isDischarging = (b.status || "").toLowerCase() === "retained" || (b.status || "").toLowerCase() === "pending discharge" || (b.status || "").toLowerCase() === "reserved";
      
      let status = "available";
      if (isOccupied) status = "occupied";
      else if (isUrgent) status = "urgent";
      else if (isDischarging) status = "discharging";

      let detail = null;
      if (isUrgent) detail = "URGENT ACTION";
      else if (isDischarging) detail = "DISCHARGE PROC.";
      else if (isOccupied) detail = b.diagnosis || null;

      return {
        id: b.wardUnit + "-" + b.bedNumber,
        patient: b.patientName || null,
        status,
        detail,
        icon: isUrgent ? "alert" : isDischarging ? "exit" : "bed"
      };
    });
  }, [beds]);

  // Dynamic statistics computation
  const stats = useMemo(() => {
    const total = beds.length;
    if (total === 0) return { pct: "0%", total: 0, occupied: 0, available: 0, discharging: 0, urgent: 0 };
    const occupied = beds.filter(b => (b.status || "").toLowerCase() === "occupied").length;
    const urgent = beds.filter(b => (b.status || "").toLowerCase() === "urgent" || (b.status || "").toLowerCase() === "critical").length;
    const available = beds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;
    const discharging = total - occupied - urgent - available;
    const pct = Math.round(((occupied + urgent) / total) * 100) + "%";
    return { pct, total, occupied: occupied + urgent, available, discharging, urgent };
  }, [beds]);

  // Recent transitions derived from inpatients admissions
  const transitions = useMemo(() => {
    const sorted = [...inpatients].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted.slice(0, 3).map(p => ({
      type: "admission",
      icon: "user-plus",
      color: "bg-blue-100 text-blue-700",
      title: `Admission: Bed ${p.room}`,
      desc: `Patient ${p.patientName} admitted by ${p.doctorName || "Attending Doctor"}`,
      time: p.admissionDate || "Recently"
    }));
  }, [inpatients]);

  // Staff assignment overview derived dynamically
  const staffAssignments = useMemo(() => {
    return inpatients.map(p => {
      return {
        bed: p.room,
        patient: p.patientName,
        nurse: "Nurse Anjali",
        nurseInitials: "NA",
        nurseColor: "bg-blue-500",
        doctor: p.doctorName || "Dr. Sarah Thompson",
        lastRounds: "Today"
      };
    });
  }, [inpatients]);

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

  const handleZoomIn = () => {
    setZoomScale(prev => Math.min(prev + 0.1, 1.6));
  };

  const handleZoomOut = () => {
    setZoomScale(prev => Math.max(prev - 0.1, 0.6));
  };

  const handleViewHistory = () => {
    if (transitions.length === 0) {
      alert("📋 Bed Management History:\nNo transitions logged recently.");
      return;
    }
    const log = transitions.map(t => `• ${t.title}\n  ${t.desc} (${t.time})`).join("\n\n");
    alert(`📋 Bed Management History Log:\n\n${log}`);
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
              <span className="text-3xl font-black text-[#041B83]">{stats.pct}</span>
              <span className="text-xs text-gray-400 font-semibold">{stats.occupied}/{stats.total} Beds</span>
            </div>
          </div>

          {/* Available Beds */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <CheckCircle2 size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Available Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.available}</p>
          </div>

          {/* Pending Discharge */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <LogOut size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending Discharge</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.discharging}</p>
          </div>

          {/* High Alert Beds */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center mb-3">
              <AlertTriangle size={18} className="text-[#C92A2A]" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">High Alert Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.urgent}</p>
          </div>
        </div>

        {/* ─── Middle: Ward Layout + Transitions (8:4) ─── */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <p className="text-[#061E8A] font-semibold animate-pulse">Syncing with Central Registry...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Ward Layout */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <h2 className="text-base font-black text-gray-900">Interactive Ward Layout</h2>
                  <div className="flex gap-2">
                    <button onClick={handleZoomIn} className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 active:scale-90 transition"><ZoomIn size={14} className="text-gray-500" /></button>
                    <button onClick={handleZoomOut} className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 active:scale-90 transition"><ZoomOut size={14} className="text-gray-500" /></button>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-4">Ward 4C - Intensive Care Unit • Zoom: {Math.round(zoomScale * 100)}%</p>

                {/* Legend */}
                <div className="flex gap-5 mb-4 text-[10px] font-semibold text-gray-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#3B5BDB]" /> Occupied</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Available</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Discharging</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C92A2A]" /> Urgent</span>
                </div>

                {/* Bed Grid */}
                <div 
                  className="grid grid-cols-3 gap-3 transition-transform duration-200 ease-out"
                  style={{ transform: `scale(${zoomScale})`, transformOrigin: "top left" }}
                >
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
                  <button onClick={handleViewHistory} className="text-xs font-bold text-[#061E8A] hover:underline">View History</button>
                </div>

                <div className="px-5 py-4 space-y-4">
                  {transitions.length === 0 ? (
                    <p className="text-xs text-gray-400 italic text-center py-6">No recent transitions</p>
                  ) : (
                    transitions.map((t, i) => (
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
                    ))
                  )}
                </div>

                <div className="px-5 pb-4">
                  <button 
                    onClick={() => navigate("/nurse/admissions")}
                    className="w-full py-3 rounded-xl bg-[#061E8A] text-white text-xs font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition flex items-center justify-center gap-2"
                  >
                    <UserPlus size={14} /> Add New Admission
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Bottom: Staff Assignment Overview ─── */}
        {!loading && (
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
                  {staffAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-xs text-gray-400 italic">No staff assignments configured</td>
                    </tr>
                  ) : (
                    staffAssignments.map((row, i) => (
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
