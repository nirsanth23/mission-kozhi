import { useState, useMemo, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";

export default function NurseEmergencyBeds() {
  const [beds, setBeds] = useState([]);

  // WHY: We fetch all beds to give the nurse a complete overview of the emergency unit's capacity at a glance.
  const fetchBeds = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      const mappedBeds = response.data.map(b => ({
        id: b.id,
        bedId: `${b.wardUnit}-${b.bedNumber}`,
        status: (b.status || "Available").toLowerCase(),
        patient: b.patientName || null,
        nurse: null,
        admission: null,
      }));
      setBeds(mappedBeds);
    } catch (error) {
      console.error("Error fetching emergency beds:", error);
    }
  };

  useEffect(() => {
    fetchBeds();
  }, []);

  const [selectedBed, setSelectedBed] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");

  const summary = useMemo(() => ({
    total: beds.length,
    available: beds.filter(b => b.status === "available").length,
    occupied: beds.filter(b => b.status === "occupied").length,
    reserved: beds.filter(b => b.status === "reserved").length,
  }), [beds]);

  const handleCardClick = (filterType) => {
    if (filterType === "all" || activeFilter === filterType) {
      setActiveFilter("all");
    } else {
      setActiveFilter(filterType);
    }
  };

  const filteredBeds = useMemo(() => {
    if (activeFilter === "all") return beds;
    return beds.filter(b => b.status === activeFilter);
  }, [beds, activeFilter]);

  const updateBedStatus = async (id, newStatus) => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      // WHY: Updating status to "Cleaning" or "Available" immediately informs the reception and doctors that a room is ready.
      const dbStatus = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);
      await axios.put(`${API_BASE_URL}/api/nurse/beds/${id}/status`, { status: dbStatus }, { headers });

      setBeds(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
      setSelectedBed(null);
    } catch (error) {
      console.error("Error updating bed status:", error);
      alert("Failed to update bed status!");
    }
  };

  function statusPillClass(status) {
    const base = "px-3 py-1 rounded-full text-[12px] font-medium capitalize text-white";
    switch (status) {
      case "available": return `${base} bg-[#2EB67D]`;
      case "occupied": return `${base} bg-[#D73F3F]`;
      case "cleaning": return `${base} bg-[#E4A812]`;
      case "reserved": return `${base} bg-[#2D6CDF]`;
      default: return `${base} bg-gray-400`;
    }
  }

  return (
    <NurseLayout title="Emergency Rooms">

      {/* Compact Summary Row */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Rooms", value: summary.total, filter: "all", color: "text-labBlue", bg: "bg-blue-50" },
            { label: "Available", value: summary.available, filter: "available", color: "text-[#2EB67D]", bg: "bg-green-50" },
            { label: "Occupied", value: summary.occupied, filter: "occupied", color: "text-[#D73F3F]", bg: "bg-red-50" },
            { label: "Reserved", value: summary.reserved, filter: "reserved", color: "text-[#2D6CDF]", bg: "bg-blue-50" },
          ].map((card) => (
            <button
              key={card.filter}
              onClick={() => handleCardClick(card.filter)}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200
                ${activeFilter === card.filter
                  ? "border-labBlue bg-blue-50/30 shadow-sm ring-1 ring-labBlue/30"
                  : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                }`}
            >
              <div className={`w-10 h-10 rounded-lg ${card.bg} ${card.color} flex items-center justify-center text-lg font-bold`}>
                {card.value}
              </div>
              <div className="text-left">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Bed Grid Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-300px)]">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <div className="font-[Poppins] font-semibold text-[16px] text-gray-800">
            {activeFilter === "all" ? "All Emergency Rooms" : `Filtered: ${activeFilter}`}
          </div>
          <span className="text-xs text-gray-400 font-medium bg-gray-100 px-3 py-1 rounded-full">
            {filteredBeds.length} rooms
          </span>
        </div>

        <div className="overflow-auto flex-1 custom-scrollbar p-6">
          <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {filteredBeds.map((bed) => (
              <button
                key={bed.id}
                onClick={() => setSelectedBed(bed)}
                className="border border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-labBlue hover:shadow-md transition-all bg-white group"
              >
                <div className={`${getStatusBg(bed.status)} text-white px-2 py-2 text-center font-bold text-xs`}>
                  {bed.bedId}
                </div>
                <div className="py-2 text-center">
                  <span className={`text-xs font-medium capitalize ${getStatusText(bed.status)}`}>{bed.status}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Action Modal */}
      <Modal
        isOpen={!!selectedBed}
        title={`Room — ${selectedBed?.bedId}`}
        onClose={() => setSelectedBed(null)}
      >
        {selectedBed && (
          <div className="space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
              <span className="text-sm font-medium text-gray-500">Current Status</span>
              <span className={statusPillClass(selectedBed.status)}>{selectedBed.status}</span>
            </div>

            {selectedBed.patient && (
              <div className="bg-gray-50 rounded-xl p-4 space-y-2 border border-gray-100">
                <div className="text-sm flex justify-between"><span className="text-gray-500">Patient</span><b className="text-gray-900">{selectedBed.patient}</b></div>
                <div className="text-sm flex justify-between"><span className="text-gray-500">Nurse</span><b className="text-gray-900">{selectedBed.nurse}</b></div>
                <div className="text-sm flex justify-between"><span className="text-gray-500">Admission</span><b className="text-gray-900">{selectedBed.admission}</b></div>
              </div>
            )}

            <div>
              <div className="font-semibold text-gray-800 mb-3 text-sm">Update Status</div>
              <div className="grid grid-cols-3 gap-3">
                <button onClick={() => updateBedStatus(selectedBed.id, "occupied")} className="bg-red-50 text-red-600 border border-red-200 py-2.5 rounded-xl text-xs font-bold hover:bg-red-100 active:scale-95 transition">Occupied</button>
                <button onClick={() => updateBedStatus(selectedBed.id, "available")} className="bg-green-50 text-green-600 border border-green-200 py-2.5 rounded-xl text-xs font-bold hover:bg-green-100 active:scale-95 transition">Available</button>
                <button onClick={() => updateBedStatus(selectedBed.id, "cleaning")} className="bg-orange-50 text-orange-600 border border-orange-200 py-2.5 rounded-xl text-xs font-bold hover:bg-orange-100 active:scale-95 transition">Cleaning</button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}

function getStatusBg(status) {
  switch (status) {
    case "available": return "bg-[#2EB67D]";
    case "occupied": return "bg-[#D73F3F]";
    case "cleaning": return "bg-[#E4A812]";
    case "reserved": return "bg-[#2D6CDF]";
    default: return "bg-gray-400";
  }
}

function getStatusText(status) {
  switch (status) {
    case "available": return "text-[#2EB67D]";
    case "occupied": return "text-[#D73F3F]";
    case "cleaning": return "text-[#E4A812]";
    case "reserved": return "text-[#2D6CDF]";
    default: return "text-gray-400";
  }
}
