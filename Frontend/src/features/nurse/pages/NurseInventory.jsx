import { useState, useMemo, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseInventory() {
  const [medicines, setMedicines] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchMedicines();
  }, []);

  const fetchMedicines = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.get(`${API_BASE_URL}/api/nurse/inventory/medicines`, { headers });
      setMedicines(response.data);
    } catch (error) {
      console.error("Error fetching medicines:", error);
    }
  };

  const filteredMedicines = useMemo(() => {
    if (!searchTerm.trim()) return medicines;
    const term = searchTerm.toLowerCase();
    return medicines.filter(m =>
      (m.name || "").toLowerCase().includes(term) ||
      (m.group || "").toLowerCase().includes(term) ||
      (m.manufacturer || "").toLowerCase().includes(term)
    );
  }, [medicines, searchTerm]);

  const summary = useMemo(() => ({
    total: medicines.length,
    inStock: medicines.length,
    outOfStock: 0,
    lowStock: 0,
  }), [medicines]);

  function getStockBadge(med) {
    if (med.price) return <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-[#2EB67D] text-white">Available</span>;
    return <span className="px-3 py-1 rounded-full text-[12px] font-medium bg-gray-400 text-white">N/A</span>;
  }

  return (
    <NurseLayout title="Inventory Requests">

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total Medicines", value: summary.total, color: "text-labBlue", bg: "bg-blue-50" },
          { label: "In Stock", value: summary.inStock, color: "text-[#2EB67D]", bg: "bg-green-50" },
          { label: "Low Stock", value: summary.lowStock, color: "text-[#E4A812]", bg: "bg-yellow-50" },
          { label: "Out of Stock", value: summary.outOfStock, color: "text-[#D73F3F]", bg: "bg-red-50" },
        ].map((card, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4 shadow-sm"
          >
            <div className={`w-12 h-12 rounded-xl ${card.bg} ${card.color} flex items-center justify-center text-xl font-bold`}>
              {card.value}
            </div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-6">
        <div className="flex items-center gap-3">
          <span className="text-gray-400 text-lg">🔍</span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search medicines by name, generic name, or category..."
            className="flex-1 outline-none text-sm text-gray-700 placeholder-gray-400 bg-transparent"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm("")} className="text-gray-400 hover:text-gray-600 text-sm font-medium">
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-380px)]">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <div className="w-max min-w-full">
            {/* Header */}
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[200px_150px_150px_120px_100px_100px] gap-4 text-[#000] font-[Poppins] text-[14px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Medicine Name</div>
              <div>Group</div>
              <div>Manufacturer</div>
              <div>Dosage Form</div>
              <div className="text-center">Price</div>
              <div className="text-center">Status</div>
            </div>

            {/* Body */}
            <div>
              {filteredMedicines.length > 0 ? filteredMedicines.map((med) => (
                <div
                  key={med.id}
                  className="px-6 py-4 grid grid-cols-[200px_150px_150px_120px_100px_100px] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition-colors font-[Poppins] text-[14px]"
                >
                  <div className="font-semibold">{med.name || "N/A"}</div>
                  <div className="text-gray-500">{med.group || "N/A"}</div>
                  <div className="text-gray-500">{med.manufacturer || "N/A"}</div>
                  <div className="text-gray-500">{med.dosageForm || "N/A"}</div>
                  <div className="text-center font-medium">{med.price || "N/A"}</div>
                  <div className="text-center">{getStockBadge(med)}</div>
                </div>
              )) : (
                <div className="text-center py-16 text-gray-400 font-medium">
                  {searchTerm ? `No medicines found matching "${searchTerm}"` : "No medicines in inventory."}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}