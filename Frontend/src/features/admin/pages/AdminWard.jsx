import React, { useState, useEffect } from "react";
import { Search, Plus, BedDouble, Lock, Bookmark, X, Trash2 } from "lucide-react";
import { getAllBeds, getAllWards, createWard, createBed, updateBed, deleteBed, assignBed, getAllDoctors, getAllInpatients } from "../../../services/adminService";

const wardCategories = [
  "General Ward",
  "Intensive Care Unit (ICU)",
  "Pediatric Ward",
  "Maternity Ward",
  "Surgical Ward",
  "Emergency Observation",
  "Cardiac Care Unit (CCU)",
  "Neonatal ICU",
];

const AdminWard = () => {
  const [wards, setWards] = useState([]);
  const [beds, setBeds] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [usingApi, setUsingApi] = useState(false);

  const [showAddWardModal, setShowAddWardModal] = useState(false);
  const [showAddBedModal, setShowAddBedModal] = useState(false);
  const [showBedDetailModal, setShowBedDetailModal] = useState(null);
  const [newWardForm, setNewWardForm] = useState({ name: "", category: wardCategories[0], floor: "", capacity: 0, description: "" });
  const [newBedForm, setNewBedForm] = useState({ bedNumber: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const bedsPerPage = 12;
  const [doctors, setDoctors] = useState([]);
  const [inpatients, setInpatients] = useState([]);
  const [assignForm, setAssignForm] = useState({ patientId: "", doctorId: "" });
  const [isAssigning, setIsAssigning] = useState(false);

  const fetchWards = async () => {
    try {
      const response = await getAllWards();
      setWards(response.data);
      setUsingApi(true);
      if (!selectedWard && response.data.length > 0) {
        setSelectedWard(response.data[0]);
      }
    } catch (error) {
      console.log("Ward API unavailable, using empty state.");
      setWards([]);
      setUsingApi(false);
    }
  };

  const fetchBeds = async () => {
    try {
      const response = await getAllBeds();
      setBeds(response.data);
      setUsingApi(true);
    } catch (error) {
      console.log("Bed API unavailable, using empty state.");
      setBeds([]);
      setUsingApi(false);
    }
  };

  const loadMetadata = async () => {
    try {
      const [docRes, inpatRes] = await Promise.all([getAllDoctors(), getAllInpatients()]);
      setDoctors(docRes.data || []);
      setInpatients(inpatRes.data || []);
    } catch (e) {
      console.log("Failed to load doctors/inpatients");
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchWards(), fetchBeds(), loadMetadata()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const selectedWardBeds = selectedWard ? beds.filter((bed) => bed.wardUnit === selectedWard.name) : [];
  const filteredBeds = selectedWardBeds.filter((bed) => {
    const matchesSearch =
      searchTerm === "" ||
      `Bed ${bed.bedNumber}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bed.patientName && bed.patientName.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredBeds.length / bedsPerPage));
  const paginatedBeds = filteredBeds.slice((currentPage - 1) * bedsPerPage, currentPage * bedsPerPage);

  const stats = {
    total: selectedWardBeds.length,
    available: selectedWardBeds.filter((b) => b.status === "Available").length,
    occupied: selectedWardBeds.filter((b) => b.status === "Occupied").length,
    reserved: selectedWardBeds.filter((b) => b.status === "Reserved").length,
    untidy: selectedWardBeds.filter((b) => b.status === "Untidy").length,
  };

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
      default:
        return null;
    }
  };

  const handleCreateWard = async (e) => {
    e.preventDefault();
    const payload = {
      name: newWardForm.name.trim(),
      category: newWardForm.category,
      floor: newWardForm.floor.trim(),
      capacity: Number(newWardForm.capacity),
      description: newWardForm.description.trim(),
    };
    if (!payload.name) {
      return alert("Ward name is required.");
    }

    if (usingApi) {
      try {
        await createWard(payload);
        await fetchWards();
      } catch (err) {
        console.error("Create ward failed:", err);
      }
    } else {
      const newWard = { id: Date.now(), ...payload };
      setWards([...wards, newWard]);
      setSelectedWard(newWard);
    }
    setShowAddWardModal(false);
    setNewWardForm({ name: "", category: wardCategories[0], floor: "", capacity: 0, description: "" });
  };

  const handleAllocateBed = async (e) => {
    e.preventDefault();
    if (!selectedWard) return;
    const nextNumber = selectedWardBeds.length > 0 ? Math.max(...selectedWardBeds.map((b) => b.bedNumber)) + 1 : 1;
    const newBedData = {
      bedNumber: Number(newBedForm.bedNumber) || nextNumber,
      patientName: null,
      status: "Available",
      wardUnit: selectedWard.name,
    };
    if (usingApi) {
      try {
        await createBed(newBedData);
        await fetchBeds();
      } catch (err) {
        console.error("Allocate bed failed:", err);
      }
    } else {
      setBeds([...beds, { id: Date.now(), ...newBedData }]);
    }
    setShowAddBedModal(false);
    setNewBedForm({ bedNumber: "" });
  };

  const handleChangeStatus = async (bed, newStatus) => {
    const updated = {
      ...bed,
      status: newStatus,
      patientName: newStatus === "Available" || newStatus === "Untidy" ? null : bed.patientName,
    };
    if (usingApi) {
      try {
        await updateBed(bed.id, updated);
        await fetchBeds();
      } catch (err) {
        console.error("Update status failed:", err);
      }
    } else {
      setBeds(beds.map((b) => (b.id === bed.id ? updated : b)));
    }
    setShowBedDetailModal(null);
  };

  const handleDeleteBed = async (bed) => {
    if (!window.confirm(`Delete Room ${bed.bedNumber} from ${bed.wardUnit}?`)) return;
    if (usingApi) {
      try {
        await deleteBed(bed.id);
        await fetchBeds();
      } catch (err) {
        console.error("Delete bed failed:", err);
      }
    } else {
      setBeds(beds.filter((b) => b.id !== bed.id));
    }
    setShowBedDetailModal(null);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignForm.patientId || !assignForm.doctorId) return alert("Select both patient and doctor");
    
    const patient = inpatients.find(p => String(p.id) === String(assignForm.patientId) || p.patientId === assignForm.patientId);
    const doctor = doctors.find(d => String(d.id) === String(assignForm.doctorId));
    
    const payload = {
      patientName: patient?.patientName || "Unknown Patient",
      doctorId: doctor?.doctorId || String(doctor?.id),
      doctorName: doctor?.name || "Unknown Doctor"
    };

    try {
      await assignBed(showBedDetailModal.id, payload);
      await fetchBeds();
      setIsAssigning(false);
      setShowBedDetailModal(null);
      setAssignForm({ patientId: "", doctorId: "" });
    } catch (err) {
      alert("Failed to assign room");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[14px] text-gray-500">Loading ward management...</div>
      </div>
    );
  }

  return (
    <div className="flex gap-4 h-full">
      <div className="w-72 flex-shrink-0">
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[18px] font-semibold text-gray-900">Ward Units</h2>
              <p className="text-[13px] text-gray-500">Use wards to organize room allocation and hospital workflows.</p>
            </div>
            <button
              onClick={() => setShowAddWardModal(true)}
              className="rounded-[10px] bg-[#E0F7FA] px-3 py-2 text-[13px] font-medium text-[#04748E] hover:bg-[#B2EBF2]"
            >
              Add Ward
            </button>
          </div>
          <div className="mb-4">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Search wards or rooms..."
              className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
            />
          </div>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {wards.filter((ward) =>
              searchTerm === "" ||
              ward.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              ward.category.toLowerCase().includes(searchTerm.toLowerCase())
            ).map((ward) => {
              const wardBeds = beds.filter((bed) => bed.wardUnit === ward.name);
              const occupied = wardBeds.filter((bed) => bed.status === "Occupied").length;
              const reserved = wardBeds.filter((bed) => bed.status === "Reserved").length;
              return (
                <button
                  key={ward.id}
                  onClick={() => setSelectedWard(ward)}
                  className={`w-full rounded-3xl border p-4 text-left transition ${selectedWard?.id === ward.id ? "border-[#4FC3F7] bg-[#EFF8FF]" : "border-gray-200 bg-white hover:border-[#4FC3F7]/40"}`}
                >
                  <div className="text-[15px] font-semibold text-gray-900">{ward.name}</div>
                  <div className="mt-1 text-[12px] text-gray-500">{ward.category}</div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-gray-600">
                    <span>{wardBeds.length}/{ward.capacity || 0} rooms</span>
                    <span>Occupied {occupied}</span>
                    <span>Reserved {reserved}</span>
                  </div>
                </button>
              );
            })}
            {wards.length === 0 && (
              <div className="rounded-3xl border border-dashed border-gray-200 bg-[#F8FAFC] p-4 text-[14px] text-gray-500">
                No wards created yet. Add a ward, then allocate rooms to it.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1">
        <div className="bg-white rounded-3xl border border-gray-100 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
            <div>
              <h1 className="text-[24px] font-bold text-gray-900">Ward Management</h1>
              <p className="text-[14px] text-gray-500">Manage ward structure, room allocation, and hospital ward categories from one admin panel.</p>
            </div>
            <button
              onClick={() => {
                if (!selectedWard) return;
                setShowAddBedModal(true);
                setNewBedForm({ bedNumber: "" });
              }}
              disabled={!selectedWard}
              className="rounded-[10px] bg-[#4FC3F7] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#39B0E6] disabled:opacity-40"
            >
              Allocate Room
            </button>
          </div>

          {!selectedWard ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-3xl border border-dashed border-gray-200 bg-[#FAFCFF] text-[14px] text-gray-500">
              Select a ward to manage rooms and capacity.
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
                <div className="rounded-3xl border border-gray-100 bg-[#EFF8FF] p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Ward</p>
                  <p className="mt-3 text-[18px] font-semibold text-gray-900">{selectedWard.name}</p>
                </div>
                <div className="rounded-3xl border border-gray-100 bg-[#F8FAFC] p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Category</p>
                  <p className="mt-3 text-[18px] font-semibold text-gray-900">{selectedWard.category}</p>
                </div>
                <div className="rounded-3xl border border-gray-100 bg-[#FEF3C7] p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Capacity</p>
                  <p className="mt-3 text-[18px] font-semibold text-gray-900">{selectedWard.capacity}</p>
                </div>
                <div className="rounded-3xl border border-gray-100 bg-[#EFF6FF] p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Available</p>
                  <p className="mt-3 text-[18px] font-semibold text-gray-900">{stats.available}</p>
                </div>
              </div>

              <div className="mb-6 grid gap-4 md:grid-cols-3">
                <div className="rounded-3xl border border-gray-100 bg-white p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Occupied Rooms</p>
                  <p className="mt-3 text-[22px] font-semibold text-gray-900">{stats.occupied}</p>
                </div>
                <div className="rounded-3xl border border-gray-100 bg-white p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Reserved Rooms</p>
                  <p className="mt-3 text-[22px] font-semibold text-gray-900">{stats.reserved}</p>
                </div>
                <div className="rounded-3xl border border-gray-100 bg-white p-4">
                  <p className="text-[12px] uppercase tracking-[0.16em] text-gray-500">Untidy Rooms</p>
                  <p className="mt-3 text-[22px] font-semibold text-gray-900">{stats.untidy}</p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {paginatedBeds.map((bed) => (
                  <div
                    key={bed.id}
                    onClick={() => setShowBedDetailModal(bed)}
                    className="rounded-3xl border border-gray-100 bg-white p-4 cursor-pointer hover:shadow-sm transition-shadow"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[15px] font-semibold text-gray-900">Room {bed.bedNumber}</p>
                        <p className="text-[12px] text-gray-500">{bed.status}</p>
                      </div>
                      {getStatusIcon(bed.status)}
                    </div>
                    <div className="mt-4 text-[12px] text-gray-600">
                      {bed.patientName ? `Patient: ${bed.patientName}` : "No patient assigned"}
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 text-[13px] text-gray-500 hover:text-gray-800 disabled:opacity-40"
                  >&lt;</button>
                  <span className="text-[13px] text-gray-600">Page {String(currentPage).padStart(2, "0")}</span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 text-[13px] text-gray-500 hover:text-gray-800 disabled:opacity-40"
                  >&gt;</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showAddWardModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Create New Ward</h3>
              <button onClick={() => setShowAddWardModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateWard} className="grid gap-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Ward Name</label>
                <input
                  type="text"
                  value={newWardForm.name}
                  onChange={(e) => setNewWardForm({ ...newWardForm, name: e.target.value })}
                  required
                  className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  placeholder="e.g. General Ward A"
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-[14px] font-medium text-gray-700 mb-1">Category</label>
                  <select
                    value={newWardForm.category}
                    onChange={(e) => setNewWardForm({ ...newWardForm, category: e.target.value })}
                    className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  >
                    {wardCategories.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-gray-700 mb-1">Floor</label>
                  <input
                    type="text"
                    value={newWardForm.floor}
                    onChange={(e) => setNewWardForm({ ...newWardForm, floor: e.target.value })}
                    className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                    placeholder="e.g. 4"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-[14px] font-medium text-gray-700 mb-1">Capacity</label>
                  <input
                    type="number"
                    value={newWardForm.capacity}
                    onChange={(e) => setNewWardForm({ ...newWardForm, capacity: e.target.value })}
                    min="0"
                    className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] font-medium text-gray-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={newWardForm.description}
                    onChange={(e) => setNewWardForm({ ...newWardForm, description: e.target.value })}
                    className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                    placeholder="Short ward summary"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddWardModal(false)} className="flex-1 rounded-[10px] border border-gray-300 px-4 py-2.5 text-[14px] font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="flex-1 rounded-[10px] bg-[#4FC3F7] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#39B0E6]">Create Ward</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddBedModal && selectedWard && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Add Room to {selectedWard.name}</h3>
              <button onClick={() => setShowAddBedModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleAllocateBed} className="grid gap-4">
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Ward Unit</label>
                <input type="text" value={selectedWard.name} disabled className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] bg-gray-50" />
              </div>
              <div>
                <label className="block text-[14px] font-medium text-gray-700 mb-1">Room Number</label>
                <input
                  type="number"
                  value={newBedForm.bedNumber}
                  onChange={(e) => setNewBedForm({ bedNumber: e.target.value })}
                  min="1"
                  placeholder={`Next available: ${selectedWardBeds.length > 0 ? Math.max(...selectedWardBeds.map((b) => b.bedNumber)) + 1 : 1}`}
                  className="w-full rounded-[12px] border border-gray-300 px-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4FC3F7]"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddBedModal(false)} className="flex-1 rounded-[10px] border border-gray-300 px-4 py-2.5 text-[14px] font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="flex-1 rounded-[10px] bg-[#4FC3F7] px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#39B0E6]">Allocate Room</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBedDetailModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[18px] font-semibold text-gray-900">Room {showBedDetailModal.bedNumber}</h3>
              <button onClick={() => setShowBedDetailModal(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-3 text-[14px] mb-5">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Status</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.status}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Patient</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.patientName || "Not assigned"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Ward Unit</span>
                <span className="font-medium text-gray-900">{showBedDetailModal.wardUnit}</span>
              </div>
            </div>
            <p className="text-[12px] text-gray-500 mb-2">Update room status</p>
            {isAssigning ? (
              <form onSubmit={handleAssignSubmit} className="mb-5 p-4 border border-[#E0F7FA] bg-[#F3FDFF] rounded-xl">
                <h4 className="text-[13px] font-semibold text-gray-800 mb-3">Assign Patient & Doctor</h4>
                <div className="mb-3">
                  <label className="block text-[12px] font-medium text-gray-600 mb-1">Select Patient</label>
                  <select 
                    required
                    value={assignForm.patientId} 
                    onChange={e => setAssignForm({...assignForm, patientId: e.target.value})}
                    className="w-full text-[13px] p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#4FC3F7] focus:outline-none bg-white"
                  >
                    <option value="">-- Select Patient --</option>
                    {inpatients.map(p => <option key={p.id} value={p.patientId || p.id}>{p.patientName} ({p.patientId || `ID:${p.id}`})</option>)}
                  </select>
                </div>
                <div className="mb-3">
                  <label className="block text-[12px] font-medium text-gray-600 mb-1">Select Doctor</label>
                  <select 
                    required
                    value={assignForm.doctorId} 
                    onChange={e => setAssignForm({...assignForm, doctorId: e.target.value})}
                    className="w-full text-[13px] p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#4FC3F7] focus:outline-none bg-white"
                  >
                    <option value="">-- Select Doctor --</option>
                    {doctors.map(d => <option key={d.id} value={d.id}>Dr. {d.name} ({d.specialization})</option>)}
                  </select>
                </div>
                <div className="flex gap-2 mt-4">
                  <button type="button" onClick={() => setIsAssigning(false)} className="flex-1 text-[12px] py-2 border border-gray-200 bg-white rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors">Cancel</button>
                  <button type="submit" className="flex-1 text-[12px] py-2 bg-[#4FC3F7] text-white rounded-lg font-medium hover:bg-[#39B0E6] transition-colors">Assign Patient</button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2 mb-5">
                {["Available", "Occupied", "Reserved", "Untidy"].map((status) => (
                  <button
                    key={status}
                    disabled={status === showBedDetailModal.status}
                    onClick={() => {
                      if (status === "Occupied" && showBedDetailModal.status === "Available") {
                        setIsAssigning(true);
                      } else {
                        handleChangeStatus(showBedDetailModal, status);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors ${status === showBedDetailModal.status ? "bg-gray-200 text-gray-400 cursor-not-allowed" : status === "Available" ? "bg-[#E0F7FA] text-[#4FC3F7] hover:bg-[#B2EBF2]" : status === "Occupied" ? "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]" : status === "Reserved" ? "bg-[#FFF3E0] text-[#FFA726] hover:bg-[#FFE0B2]" : "bg-[#F3E5F5] text-[#AB47BC] hover:bg-[#E1BEE7]"}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => handleDeleteBed(showBedDetailModal)}
              className="w-full rounded-[10px] border border-red-300 px-4 py-2.5 text-[14px] font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} /> Delete Room
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminWard;
