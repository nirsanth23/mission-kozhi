import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Plus, RefreshCw, History, CheckCircle, Users } from "lucide-react";
import { getWardContextPatients, updatePatientVitalsStatus } from "../../../services/nurseService";
import { useNurseProfile } from "../context/NurseProfileContext";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { customSwal } from "../../../utils/customSwal";

export default function NurseVitals() {
  const { nurseContext } = useNurseProfile();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') return; 
    fetchVitals(); 
  }, []);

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
      customSwal.fire({ title: 'Error', text: "Failed to update status on server.", icon: 'error' });
    }
  }

  const statusConfig = {
    stable: { label: "Stable", bg: "bg-emerald-500", ring: "ring-emerald-200" },
    critical: { label: "Critical", bg: "bg-rose-500", ring: "ring-rose-200" },
    not_assessed: { label: "Not Assessed", bg: "bg-slate-500", ring: "ring-slate-200" },
    unclassified: { label: "Status Not Set", bg: "bg-slate-400", ring: "ring-slate-200" }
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
    { label: "Total Patients", filter: "all", value: rows.length, icon: Users, color: "text-[#061E8A]", bg: "bg-blue-50", border: filter === "all" ? "border-[#061E8A] ring-1 ring-[#061E8A]" : "border-slate-200" },
    { label: "Critical", filter: "critical", value: rows.filter(r => r.status === "critical").length, icon: Activity, color: "text-rose-600", bg: "bg-rose-50", border: filter === "critical" ? "border-rose-500 ring-1 ring-rose-500" : "border-slate-200" },
    { label: "Recorded Today", filter: "recorded_today", value: recordedTodayCount, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", border: filter === "recorded_today" ? "border-emerald-500 ring-1 ring-emerald-500" : "border-slate-200" }
  ];

  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { 
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <NursePageHeader title="Vitals & Monitoring" subtitle="Monitor patient vitals" />
          <NurseDutyBlock />
        </div>
      </NurseLayout>
    ); 
  }

  const filteredRows = rows.filter(r => {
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
  });

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <NursePageHeader 
          title="Vitals & Monitoring"
          subtitle="Monitor patient vitals, update clinical statuses, and add new vital entries."
          action={
            <div className="flex gap-3">
              <button 
                onClick={() => navigate("/nurse/beds")} 
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm"
              >
                ← Back to Bed Management
              </button>
              <button
                onClick={fetchVitals}
                className="px-5 py-2 rounded-xl bg-[#061E8A] text-white text-sm font-semibold hover:bg-[#04155f] transition-colors shadow-sm flex items-center gap-2"
              >
                <RefreshCw size={16} /> Refresh
              </button>
            </div>
          }
        />

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map(card => {
            const Icon = card.icon;
            return (
              <button 
                key={card.label} 
                onClick={() => setFilter(card.filter)}
                className={`bg-white rounded-2xl border ${card.border} p-6 flex items-center gap-4 hover:shadow-md transition-all text-left w-full shadow-sm`}
              >
                <div className={`w-14 h-14 rounded-2xl ${card.bg} ${card.color} flex items-center justify-center shrink-0`}>
                  <Icon size={24} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{card.label}</h3>
                  <p className="text-3xl font-black text-slate-900 leading-none">{card.value}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Patient ID</th>
                  <th className="px-6 py-4">Patient Name</th>
                  <th className="px-6 py-4">Assigned Shift</th>
                  <th className="px-6 py-4">Ward / Room</th>
                  <th className="px-6 py-4">Last Vitals</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>

              {loading ? (
                <tbody>
                  <tr>
                    <td colSpan={7} className="py-16">
                      <div className="flex flex-col items-center justify-center">
                        <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
                        <p className="text-sm font-semibold text-slate-500">Loading patients...</p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              ) : rows.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={7} className="py-12">
                      <NurseEmptyState icon={Users} title="No Patients" description="No patients currently assigned to your caseload." />
                    </td>
                  </tr>
                </tbody>
              ) : filteredRows.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={7} className="py-12">
                      <NurseEmptyState icon={Activity} title="No matches" description="No patients match the selected filter." />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                  {filteredRows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-slate-900">{r.id}</td>
                      <td className="px-6 py-4 font-bold text-[#061E8A]">{r.name}</td>
                      <td className="px-6 py-4 text-slate-600">{r.shift}</td>
                      <td className="px-6 py-4 text-slate-600">{r.wardBed}</td>
                      <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{r.last}</td>
                      
                      {/* Status Dropdown */}
                      <td className="px-6 py-4 relative text-center">
                        <button
                          onClick={(e) => { e.stopPropagation(); setOpenDropdownId(openDropdownId === r.id ? null : r.id); }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize w-full text-white shadow-sm transition-all ${statusConfig[r.status]?.bg}`}
                        >
                          {statusConfig[r.status]?.label || r.status}
                        </button>

                        {openDropdownId === r.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setOpenDropdownId(null)} />
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-[140px] mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-30 overflow-hidden flex flex-col">
                              {["stable", "critical"].map(s => (
                                <button
                                  key={s}
                                  onClick={() => { changeStatus(r.id, s === "stable" ? "Stable" : "Critical"); setOpenDropdownId(null); }}
                                  className="px-4 py-3 text-xs font-bold text-left hover:bg-slate-50 capitalize text-slate-700 transition flex items-center gap-2 border-b border-slate-100 last:border-0"
                                >
                                  <span className={`w-2.5 h-2.5 rounded-full ${statusConfig[s]?.bg}`}></span>
                                  {statusConfig[s]?.label}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 flex gap-2 justify-center">
                        <button
                          onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                        >
                          <History size={14} /> History
                        </button>
                        <button
                          onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-[#061E8A] text-white hover:bg-[#04155f] transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                        >
                          <Plus size={14} /> Record
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
