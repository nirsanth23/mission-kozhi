import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Eye, Plus, ChevronDown, RefreshCw } from "lucide-react";
import { getNursePatients, updatePatientVitalsStatus } from "../../../services/nurseService";
import toast from "react-hot-toast";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseVitals() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const getNurseId = () => {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    return session?.username || '';
  };

  useEffect(() => { fetchVitals(); }, []);

  const fetchVitals = async () => {
    setLoading(true);
    try {
      const nurseId = getNurseId();
      const response = await getNursePatients(nurseId);
      const mappedData = response.data.map(p => {
        let mappedStatus = "normal";
        if (p.status?.toLowerCase() === "critical") mappedStatus = "critical";
        else if (p.status?.toLowerCase() === "missed" || p.status === "") mappedStatus = "missed";
        return {
          id: p.patientId || p.id?.toString(),
          name: p.patientName || "Unknown",
          shift: p.shiftLabel || "General",
          wardBed: `${p.room || '-'} / ${p.bed || '-'}`,
          last: p.lastVitalsTime ? new Date(p.lastVitalsTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "No records",
          status: mappedStatus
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
    normal: { label: "Normal", bg: "bg-emerald-500", ring: "ring-emerald-200" },
    critical: { label: "Critical", bg: "bg-red-500", ring: "ring-red-200" },
    missed: { label: "Missed", bg: "bg-amber-500", ring: "ring-amber-200" }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Vitals & Monitoring</h1>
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
          {[
            { label: "Total Patients", filter: "all", value: rows.length, color: "text-[#061E8A]", bg: "bg-[#E8EDFF]" },
            { label: "Critical", filter: "critical", value: rows.filter(r => r.status === "critical").length, color: "text-red-600", bg: "bg-red-50" },
            { label: "Missed Vitals", filter: "missed", value: rows.filter(r => r.status === "missed").length, color: "text-amber-600", bg: "bg-amber-50" }
          ].map(card => (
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
          <div className="bg-[#F5F8FF] px-6 py-4 grid grid-cols-[100px_1fr_140px_120px_170px_100px_140px] gap-4 text-[10px] font-black text-[#061E8A] uppercase tracking-widest items-center border-b border-gray-100">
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
              {rows.filter(r => filter === "all" || r.status === filter).length === 0 ? (
                <div className="py-16 text-center text-gray-400 font-semibold text-sm">
                  No patients match the selected filter.
                </div>
              ) : rows.filter(r => filter === "all" || r.status === filter).map((r) => (
                <div
                  key={r.id}
                  className="px-6 py-4 grid grid-cols-[100px_1fr_140px_120px_170px_100px_140px] gap-4 items-center border-b border-gray-50 last:border-0 hover:bg-[#FAFBFF] transition-colors text-sm relative"
                >
                  <div className="text-xs font-bold text-gray-500">{r.id}</div>
                  <div className="font-bold text-gray-900">{r.name}</div>
                  <div className="text-xs font-bold text-[#061E8A]">{r.shift}</div>
                  <div>
                    <span className="bg-[#F0F3FF] text-[#061E8A] px-2 py-1 rounded-lg text-[10px] font-bold border border-[#D6DEFF]">{r.wardBed}</span>
                  </div>
                  <div className="text-xs text-gray-500 font-medium">{r.last}</div>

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
                          {["normal", "critical", "missed"].map(s => (
                            <button
                              key={s}
                              onClick={() => { changeStatus(r.id, s); setOpenDropdownId(null); }}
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
                      className="px-3 py-1.5 rounded-lg text-[10px] font-bold border border-[#061E8A] text-[#061E8A] hover:bg-[#F0F3FF] transition-all flex items-center gap-1"
                    >
                      <Eye size={12} /> View
                    </button>
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-[#061E8A] text-white hover:bg-[#04155f] transition-all flex items-center gap-1"
                    >
                      <Plus size={12} /> Add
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
