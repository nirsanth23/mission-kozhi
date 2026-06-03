import React, { useState, useEffect, useMemo } from "react";
import { Search, Plus, Calendar, FileText, ChevronDown, Check, X, ShieldAlert, MoreVertical, BedDouble, AlertCircle, Trash } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";

export default function NurseBedWard() {
  const navigate = useNavigate();
  const [beds, setBeds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState("All");

  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedBed, setSelectedBed] = useState(null);
  
  // Destination dropdown choices
  const [destWards, setDestWards] = useState([]);
  const [destBeds, setDestBeds] = useState([]);

  const [transferForm, setTransferForm] = useState({
    requestedDate: new Date().toISOString().split("T")[0],
    requestedTime: "02:30 PM",
    transferType: "Internal Ward Transfer",
    reason: "",
    toWard: "",
    toBed: ""
  });

  // Three-dot menu open state
  const [openMenuId, setOpenMenuId] = useState(null);

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchBeds = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      setBeds(response.data);

      // Fetch Wards for destination select options
      const wardsRes = await axios.get(`${API_BASE_URL}/api/admin/wards`, { headers });
      setDestWards(wardsRes.data);
    } catch (error) {
      console.error("Error fetching beds:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeds();
  }, []);

  // Fetch target beds when destination ward changes
  useEffect(() => {
    const fetchDestBeds = async () => {
      if (!transferForm.toWard) {
        setDestBeds([]);
        return;
      }
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        const response = await axios.get(`${API_BASE_URL}/api/admin/beds`, { headers });
        const filteredBeds = response.data.filter(b => b.wardUnit === transferForm.toWard && b.status === "Available");
        setDestBeds(filteredBeds);
      } catch (err) {
        console.error("Error fetching destination beds:", err);
      }
    };
    fetchDestBeds();
  }, [transferForm.toWard]);

  // Statistics counters for the tabs
  const tabCounts = useMemo(() => {
    return {
      all: beds.length,
      vacant: beds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length,
      occupied: beds.filter(b => (b.status || "").toLowerCase() === "occupied").length,
      reserved: beds.filter(b => (b.status || "").toLowerCase() === "reserved").length,
      retained: beds.filter(b => (b.status || "").toLowerCase() === "retained").length,
      maintenance: beds.filter(b => (b.status || "").toLowerCase() === "maintenance" || (b.status || "").toLowerCase() === "cleaning").length
    };
  }, [beds]);

  // Filtered beds list
  const filteredBeds = useMemo(() => {
    if (statusFilter === "All") return beds;
    if (statusFilter === "Vacant") {
      return beds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant");
    }
    if (statusFilter === "Occupied") return beds.filter(b => (b.status || "").toLowerCase() === "occupied");
    if (statusFilter === "Reserved") return beds.filter(b => (b.status || "").toLowerCase() === "reserved");
    if (statusFilter === "Retained") return beds.filter(b => (b.status || "").toLowerCase() === "retained");
    if (statusFilter === "Maintenance") {
      return beds.filter(b => (b.status || "").toLowerCase() === "maintenance" || (b.status || "").toLowerCase() === "cleaning");
    }
    return beds;
  }, [beds, statusFilter]);

  const handleOpenTransfer = (bed) => {
    setSelectedBed(bed);
    setTransferForm(p => ({
      ...p,
      toWard: "",
      toBed: "",
      reason: ""
    }));
    setShowTransferModal(true);
    setOpenMenuId(null);
  };

  const executeTransfer = async (e) => {
    e.preventDefault();
    if (!transferForm.toWard || !transferForm.toBed) {
      return alert("Please select a destination Ward and Bed.");
    }

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/nurse/transfers`, {
        patientId: selectedBed.patientId,
        patientName: selectedBed.patientName,
        fromWard: selectedBed.wardUnit,
        fromBed: String(selectedBed.bedNumber),
        toWard: transferForm.toWard,
        toBed: transferForm.toBed,
        reason: transferForm.reason,
        doctorApproved: true,
        transferredBy: "Nurse Anjali"
      }, { headers });

      Swal.fire({
        title: "Success",
        text: "Patient transferred successfully!",
        icon: "success",
        timer: 1500,
        showConfirmButton: false
      });
      setShowTransferModal(false);
      fetchBeds();
    } catch (error) {
      console.error(error);
      alert("Failed to process transfer request.");
    }
  };

  const handleCancelAdmission = async (bed) => {
    setOpenMenuId(null);
    const result = await Swal.fire({
      title: "Cancel Admission?",
      text: `Are you sure you want to cancel the admission of ${bed.patientName}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, cancel it!"
    });

    if (result.isConfirmed) {
      try {
        const { API_BASE_URL, headers } = getApiConfig();
        // Delete or free bed
        await axios.put(`${API_BASE_URL}/api/nurse/beds/${bed.id}/status`, { status: "Available" }, { headers });
        Swal.fire("Cancelled", "Admission has been cancelled.", "success");
        fetchBeds();
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          patient discharge
        </div>

        {/* Title */}
        <div className="flex justify-between items-center mb-2">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Ward & Bed Census</h1>
            <p className="text-sm text-gray-500 mt-1">Manage bed locations, transfers, and patient discharge workflows.</p>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gray-100 pb-3">
          {[
            { key: "All", label: "All", count: tabCounts.all },
            { key: "Vacant", label: "Vacant", count: tabCounts.vacant },
            { key: "Occupied", label: "Occupied", count: tabCounts.occupied },
            { key: "Reserved", label: "Reserved", count: tabCounts.reserved },
            { key: "Retained", label: "Retained", count: tabCounts.retained },
            { key: "Maintenance", label: "Maintenance", count: tabCounts.maintenance }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                statusFilter === tab.key 
                  ? "bg-blue-900 text-white shadow-sm" 
                  : "bg-[#F4F7FC] text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tab.label}
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                statusFilter === tab.key ? "bg-white/20 text-white" : "bg-gray-200 text-gray-500"
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Grid View */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            <p className="text-sm text-gray-400 italic col-span-4 py-8 text-center">Loading census grid...</p>
          ) : filteredBeds.length === 0 ? (
            <p className="text-sm text-gray-400 italic col-span-4 py-8 text-center">No beds match selected filters.</p>
          ) : (
            filteredBeds.map(bed => {
              const status = (bed.status || "available").toLowerCase();
              const isOccupied = status === "occupied";
              const isVacant = status === "available" || status === "vacant";
              const isMaintenance = status === "maintenance" || status === "cleaning";
              const isReserved = status === "reserved" || status === "retained";

              return (
                <div 
                  key={bed.id} 
                  className={`bg-white rounded-2xl border p-5 relative shadow-[0_4px_25px_rgb(0,0,0,0.01)] transition-all flex flex-col justify-between min-h-[220px] ${
                    isOccupied ? 'border-red-100 hover:border-red-200' :
                    isReserved ? 'border-blue-100 hover:border-blue-200 bg-blue-50/5' :
                    isMaintenance ? 'border-amber-100 hover:border-amber-200 bg-amber-50/10' :
                    'border-gray-100 hover:border-gray-200 hover:shadow-md'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex justify-between items-start">
                    <div>
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                        isOccupied ? 'bg-red-50 text-red-600' :
                        isReserved ? 'bg-blue-50 text-blue-800' :
                        isMaintenance ? 'bg-amber-50 text-amber-700' :
                        'bg-green-50 text-green-700'
                      }`}>
                        {bed.status || 'AVAILABLE'}
                      </span>
                      <p className="text-xs text-gray-400 font-bold mt-1.5">Bed #{bed.wardUnit}-{bed.bedNumber}</p>
                    </div>

                    {/* Action Menu (Three dot) for Occupied */}
                    {isOccupied && (
                      <div className="relative">
                        <button 
                          onClick={() => setOpenMenuId(openMenuId === bed.id ? null : bed.id)}
                          className="p-1 hover:bg-gray-100 rounded-lg text-gray-400"
                        >
                          <MoreVertical size={16} />
                        </button>
                        {openMenuId === bed.id && (
                          <div className="absolute right-0 mt-1 w-44 rounded-xl border border-gray-100 bg-white shadow-xl py-1 z-30">
                            <button
                              onClick={() => handleOpenTransfer(bed)}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 border-b border-gray-50 transition"
                            >
                              Bed Transfer
                            </button>
                            <button
                              onClick={() => navigate("/nurse/discharge-management")}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 border-b border-gray-50 transition"
                            >
                              Mark for Discharge
                            </button>
                            <button
                              onClick={() => navigate("/nurse/admissions")}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-blue-50 hover:text-blue-900 border-b border-gray-50 transition"
                            >
                              Update Case Details
                            </button>
                            <button
                              onClick={() => handleCancelAdmission(bed)}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                            >
                              Cancel Admission
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="mt-4 flex-1 flex flex-col justify-between">
                    {isOccupied ? (
                      <div className="text-left">
                        <h4 className="font-black text-gray-900 text-sm">{bed.patientName}</h4>
                        <p className="text-[11px] text-gray-400 mt-1">Attending: {bed.doctorName || "—"}</p>
                        <p className="text-[10px] text-gray-400 font-bold mt-2">Admitted: {bed.admissionDate || "—"}</p>
                        
                        <div className="mt-4 pt-3 border-t border-gray-50 flex justify-between items-center">
                          <span className="text-[10px] font-bold text-gray-400 uppercase">Vital Check</span>
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-50 text-green-700">Stable</span>
                        </div>
                      </div>
                    ) : isReserved ? (
                      <div className="text-left">
                        <h4 className="font-black text-gray-950 text-sm">{bed.patientName || "Emily Davis"}</h4>
                        <p className="text-[11px] text-blue-900 font-bold mt-1.5 uppercase tracking-wide">Reserved For: Pre-op / Obs</p>
                        <p className="text-[10px] text-gray-400 font-bold mt-2">Admit Date: 30-Oct-2026</p>
                      </div>
                    ) : isMaintenance ? (
                      <div className="space-y-1 text-left">
                        <p className="text-xs text-amber-700 font-bold">Under Sanitization</p>
                        <p className="text-[10px] text-gray-500 font-semibold leading-relaxed">Under routine sanitation & sterilization.</p>
                        <p className="text-[10px] text-amber-700 font-bold mt-3">EST. READY: 6:00 PM</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-4">
                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600 mb-2">
                          <Plus size={16} />
                        </div>
                        <button 
                          onClick={() => navigate("/nurse/admissions/intake")}
                          className="px-4 py-1.5 bg-blue-900 text-white rounded-lg text-[10px] font-bold shadow-sm hover:bg-blue-800 transition"
                        >
                          Assign Patient
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bed Transfer Modal */}
      {showTransferModal && selectedBed && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex justify-between items-center bg-blue-900 text-white px-6 py-4">
              <h3 className="font-bold text-lg">Bed Transfer</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-white">
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={executeTransfer} className="p-6 space-y-4 text-left">
              {/* Patient Info Header */}
              <div className="bg-[#F4F7FC] border border-gray-100 rounded-xl p-4 flex gap-4 text-xs font-semibold text-gray-700">
                <div className="flex-1">
                  <p className="text-gray-400 uppercase font-bold">Patient Name</p>
                  <p className="font-bold text-gray-900 mt-0.5 text-sm">{selectedBed.patientName}</p>
                </div>
                <div className="flex-1">
                  <p className="text-gray-400 uppercase font-bold">MRN / ID</p>
                  <p className="font-bold text-gray-900 mt-0.5">{selectedBed.patientId}</p>
                </div>
                <div className="flex-1">
                  <p className="text-gray-400 uppercase font-bold">Current Bed</p>
                  <p className="font-bold text-gray-900 mt-0.5">{selectedBed.wardUnit}-{selectedBed.bedNumber}</p>
                </div>
              </div>

              {/* Transfer Details */}
              <h4 className="text-xs font-bold text-blue-950 uppercase tracking-widest border-b pb-2 mb-2">🔄 Transfer Details</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Requested Date</label>
                  <input
                    type="date"
                    value={transferForm.requestedDate}
                    onChange={(e) => setTransferForm(p => ({ ...p, requestedDate: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Requested Time</label>
                  <input
                    type="text"
                    value={transferForm.requestedTime}
                    onChange={(e) => setTransferForm(p => ({ ...p, requestedTime: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Transfer Type</label>
                  <select
                    value={transferForm.transferType}
                    onChange={(e) => setTransferForm(p => ({ ...p, transferType: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  >
                    <option>Internal Ward Transfer</option>
                    <option>Inter-Department Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Transfer Status</label>
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-[#F4F7FC] rounded-xl border border-gray-200 text-xs font-bold text-amber-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    Pending Approval
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Reason for Transfer</label>
                <textarea
                  placeholder="Specify clinical reason for bed movement..."
                  rows={3}
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm(p => ({ ...p, reason: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2 outline-none resize-none text-sm"
                />
              </div>

              {/* Destination Details */}
              <h4 className="text-xs font-bold text-blue-950 uppercase tracking-widest border-b pb-2 mb-2">Destination Bed Details</h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Ward *</label>
                  <select
                    value={transferForm.toWard}
                    onChange={(e) => setTransferForm(p => ({ ...p, toWard: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                    required
                  >
                    <option value="">Select Ward</option>
                    {destWards.map(w => (
                      <option key={w.id} value={w.name}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Room/Bed *</label>
                  <select
                    value={transferForm.toBed}
                    disabled={!transferForm.toWard}
                    onChange={(e) => setTransferForm(p => ({ ...p, toBed: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none disabled:opacity-50"
                    required
                  >
                    <option value="">Select Bed</option>
                    {destBeds.map(b => (
                      <option key={b.id} value={String(b.bedNumber)}>Bed {b.bedNumber}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Hospital</label>
                  <input
                    type="text"
                    disabled
                    value="Main Medical Center - City"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 text-gray-500 px-4 py-2.5 text-xs outline-none"
                  />
                </div>
              </div>

              {/* Warning note footer */}
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3.5 flex gap-2.5 text-amber-800 text-[11px] leading-relaxed">
                <AlertCircle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <span><strong>Note:</strong> Transferring a patient requires doctor's clearance and will update the billing rates and active room assignment. Make sure clinical handover is completed.</span>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4 border-t border-gray-100 justify-end">
                <button 
                  type="button" 
                  onClick={() => setShowTransferModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50 transition"
                >
                  CANCEL
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
                >
                  SAVE TRANSFER REQUEST
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </NurseLayout>

  );
}

