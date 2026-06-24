import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";
import { AlertTriangle, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

export default function NurseEmergencyBeds() {
  const [beds, setBeds] = useState([]);
  const [selectedBed, setSelectedBed] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  useEffect(() => { fetchBeds(); }, []);

  const fetchBeds = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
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
      const { API_BASE_URL, headers } = getApiConfig();
      const dbStatus = newStatus === "available" ? "Available" : newStatus === "occupied" ? "Occupied" : newStatus === "cleaning" ? "Cleaning" : "Reserved";
      await axios.put(`${API_BASE_URL}/api/nurse/beds/${id}/status`, { status: dbStatus }, { headers });
      setBeds(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      setSelectedBed(null);
    } catch (error) {
      console.error("Error updating bed status:", error);
      toast.error("Failed to update bed status!");
    }
  };

  const statusColors = {
    available: { bg: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50 border-emerald-200" },
    vacant: { bg: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50 border-emerald-200" },
    occupied: { bg: "bg-red-500", text: "text-red-600", light: "bg-red-50 border-red-200" },
    cleaning: { bg: "bg-amber-500", text: "text-amber-600", light: "bg-amber-50 border-amber-200" },
    reserved: { bg: "bg-blue-500", text: "text-blue-600", light: "bg-blue-50 border-blue-200" },
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-sans">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-[28px] font-bold text-[#061E8A]">Emergency Rooms</h1>
            <p className="text-sm text-gray-500 mt-1">Monitor emergency bed availability and update room statuses in real-time.</p>
          </div>
          <button onClick={fetchBeds} className="px-5 py-2.5 rounded-[10px] bg-[#061E8A] text-white text-sm font-semibold hover:bg-[#04155f] transition-colors shadow-sm flex items-center gap-2">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Rooms", value: summary.total, filter: "all", color: "text-[#061E8A]", bg: "bg-[#E8EDFF]" },
              { label: "Available", value: summary.available, filter: "available", color: "text-emerald-600", bg: "bg-emerald-50" },
              { label: "Occupied", value: summary.occupied, filter: "occupied", color: "text-red-600", bg: "bg-red-50" },
              { label: "Reserved", value: summary.reserved, filter: "reserved", color: "text-blue-600", bg: "bg-blue-50" },
            ].map((card) => (
              <button
                key={card.filter}
                onClick={() => handleCardClick(card.filter)}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200
                  ${activeFilter === card.filter
                    ? "border-[#061E8A] bg-[#F0F3FF] shadow-sm ring-1 ring-[#061E8A]/20"
                    : "border-gray-100 hover:border-gray-200 hover:shadow-sm"
                  }`}
              >
                <div className={`w-12 h-12 rounded-xl ${card.bg} ${card.color} flex items-center justify-center text-xl font-bold`}>
                  {card.value}
                </div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{card.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Bed Grid */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col" style={{ minHeight: 'calc(100vh - 420px)' }}>
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F5F8FF]">
            <span className="font-bold text-[#061E8A] text-sm">
              {activeFilter === "all" ? "All Emergency Rooms" : `Filtered: ${activeFilter}`}
            </span>
            <span className="text-[10px] text-gray-400 font-bold bg-white px-3 py-1 rounded-full border border-gray-100">
              {filteredBeds.length} rooms
            </span>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Loading rooms...</p>
            </div>
          ) : (
            <div className="overflow-auto flex-1 p-6">
              <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                {filteredBeds.map((bed) => (
                  <button
                    key={bed.id}
                    onClick={() => setSelectedBed(bed)}
                    className="border border-gray-100 rounded-xl overflow-hidden cursor-pointer hover:border-[#061E8A] hover:shadow-md transition-all bg-white group"
                  >
                    <div className={`${statusColors[bed.status]?.bg || 'bg-gray-400'} text-white px-2 py-2.5 text-center font-bold text-xs`}>
                      {bed.bedId}
                    </div>
                    <div className="py-2.5 text-center">
                      <span className={`text-[10px] font-bold capitalize ${statusColors[bed.status]?.text || 'text-gray-400'}`}>{bed.status}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Modal */}
        <Modal
          isOpen={!!selectedBed}
          title={`Room — ${selectedBed?.bedId}`}
          onClose={() => setSelectedBed(null)}
        >
          {selectedBed && (
            <div className="space-y-5 p-1">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Current Status</span>
                <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold capitalize text-white ${statusColors[selectedBed.status]?.bg || 'bg-gray-400'}`}>
                  {selectedBed.status}
                </span>
              </div>

              {selectedBed.patient && (
                <div className="bg-[#FAFBFF] rounded-xl p-4 space-y-2 border border-gray-100">
                  <div className="text-xs flex justify-between"><span className="text-gray-500">Patient</span><b className="text-gray-900">{selectedBed.patient}</b></div>
                  {selectedBed.admission && <div className="text-xs flex justify-between"><span className="text-gray-500">Admission</span><b className="text-gray-900">{selectedBed.admission}</b></div>}
                </div>
              )}

              <div>
                <div className="font-bold text-gray-800 mb-3 text-xs uppercase tracking-wider">Update Status</div>
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => updateBedStatus(selectedBed.id, "occupied")} className="bg-red-50 text-red-600 border border-red-200 py-2.5 rounded-xl text-xs font-bold hover:bg-red-100 transition">Occupied</button>
                  <button onClick={() => updateBedStatus(selectedBed.id, "available")} className="bg-emerald-50 text-emerald-600 border border-emerald-200 py-2.5 rounded-xl text-xs font-bold hover:bg-emerald-100 transition">Available</button>
                  <button onClick={() => updateBedStatus(selectedBed.id, "cleaning")} className="bg-amber-50 text-amber-600 border border-amber-200 py-2.5 rounded-xl text-xs font-bold hover:bg-amber-100 transition">Cleaning</button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </NurseLayout>
  );
}
