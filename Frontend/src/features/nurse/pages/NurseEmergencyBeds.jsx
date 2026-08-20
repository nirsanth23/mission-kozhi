import React, { useState, useEffect, useMemo } from "react";
import nurseService, { getNurseBeds } from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { AlertTriangle, RefreshCw, BedDouble } from "lucide-react";
import { customSwal } from "../../../utils/customSwal";

export default function NurseEmergencyBeds() {
  const [beds, setBeds] = useState([]);
  const [selectedBed, setSelectedBed] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchBeds(); }, []);

  const fetchBeds = async () => {
    setLoading(true);
    try {
      const response = await getNurseBeds();
      const mappedBeds = response.data.map(b => ({
        id: b.id,
        bedId: `ER-${b.bedNumber}`,
        bedNumber: b.bedNumber,
        status: (b.status || "Available").toLowerCase(),
        patient: b.patientName || null,
        nurse: null,
        admission: b.admissionDate || null,
        wardUnit: b.wardUnit,
      }));
      setBeds(mappedBeds);
    } catch (error) {
      console.error("Error fetching emergency beds:", error);
    } finally {
      setLoading(false);
    }
  };

  const summary = useMemo(() => ({
    total: beds.length,
    available: beds.filter(b => b.status === "available" || b.status === "vacant").length,
    occupied: beds.filter(b => b.status === "occupied").length,
    reserved: beds.filter(b => b.status === "reserved").length,
  }), [beds]);

  const handleCardClick = (filterType) => {
    setActiveFilter(activeFilter === filterType ? "all" : filterType);
  };

  const filteredBeds = useMemo(() => {
    if (activeFilter === "all") return beds;
    if (activeFilter === "available") return beds.filter(b => b.status === "available" || b.status === "vacant");
    return beds.filter(b => b.status === activeFilter);
  }, [beds, activeFilter]);

  const updateBedStatus = async (id, newStatus) => {
    try {
      const dbStatus = newStatus === "available" ? "Available" : newStatus === "occupied" ? "Occupied" : newStatus === "cleaning" ? "Cleaning" : "Reserved";
      await nurseService.put(`/beds/${id}/status`, { status: dbStatus });
      setBeds(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      setSelectedBed(null);
      customSwal.fire({ title: 'Success', text: `Status updated to ${dbStatus}`, icon: 'success' });
    } catch (error) {
      console.error("Error updating bed status:", error);
      customSwal.fire({ title: 'Error', text: "Failed to update bed status!", icon: 'error' });
    }
  };

  const statusColors = {
    available: { bg: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50 border-emerald-200" },
    vacant: { bg: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50 border-emerald-200" },
    occupied: { bg: "bg-rose-500", text: "text-rose-600", light: "bg-rose-50 border-rose-200" },
    cleaning: { bg: "bg-amber-500", text: "text-amber-600", light: "bg-amber-50 border-amber-200" },
    reserved: { bg: "bg-blue-500", text: "text-blue-600", light: "bg-blue-50 border-blue-200" },
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Emergency Rooms"
          subtitle="Monitor emergency bed availability and update room statuses in real-time."
          action={
            <button onClick={fetchBeds} className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors shadow-sm flex items-center gap-2">
              <RefreshCw size={16} className="text-[#061E8A]" /> Refresh
            </button>
          }
        />

        {/* Summary Cards */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {[
              { label: "Total Rooms", value: summary.total, filter: "all", color: "text-[#061E8A]", bg: "bg-[#EAF6FF]", border: "border-[#061E8A]" },
              { label: "Available", value: summary.available, filter: "available", color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-600" },
              { label: "Occupied", value: summary.occupied, filter: "occupied", color: "text-rose-700", bg: "bg-rose-50", border: "border-rose-600" },
              { label: "Reserved", value: summary.reserved, filter: "reserved", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-600" },
            ].map((card) => (
              <button
                key={card.filter}
                onClick={() => handleCardClick(card.filter)}
                className={`flex items-center gap-4 p-5 rounded-2xl border transition-all duration-200
                  ${activeFilter === card.filter
                    ? `border-${card.border.split('-')[1]} bg-${card.bg.split('-')[1]} shadow-sm ring-1 ring-${card.border.split('-')[1]}`
                    : "border-slate-200 bg-white hover:bg-slate-50 hover:shadow-sm"
                  }`}
              >
                <div className={`w-12 h-12 rounded-xl ${card.bg} ${card.color} flex items-center justify-center text-xl font-black shadow-inner`}>
                  {card.value}
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{card.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Bed Grid */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col" style={{ minHeight: 'calc(100vh - 420px)' }}>
          <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
            <span className="font-bold text-[#061E8A] text-sm uppercase tracking-wider flex items-center gap-2">
              <BedDouble size={18} />
              {activeFilter === "all" ? "All Emergency Rooms" : `Filtered: ${activeFilter}`}
            </span>
            <span className="text-[10px] text-slate-500 font-bold bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-sm uppercase tracking-wider">
              {filteredBeds.length} rooms
            </span>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-4"></div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Loading rooms...</p>
            </div>
          ) : (
            <div className="overflow-auto flex-1 p-6">
              {filteredBeds.length === 0 ? (
                <div className="py-12">
                   <NurseEmptyState icon={BedDouble} title="No Rooms" description={`No rooms found for filter: ${activeFilter}`} />
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                  {filteredBeds.map((bed) => (
                    <button
                      key={bed.id}
                      onClick={() => setSelectedBed(bed)}
                      className="border border-slate-200 rounded-xl overflow-hidden cursor-pointer hover:border-[#061E8A] hover:shadow-md transition-all bg-white group flex flex-col"
                    >
                      <div className={`${statusColors[bed.status]?.bg || 'bg-slate-400'} text-white px-3 py-3 text-center font-bold text-sm w-full shadow-inner`}>
                        {bed.bedId}
                      </div>
                      <div className="py-3 text-center w-full bg-slate-50">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${statusColors[bed.status]?.text || 'text-slate-500'}`}>{bed.status}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Modal */}
        <Modal
          isOpen={!!selectedBed}
          title={<span className="font-bold flex items-center gap-2 uppercase tracking-wider text-sm"><BedDouble size={18}/> Room — {selectedBed?.bedId}</span>}
          onClose={() => setSelectedBed(null)}
        >
          {selectedBed && (
            <div className="space-y-6 p-2">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 bg-slate-50 p-4 rounded-xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Current Status</span>
                <span className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white shadow-sm ${statusColors[selectedBed.status]?.bg || 'bg-slate-400'}`}>
                  {selectedBed.status}
                </span>
              </div>

              {selectedBed.patient && (
                <div className="bg-[#EAF6FF] rounded-xl p-5 space-y-3 border border-blue-100 shadow-sm">
                  <div className="flex justify-between items-center"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Patient</span><b className="text-sm text-[#061E8A]">{selectedBed.patient}</b></div>
                  {selectedBed.admission && <div className="flex justify-between items-center pt-3 border-t border-blue-200/50"><span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Admission</span><b className="text-sm text-slate-700">{selectedBed.admission}</b></div>}
                </div>
              )}

              <div>
                <div className="font-bold text-slate-800 mb-4 text-xs uppercase tracking-wider flex items-center gap-2">
                   <AlertTriangle size={16} className="text-amber-500" /> Update Status
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => updateBedStatus(selectedBed.id, "occupied")} className="bg-rose-50 text-rose-700 border border-rose-200 py-3 rounded-xl text-xs font-bold hover:bg-rose-100 transition-colors shadow-sm uppercase tracking-wider">Occupied</button>
                  <button onClick={() => updateBedStatus(selectedBed.id, "available")} className="bg-emerald-50 text-emerald-700 border border-emerald-200 py-3 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors shadow-sm uppercase tracking-wider">Available</button>
                  <button onClick={() => updateBedStatus(selectedBed.id, "cleaning")} className="bg-amber-50 text-amber-700 border border-amber-200 py-3 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors shadow-sm uppercase tracking-wider">Cleaning</button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </NurseLayout>
  );
}
