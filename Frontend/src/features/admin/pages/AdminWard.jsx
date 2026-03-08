import React, { useState, useEffect } from "react";
import { Search, Plus, Move, BedDouble, Lock, Bookmark, X } from "lucide-react";
import { getAllBeds, createBed, updateBed, deleteBed } from "../../../services/adminService";

const wardUnits = [
  "Surgical Assessment Unit",
  "General Ward",
  "ICU",
  "Pediatric Ward",
  "Maternity Ward",
];

const statusConfig = {
  Occupied: { color: "#64748B", bgColor: "#F1F5F9", icon: "lock" },
  Available: { color: "#4FC3F7", bgColor: "#E0F7FA", icon: null },
  Reserved: { color: "#FFA726", bgColor: "#FFF3E0", icon: "bookmark" },
  Untidy: { color: "#AB47BC", bgColor: "#F3E5F5", icon: "broom" },
};

const fallbackBeds = [
  { id: 1, bedNumber: 11, patientName: "Mark", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 2, bedNumber: 12, patientName: null, status: "Untidy", wardUnit: "Surgical Assessment Unit" },
  { id: 3, bedNumber: 13, patientName: "Nisha", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 4, bedNumber: 14, patientName: "Ben", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 5, bedNumber: 15, patientName: "Krish", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 6, bedNumber: 16, patientName: "Charles", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 7, bedNumber: 17, patientName: "John", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 8, bedNumber: 18, patientName: "Rana", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 9, bedNumber: 19, patientName: null, status: "Untidy", wardUnit: "Surgical Assessment Unit" },
  { id: 10, bedNumber: 20, patientName: null, status: "Available", wardUnit: "Surgical Assessment Unit" },
  { id: 11, bedNumber: 21, patientName: null, status: "Untidy", wardUnit: "Surgical Assessment Unit" },
  { id: 12, bedNumber: 22, patientName: null, status: "Available", wardUnit: "Surgical Assessment Unit" },
  { id: 13, bedNumber: 30, patientName: "Mark", status: "Occupied", wardUnit: "Surgical Assessment Unit" },
  { id: 14, bedNumber: 30, patientName: "Mark", status: "Reserved", wardUnit: "Surgical Assessment Unit" },
  { id: 15, bedNumber: 30, patientName: null, status: "Available", wardUnit: "Surgical Assessment Unit" },
];

const AdminWard = () => {
  const [beds, setBeds] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("Surgical Assessment Unit");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [usingApi, setUsingApi] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    bedNumber: "",
    patientName: "",
    status: "Available",
    wardUnit: "Surgical Assessment Unit",
  });

  const fetchBeds = async () => {
    try {
      const response = await getAllBeds();
      if (response.data && response.data.length > 0) {
        setBeds(response.data);
        setUsingApi(true);
      } else {
        setBeds(fallbackBeds);
        setUsingApi(false);
      }
    } catch (error) {
      console.log("Backend not available, using static data");
      setBeds(fallbackBeds);
      setUsingApi(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeds();
  }, []);

  // Filter beds by selected unit and search
  const filteredBeds = beds.filter((bed) => {
    const matchesUnit = bed.wardUnit === selectedUnit;
    const matchesSearch =
      searchTerm === "" ||
      `Bed ${bed.bedNumber}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bed.patientName && bed.patientName.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesUnit && matchesSearch;
  });

  // Stats
  const stats = {
    total: filteredBeds.length,
    available: filteredBeds.filter((b) => b.status === "Available").length,
    occupied: filteredBeds.filter((b) => b.status === "Occupied").length,
    reserved: filteredBeds.filter((b) => b.status === "Reserved").length,
    untidy: filteredBeds.filter((b) => b.status === "Untidy").length,
  };

  // Recent beds (left sidebar — occupied/reserved)
  const recentBeds = beds
    .filter((b) => b.wardUnit === selectedUnit && (b.status === "Occupied" || b.status === "Reserved" || b.status === "Available"))
    .slice(0, 8);

  const handleAddBed = async (e) => {
    e.preventDefault();
    if (usingApi) {
      try {
        await createBed({ ...formData, bedNumber: parseInt(formData.bedNumber) });
        fetchBeds();
      } catch (error) {
        console.error("Failed to add bed:", error);
      }
    } else {
      const newBed = {
        id: Date.now(),
        bedNumber: parseInt(formData.bedNumber),
        patientName: formData.patientName || null,
        status: formData.status,
        wardUnit: formData.wardUnit,
      };
      setBeds([...beds, newBed]);
    }
    setShowAddModal(false);
    setFormData({ bedNumber: "", patientName: "", status: "Available", wardUnit: selectedUnit });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "Occupied":
        return <Lock size={14} className="text-[#64748B]" />;
      case "Reserved":
        return <Bookmark size={14} className="text-[#FFA726]" />;
      case "Untidy":
        return (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#AB47BC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21l3-3m0 0l4-4m-4 4l-4-4m4 4l4 4" />
            <path d="M21 3l-8 8" />
          </svg>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[14px] text-gray-500">Loading ward data...</div>
      </div>
    );
  }

  return (
    <div className="flex gap-4 h-full">
      {/* Left Sidebar — Recent Beds */}
      <div className="w-64 flex-shrink-0">
        {/* Search */}
        <div className="relative mb-4">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search for Bed or Patient.."
            className="w-full pl-4 pr-10 py-2.5 border border-gray-300 rounded-[10px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent bg-white"
          />
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>

        <h3 className="text-[16px] font-semibold text-gray-900 mb-3">Recent Beds</h3>

        <div className="space-y-2">
          {recentBeds.map((bed) => (
            <div
              key={bed.id}
              className="bg-white rounded-[10px] border border-gray-100 px-4 py-3 flex items-center justify-between hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center gap-3">
                <BedDouble size={16} className="text-[#4FC3F7]" />
                <div>
                  <p className="text-[13px] font-medium text-gray-900">Bed {bed.bedNumber}</p>
                  {bed.patientName && (
                    <p className="text-[11px] text-gray-500">👤 {bed.patientName}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {bed.status === "Available" && (
                  <span className="text-[10px] bg-[#4FC3F7] text-white px-2.5 py-1 rounded-full font-medium">
                    Available
                  </span>
                )}
                {getStatusIcon(bed.status)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content — Bed Grid */}
      <div className="flex-1">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {/* Unit Selector */}
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-[10px] text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
            >
              {wardUnits.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
            <button className="p-2 border border-gray-300 rounded-[10px] hover:bg-gray-50 transition-colors">
              <Plus size={16} className="text-gray-500" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-4 py-2.5 rounded-[10px] text-[13px] font-medium transition-colors">
              <BedDouble size={14} />
              Add Patient
            </button>
            <button className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-4 py-2.5 rounded-[10px] text-[13px] font-medium transition-colors">
              <Move size={14} />
              Drag Bed
            </button>
            <button
              onClick={() => {
                setFormData({ bedNumber: "", patientName: "", status: "Available", wardUnit: selectedUnit });
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-4 py-2.5 rounded-[10px] text-[13px] font-medium transition-colors"
            >
              <Plus size={14} />
              Add Bed
            </button>
          </div>
        </div>

        {/* Bed Grid */}
        <div className="grid grid-cols-4 gap-3">
          {filteredBeds.map((bed) => {
            const cfg = statusConfig[bed.status] || statusConfig.Available;
            return (
              <div
                key={bed.id}
                className="bg-white rounded-[12px] border border-gray-100 px-4 py-4 flex items-center justify-between hover:shadow-md transition-all cursor-pointer min-h-[72px]"
              >
                <div>
                  <p className="text-[14px] font-semibold text-gray-900">Bed {bed.bedNumber}</p>
                  <p className="text-[12px] text-gray-500">
                    {bed.patientName || bed.status}
                  </p>
                </div>
                <div>
                  {getStatusIcon(bed.status)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Stats Footer */}
        <div className="mt-6 flex items-center justify-center gap-8 text-[13px] text-gray-600">
          <span>
            <span className="font-semibold text-gray-900">Total: </span>{stats.total}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4FC3F7]"></span>
            <span className="font-semibold">Available: </span>{stats.available}
          </span>
          <span className="flex items-center gap-1.5">
            <Lock size={12} className="text-[#64748B]" />
            <span className="font-semibold">Occupied: </span>{stats.occupied}
          </span>
          <span className="flex items-center gap-1.5">
            <Bookmark size={12} className="text-[#FFA726]" />
            <span className="font-semibold">Reserved: </span>{stats.reserved}
          </span>
          <span className="flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#AB47BC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21l3-3m0 0l4-4m-4 4l-4-4m4 4l4 4" />
              <path d="M21 3l-8 8" />
            </svg>
            <span className="font-semibold">Untidy: </span>{stats.untidy}
          </span>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-end mt-4 gap-2">
          <button className="px-3 py-1.5 text-[13px] text-gray-400 hover:text-gray-800 transition-colors">&lt;</button>
          <span className="text-[13px] text-gray-600">Page 01</span>
          <button className="px-3 py-1.5 text-[13px] text-gray-400 hover:text-gray-800 transition-colors">&gt;</button>
        </div>
      </div>

      {/* Add Bed Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-[18px] font-semibold text-gray-900">Add New Bed</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddBed} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Bed Number</label>
                <input
                  type="number"
                  value={formData.bedNumber}
                  onChange={(e) => setFormData({ ...formData, bedNumber: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  placeholder="e.g., 23"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Patient Name (optional)</label>
                <input
                  type="text"
                  value={formData.patientName}
                  onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  placeholder="e.g., John"
                />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Untidy">Untidy</option>
                </select>
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Ward Unit</label>
                <select
                  value={formData.wardUnit}
                  onChange={(e) => setFormData({ ...formData, wardUnit: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                >
                  {wardUnits.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-[10px] text-[14px] font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium hover:bg-[#39B0E6]"
                >
                  Add Bed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWard;
