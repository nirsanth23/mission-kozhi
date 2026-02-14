import { useState, useMemo } from "react";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";

export default function NurseEmergencyBeds() {
  const [beds, setBeds] = useState([
    { id: "G-24-101", status: "available" },
    { id: "G-24-102", status: "occupied", patient: "Jane Doe", nurse: "Dr A Sharma", admission: "2024-03-08" },
    { id: "G-24-103", status: "occupied", patient: "Antony", nurse: "Dr Thirumaran", admission: "2024-03-10" },
    { id: "G-24-104", status: "occupied", patient: "Mark", nurse: "Dr A Sharma", admission: "2024-03-12" },
    { id: "G-24-105", status: "reserved" },
    { id: "G-24-106", status: "cleaning" },
    // Generating 44 more available beds to reach the "45" count seen in Figma
    ...Array.from({ length: 44 }, (_, i) => ({ id: `EXT-${107 + i}`, status: "available" }))
  ]);

  const [selectedBed, setSelectedBed] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all"); 

  // --- Logic: Calculation for the 4 Cards ---
  const summary = useMemo(() => ({
    total: beds.length,
    available: beds.filter(b => b.status === "available").length,
    occupied: beds.filter(b => b.status === "occupied").length,
    reserved: beds.filter(b => b.status === "reserved").length,
  }), [beds]);

  // --- Logic: Multi-Card Toggle System ---
  const handleCardClick = (filterType) => {
    // If user clicks the 'Emergency Beds' card, or clicks an already active filter, reset to all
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

  const updateBedStatus = (id, newStatus) => {
    setBeds(prev => prev.map(b => b.id === id ? { ...b, status: newStatus } : b));
    setSelectedBed(null);
  };

  return (
    <NurseLayout title="Emergency Beds">
      
      {/* 4 Clickable Summary Cards */}
      <div className="bg-white rounded-2xl border shadow-sm p-8 mb-8">
        <h3 className="text-xl font-bold mb-6">Emergency Bed Summary</h3>
        
        <div className="grid grid-cols-4 gap-6">
          {/* Card 1: Emergency Beds (The Reset Card) */}
          <StatBox 
            label="Emergency Beds" 
            value={summary.total} 
            icon="🛌" 
            iconBg="bg-blue-50"
            active={activeFilter === "all"}
            onClick={() => handleCardClick("all")}
          />
          {/* Card 2: Available */}
          <StatBox 
            label="Available Emergency Beds" 
            value={summary.available} 
            icon="✔️" 
            iconBg="bg-purple-50"
            iconColor="text-purple-600"
            active={activeFilter === "available"}
            onClick={() => handleCardClick("available")}
          />
          {/* Card 3: Occupied */}
          <StatBox 
            label="Occupied Emergency Beds" 
            value={summary.occupied} 
            icon="➕" 
            iconBg="bg-indigo-50"
            iconColor="text-indigo-600"
            active={activeFilter === "occupied"}
            onClick={() => handleCardClick("occupied")}
          />
          {/* Card 4: Reserved */}
          <StatBox 
            label="Reserved Emergency Beds" 
            value={summary.reserved} 
            icon="🕒" 
            iconBg="bg-gray-50"
            active={activeFilter === "reserved"}
            onClick={() => handleCardClick("reserved")}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm p-8">
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold uppercase tracking-tight">
                {activeFilter === 'all' ? 'All Emergency Beds' : `Filtering: ${activeFilter} Beds`}
            </h3>
            <span className="text-xs text-gray-400 font-medium">
                Showing {filteredBeds.length} items
            </span>
        </div>

        {/* Grid View with Scrollable Area */}
        <div className="grid grid-cols-4 gap-6 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {filteredBeds.map((bed) => (
            <div 
              key={bed.id} 
              onClick={() => setSelectedBed(bed)}
              className="border-2 border-gray-50 rounded-2xl overflow-hidden cursor-pointer hover:border-[#53B4E4] transition-all bg-white"
            >
              <div className={`${getStatusColor(bed.status)} text-white p-3 text-center font-bold`}>
                {bed.id}
              </div>
              <div className="p-5 text-center">
                <p className="capitalize font-extrabold text-[#1D242E]">{bed.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Modal */}
      <Modal 
        open={!!selectedBed} 
        title={`Bed Management — ${selectedBed?.id}`} 
        onClose={() => setSelectedBed(null)}
      >
        {selectedBed && (
          <div className="space-y-6">
            <div className="bg-[#F8FAFC] p-5 rounded-2xl flex justify-between items-center border">
              <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Status</span>
              <span className={`font-black uppercase text-sm ${getTextColor(selectedBed.status)}`}>{selectedBed.status}</span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button onClick={() => updateBedStatus(selectedBed.id, "occupied")} className="bg-[#EB3B3B] text-white py-3.5 rounded-xl font-bold shadow-sm hover:opacity-90 active:scale-95 transition">Make as Occupied</button>
              <button onClick={() => updateBedStatus(selectedBed.id, "available")} className="bg-[#27AE60] text-white py-3.5 rounded-xl font-bold shadow-sm hover:opacity-90 active:scale-95 transition">Make as Available</button>
              <button onClick={() => updateBedStatus(selectedBed.id, "cleaning")} className="bg-[#E89C1D] text-white py-3.5 rounded-xl font-bold shadow-sm hover:opacity-90 active:scale-95 transition">Make as Cleaning</button>
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}

// --- Polished Helper Components ---

function StatBox({ label, value, icon, iconBg, iconColor = "text-blue-600", active, onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`border-2 rounded-2xl p-6 flex items-center gap-5 cursor-pointer transition-all duration-300
        ${active ? "border-[#53B4E4] bg-blue-50/20 shadow-lg -translate-y-1" : "border-transparent shadow-sm bg-white hover:border-gray-100"}`}
    >
      <div className={`${iconBg} ${iconColor} w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-inner`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-1">{label}</p>
        <p className="text-4xl font-black text-[#1D242E] leading-none">{value}</p>
      </div>
    </div>
  );
}

function getStatusColor(status) {
  switch (status) {
    case "available": return "bg-[#27AE60]";
    case "occupied": return "bg-[#EB3B3B]";
    case "cleaning": return "bg-[#E89C1D]";
    case "reserved": return "bg-[#1E40AF]";
    default: return "bg-gray-400";
  }
}

function getTextColor(status) {
    switch (status) {
      case "available": return "text-[#27AE60]";
      case "occupied": return "text-[#EB3B3B]";
      case "cleaning": return "text-[#E89C1D]";
      default: return "text-gray-400";
    }
}