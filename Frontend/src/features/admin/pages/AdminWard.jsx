import React, { useState, useEffect } from "react";
import { Search, Plus, BedDouble, Lock, Bookmark, X, UserPlus, Trash2 } from "lucide-react";
import { getAllBeds, createBed, updateBed, deleteBed } from "../../../services/adminService";

const wardUnits = [
  "Surgical Assessment Unit",
  "General Ward",
  "ICU",
  "Pediatric Ward",
  "Maternity Ward",
];

const AdminWard = () => {
  const [beds, setBeds] = useState([]);
  const [selectedUnit, setSelectedUnit] = useState("Surgical Assessment Unit");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [usingApi, setUsingApi] = useState(false);

  // Modal states
  const [showAddBedModal, setShowAddBedModal] = useState(false);
  const [showAssignPatientModal, setShowAssignPatientModal] = useState(false);
  const [showBedDetailModal, setShowBedDetailModal] = useState(null); // selected bed
  const [addBedForm, setAddBedForm] = useState({ bedNumber: "", wardUnit: "Surgical Assessment Unit" });
  const [assignForm, setAssignForm] = useState({ patientName: "" });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const bedsPerPage = 12;

  // ─── FETCH ─────────────────────────────────
  const fetchBeds = async () => {
    try {
      const response = await getAllBeds();
      setBeds(response.data);
      setUsingApi(true);
    } catch (error) {
      console.log("Backend not available, using static data");
      setBeds([]);
      setUsingApi(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBeds(); }, []);

  // ─── FILTER & STATS ─────────────────────────
  const filteredBeds = beds.filter((bed) => {
    const matchesUnit = bed.wardUnit === selectedUnit;
    const matchesSearch =
      searchTerm === "" ||
      `Bed ${bed.bedNumber}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bed.patientName && bed.patientName.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesUnit && matchesSearch;
  });

  const totalPages = Math.ceil(filteredBeds.length / bedsPerPage);
  const paginatedBeds = filteredBeds.slice(
    (currentPage - 1) * bedsPerPage,
    currentPage * bedsPerPage
  );

  const stats = {
    total: filteredBeds.length,
    available: filteredBeds.filter((b) => b.status === "Available").length,
    occupied: filteredBeds.filter((b) => b.status === "Occupied").length,
    reserved: filteredBeds.filter((b) => b.status === "Reserved").length,
    untidy: filteredBeds.filter((b) => b.status === "Untidy").length,
  };

  // Recent beds sidebar — show occupied & reserved only
  const recentBeds = beds
    .filter((b) => b.wardUnit === selectedUnit && (b.status === "Occupied" || b.status === "Reserved"))
    .slice(0, 8);

  // ─── HANDLERS ───────────────────────────────

  // Add a new bed (Available, no patient)
  const handleAddBed = async (e) => {
    e.preventDefault();
    const newBedData = {
      bedNumber: parseInt(addBedForm.bedNumber),
      patientName: null,
      status: "Available",
      wardUnit: addBedForm.wardUnit,
    };
    if (usingApi) {
      try { await createBed(newBedData); fetchBeds(); }
      catch (err) { console.error("Add bed failed:", err); }
    } else {
      setBeds([...beds, { id: Date.now(), ...newBedData }]);
    }
    setShowAddBedModal(false);
    setAddBedForm({ bedNumber: "", wardUnit: selectedUnit });
  };

  // Assign patient to an Available bed → status becomes Occupied
  const handleAssignPatient = async (e) => {
    e.preventDefault();
    const bed = showAssignPatientModal;
    if (!bed) return;
    const updated = { ...bed, patientName: assignForm.patientName, status: "Occupied" };
    if (usingApi) {
      try { await updateBed(bed.id, updated); fetchBeds(); }
      catch (err) { console.error("Assign patient failed:", err); }
    } else {
      setBeds(beds.map((b) => (b.id === bed.id ? { ...b, ...updated } : b)));
    }
    setShowAssignPatientModal(false);
    setAssignForm({ patientName: "" });
  };

  // Change bed status (from detail modal)
  const handleChangeStatus = async (bed, newStatus) => {
    const updated = {
      ...bed,
      status: newStatus,
      patientName: newStatus === "Available" || newStatus === "Untidy" ? null : bed.patientName,
    };
    if (usingApi) {
      try { await updateBed(bed.id, updated); fetchBeds(); }
      catch (err) { console.error("Status change failed:", err); }
    } else {
      setBeds(beds.map((b) => (b.id === bed.id ? { ...b, ...updated } : b)));
    }
    setShowBedDetailModal(null);
  };

  // Delete bed
  const handleDeleteBed = async (bed) => {
    if (!window.confirm(`Delete Bed ${bed.bedNumber}?`)) return;
    if (usingApi) {
      try { await deleteBed(bed.id); fetchBeds(); }
      catch (err) { console.error("Delete failed:", err); }
    } else {
      setBeds(beds.filter((b) => b.id !== bed.id));
    }
    setShowBedDetailModal(null);
  };

  // ─── STATUS ICON ────────────────────────────
  const getStatusIcon = (status) => {
    switch (status) {
      case "Occupied": return <Lock size={14} className="text-[#64748B]" />;
      case "Reserved": return <Bookmark size={14} className="text-[#FFA726]" />;
      case "Untidy":
        return (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#AB47BC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 21l3-3m0 0l4-4m-4 4l-4-4m4 4l4 4" />
            <path d="M21 3l-8 8" />
          </svg>
        );
      default: return null;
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
      {/* ─── Left Sidebar ─── */}
      <div className="w-64 flex-shrink-0">
        <div className="relative mb-4">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            placeholder="Search for Bed or Patient.."
            className="w-full pl-4 pr-10 py-2.5 border border-gray-300 rounded-[10px] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent bg-white"
          />
          <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>

        <h3 className="text-[16px] font-semibold text-gray-900 mb-3">Recent Beds</h3>

        {recentBeds.length === 0 && (
          <p className="text-[12px] text-gray-400 italic">No occupied or reserved beds.</p>
        )}

        <div className="space-y-2">
          {recentBeds.map((bed) => (
            <div
              key={bed.id}
              onClick={() => setShowBedDetailModal(bed)}
              className="bg-white rounded-[10px] border border-gray-100 px-4 py-3 flex items-center justify-between hover:shadow-sm transition-shadow cursor-pointer"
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
              {getStatusIcon(bed.status)}
            </div>
          ))}
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <div className="flex-1">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4">
          <select
            value={selectedUnit}
            onChange={(e) => { setSelectedUnit(e.target.value); setCurrentPage(1); }}
            className="px-4 py-2.5 border border-gray-300 rounded-[10px] text-[13px] bg-white focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
          >
            {wardUnits.map((unit) => (
              <option key={unit} value={unit}>{unit}</option>
            ))}
          </select>

          <div className="flex items-center gap-3">
            {/* Add Patient — pick an Available bed to assign */}
            <button
              onClick={() => {
                const availableBeds = filteredBeds.filter((b) => b.status === "Available");
                if (availableBeds.length === 0) {
                  alert("No available beds in this unit. Add a bed first.");
                  return;
                }
                setShowAssignPatientModal(availableBeds[0]);
                setAssignForm({ patientName: "" });
              }}
              className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-4 py-2.5 rounded-[10px] text-[13px] font-medium transition-colors"
            >
              <UserPlus size={14} />
              Add Patient
            </button>
            {/* Add Bed */}
            <button
              onClick={() => {
                setAddBedForm({ bedNumber: "", wardUnit: selectedUnit });
                setShowAddBedModal(true);
              }}
              className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-[#39B0E6] text-white px-4 py-2.5 rounded-[10px] text-[13px] font-medium transition-colors"
            >
              <Plus size={14} />
              Add Bed
            </button>
          </div>
        </div>

        {/* Empty State */}
        {filteredBeds.length === 0 && (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <BedDouble size={40} className="mb-3 text-gray-300" />
            <p className="text-[14px]">No beds in this unit yet.</p>
            <p className="text-[12px]">Click "Add Bed" to create one.</p>
          </div>
        )}

        {/* Bed Grid */}
        <div className="grid grid-cols-4 gap-3">
          {paginatedBeds.map((bed) => (
            <div
              key={bed.id}
              onClick={() => setShowBedDetailModal(bed)}
              className="bg-white rounded-[12px] border border-gray-100 px-4 py-4 flex items-center justify-between hover:shadow-md transition-all cursor-pointer min-h-[72px]"
            >
              <div>
                <p className="text-[14px] font-semibold text-gray-900">Bed {bed.bedNumber}</p>
                <p className="text-[12px] text-gray-500">
                  {bed.patientName || bed.status}
                </p>
              </div>
              {getStatusIcon(bed.status)}
            </div>
          ))}
        </div>

        {/* Stats Footer */}
        {filteredBeds.length > 0 && (
          <div className="mt-6 flex items-center justify-center gap-8 text-[13px] text-gray-600">
            <span><span className="font-semibold text-gray-900">Total: </span>{stats.total}</span>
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
                <path d="M3 21l3-3m0 0l4-4m-4 4l-4-4m4 4l4 4" /><path d="M21 3l-8 8" />
              </svg>
              <span className="font-semibold">Untidy: </span>{stats.untidy}
            </span>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-end mt-4 gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-[13px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >&lt;</button>
            <span className="text-[13px] text-gray-600">Page {String(currentPage).padStart(2, "0")}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-[13px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >&gt;</button>
          </div>
        )}
      </div>

      {/* ─── ADD BED MODAL ─── */}
      {showAddBedModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Add New Bed</h3>
              <button onClick={() => setShowAddBedModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddBed} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Bed Number</label>
                <input type="number" value={addBedForm.bedNumber}
                  onChange={(e) => setAddBedForm({ ...addBedForm, bedNumber: e.target.value })}
                  required min="1"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  placeholder="e.g., 23" />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Ward Unit</label>
                <select value={addBedForm.wardUnit}
                  onChange={(e) => setAddBedForm({ ...addBedForm, wardUnit: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]">
                  {wardUnits.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddBedModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-[10px] text-[14px] font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium hover:bg-[#39B0E6]">Add Bed</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── ASSIGN PATIENT MODAL ─── */}
      {showAssignPatientModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Assign Patient to Bed {showAssignPatientModal.bedNumber}</h3>
              <button onClick={() => setShowAssignPatientModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            {/* Let user pick which Available bed */}
            <div className="mb-4">
              <label className="block text-[14px] font-medium text-gray-700 mb-1">Select Bed</label>
              <select
                value={showAssignPatientModal.id}
                onChange={(e) => {
                  const bed = filteredBeds.find(b => b.id === parseInt(e.target.value));
                  if (bed) setShowAssignPatientModal(bed);
                }}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]">
                {filteredBeds.filter(b => b.status === "Available").map(b => (
                  <option key={b.id} value={b.id}>Bed {b.bedNumber}</option>
                ))}
              </select>
            </div>

            <form onSubmit={handleAssignPatient} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Patient Name</label>
                <input type="text" value={assignForm.patientName}
                  onChange={(e) => setAssignForm({ patientName: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-[10px] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  placeholder="e.g., John" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAssignPatientModal(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-[10px] text-[14px] font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit"
                  className="flex-1 px-4 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium hover:bg-[#39B0E6]">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── BED DETAIL MODAL (click a bed) ─── */}
      {showBedDetailModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Bed {showBedDetailModal.bedNumber}</h3>
              <button onClick={() => setShowBedDetailModal(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            <div className="space-y-3 text-[14px] mb-5">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Status</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.status}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Patient</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.patientName || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Ward Unit</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.wardUnit}</span>
              </div>
            </div>

            <p className="text-[12px] text-gray-500 mb-2">Change status:</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {["Available", "Occupied", "Reserved", "Untidy"].map((s) => (
                <button
                  key={s}
                  disabled={s === showBedDetailModal.status}
                  onClick={() => handleChangeStatus(showBedDetailModal, s)}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors
                    ${s === showBedDetailModal.status
                      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                      : s === "Available" ? "bg-[#E0F7FA] text-[#4FC3F7] hover:bg-[#B2EBF2]"
                      : s === "Occupied" ? "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
                      : s === "Reserved" ? "bg-[#FFF3E0] text-[#FFA726] hover:bg-[#FFE0B2]"
                      : "bg-[#F3E5F5] text-[#AB47BC] hover:bg-[#E1BEE7]"
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <button
              onClick={() => handleDeleteBed(showBedDetailModal)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-red-300 text-red-600 rounded-[10px] text-[14px] font-medium hover:bg-red-50 transition-colors"
            >
              <Trash2 size={14} />
              Delete Bed
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWard;
