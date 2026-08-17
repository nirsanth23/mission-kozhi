import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Eye, Plus, ChevronDown, RefreshCw, History } from "lucide-react";
import { getWardContextPatients, updatePatientVitalsStatus } from "../../../services/nurseService";
import toast from "react-hot-toast";
import { useNurseProfile } from "../context/NurseProfileContext";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";

export default function NurseVitals() {
  const { nurseContext } = useNurseProfile();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  useEffect(() => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') return; fetchVitals(); }, []);

  const fetchVitals = async () => {
    setLoading(true);
    try {
      const response = await getWardContextPatients();
      const mappedData = response.data.map(p => {
        let mappedStatus = "not_assessed";
        
        if (p.lastVitalsTime) {
          if (p.status?.toLowerCase() === "critical") {
            mappedStatus = "critical";
          } else if (p.status?.toLowerCase() === "stable" || p.status?.toLowerCase() === "normal") {
            mappedStatus = "stable";
          } else {
            mappedStatus = "unclassified";
          }
        }
        
        return {
          id: p.patientId || p.id?.toString(),
          name: p.patientName || "Unknown",
          shift: p.shiftLabel || "General",
          wardBed: `${p.room || '-'} / ${p.bed || '-'}`,
          last: p.lastVitalsTime ? new Date(p.lastVitalsTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "No records",
          status: mappedStatus,
          lastVitalsTime: p.lastVitalsTime // For Recorded Today KPI
        };
      });
      setRows(mappedData);
    } catch (error) {
      console.error("Error fetching vitals:", error);
    } finally {
      setLoading(false);
    }
  };

  async function changeStatus(id, newStatus) {
    try {
      await updatePatientVitalsStatus(id, { status: newStatus });
      setRows(prev => prev.map(r => (r.id === id ? { ...r, status: newStatus } : r)));
    } catch (error) {
      console.error("Error updating patient status:", error);
      toast.error("Failed to update status on server.");
    }
  }

  const statusConfig = {
    stable: { label: "Stable", bg: "bg-emerald-500", ring: "ring-emerald-200" },
    critical: { label: "Critical", bg: "bg-red-500", ring: "ring-red-200" },
    not_assessed: { label: "Not Assessed", bg: "bg-gray-500", ring: "ring-gray-200" },
    unclassified: { label: "Status Not Set", bg: "bg-gray-400", ring: "ring-gray-200" }
  };

  const recordedTodayCount = rows.filter(r => {
    if (!r.lastVitalsTime) return false;
    const vitalsDate = new Date(r.lastVitalsTime);
    if (isNaN(vitalsDate.getTime())) return false;
    const today = new Date();
    return vitalsDate.getDate() === today.getDate() &&
           vitalsDate.getMonth() === today.getMonth() &&
           vitalsDate.getFullYear() === today.getFullYear();
  }).length;

  const cards = [
    { label: "Total Patients", filter: "all", value: rows.length, color: "text-indigo-600", bg: "bg-indigo-50" },
    { label: "Critical", filter: "critical", value: rows.filter(r => r.status === "critical").length, color: "text-red-600", bg: "bg-red-50" },
    { label: "Recorded Today", filter: "recorded_today", value: recordedTodayCount, color: "text-blue-600", bg: "bg-blue-50" }
  ];
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { return <NurseLayout><div className="p-8 max-w-7xl mx-auto space-y-6"><NurseDutyBlock /></div></NurseLayout>; }



  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Vitals & Monitoring</h1>
            <p className="text-sm text-gray-500 mt-1">Monitor patient vitals, update clinical statuses, and add new vital entries.</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => navigate("/nurse/beds")} 
              className="px-4 py-2 rounded-xl border border-gray-250 text-gray-750 text-xs font-bold hover:bg-gray-50 transition"
            >
              ← Back to Bed Management
            </button>
            <button
              onClick={fetchVitals}
              className="px-5 py-2.5 rounded-[10px] bg-[#061E8A] text-white text-sm font-semibold hover:bg-[#04155f] transition-colors shadow-sm flex items-center gap-2"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-4">
          {cards.map(card => (
            <button 
              key={card.label} 
              onClick={() => setFilter(card.filter)}
              className={`bg-white rounded-2xl border ${filter === card.filter ? 'border-[#061E8A] ring-1 ring-[#061E8A] shadow-md' : 'border-gray-100 shadow-sm'} p-5 flex items-center gap-4 hover:shadow-md transition text-left w-full`}
            >
              <div className={`w-12 h-12 rounded-xl ${card.bg} ${card.color} flex items-center justify-center text-xl font-bold`}>
                {card.value}
              </div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{card.label}</p>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="bg-[#F5F8FF] px-6 py-4 grid grid-cols-[80px_1.5fr_120px_180px_150px_100px_220px] gap-4 text-[10px] font-black text-[#061E8A] uppercase tracking-widest items-center border-b border-gray-100">
            <div>Patient ID</div>
            <div>Patient Name</div>
            <div>Assigned Shift</div>
            <div>Ward / Bed</div>
            <div>Last Vitals</div>
            <div className="text-center">Status</div>
            <div className="text-center">Actions</div>
          </div>

          {/* Table Body */}
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Loading patients...</p>
            </div>
          ) : rows.length === 0 ? (
            <div className="py-16 text-center text-gray-400 font-semibold text-sm">
              No patients currently assigned to your caseload.
            </div>
          ) : (
            <div>
              {rows.filter(r => {
                if (filter === "all") return true;
                if (filter === "recorded_today") {
                  if (!r.lastVitalsTime) return false;
                  const vitalsDate = new Date(r.lastVitalsTime);
                  if (isNaN(vitalsDate.getTime())) return false;
                  const today = new Date();
                  return vitalsDate.getDate() === today.getDate() &&
                         vitalsDate.getMonth() === today.getMonth() &&
                         vitalsDate.getFullYear() === today.getFullYear();
                }
                return r.status === filter;
              }).length === 0 ? (
                <div className="py-16 text-center text-gray-400 font-semibold text-sm">
                  No patients match the selected filter.
                </div>
              ) : rows.filter(r => {
                if (filter === "all") return true;
                if (filter === "recorded_today") {
                  if (!r.lastVitalsTime) return false;
                  const vitalsDate = new Date(r.lastVitalsTime);
                  if (isNaN(vitalsDate.getTime())) return false;
                  const today = new Date();
                  return vitalsDate.getDate() === today.getDate() &&
                         vitalsDate.getMonth() === today.getMonth() &&
                         vitalsDate.getFullYear() === today.getFullYear();
                }
                return r.status === filter;
              }).map((r) => (
                <div
                  key={r.id}
                  className="px-6 py-4 grid grid-cols-[80px_1.5fr_120px_180px_150px_100px_220px] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition-colors text-sm relative"
                >
                  <div className="text-xs font-bold text-gray-500">{r.id}</div>
                  <div className="font-bold text-gray-900">{r.name}</div>
                  <div className="text-xs font-bold text-[#061E8A]">{r.shift}</div>
                  <div className="flex items-center overflow-hidden">
                    <span className="bg-[#F0F3FF] text-[#061E8A] px-2.5 py-1 rounded-md text-[10px] font-bold border border-[#D6DEFF] whitespace-nowrap overflow-hidden text-ellipsis max-w-full" title={r.wardBed}>
                      {r.wardBed}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 font-medium whitespace-nowrap">{r.last}</div>

                  {/* Status Dropdown */}
                  <div className="relative text-center">
                    <button
                      onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === r.id ? null : r.id); }}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold capitalize w-full text-white shadow-sm ring-2 transition-all ${statusConfig[r.status]?.bg} ${statusConfig[r.status]?.ring}`}
                    >
                      {statusConfig[r.status]?.label || r.status}
                    </button>

                    {openDropdownId === r.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setOpenDropdownId(null)} />
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-[120px] mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-30 overflow-hidden flex flex-col">
                          {["stable", "critical"].map(s => (
                            <button
                              key={s}
                              onClick={() => { changeStatus(r.id, s === "stable" ? "Stable" : "Critical"); setOpenDropdownId(null); }}
                              className="px-4 py-2.5 text-[11px] font-bold text-left hover:bg-gray-50 capitalize text-gray-700 transition flex items-center gap-2"
                            >
                              <span className={`w-2 h-2 rounded-full ${statusConfig[s]?.bg}`}></span>
                              {statusConfig[s]?.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="px-3 py-1.5 rounded-md text-xs font-bold border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-[#061E8A] hover:border-[#061E8A] transition-all flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                    >
                      <History size={14} /> History
                    </button>
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="px-3 py-1.5 rounded-md text-xs font-bold bg-[#061E8A] text-white hover:bg-[#04155f] transition-all flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                    >
                      <Plus size={14} /> Record
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </NurseLayout>
  );
}
