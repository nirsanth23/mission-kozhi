import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, MoreVertical, ArrowRightLeft, ClipboardCheck, FileEdit, XCircle,
  Grid3X3, List, X, Info, Wrench, Eye
} from "lucide-react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";

export default function PatientDischargeBeds() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [showContextMenu, setShowContextMenu] = useState(null);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Database-driven beds
  const [beds, setBeds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Transfer form state
  const [transferDate, setTransferDate] = useState("11/20/2024");
  const [transferTime, setTransferTime] = useState("02:30 PM");
  const [transferType, setTransferType] = useState("Internal Ward Transfer");
  const [transferReason, setTransferReason] = useState("");
  const [selectedTransferBed, setSelectedTransferBed] = useState(null);
  const [toWard, setToWard] = useState("");
  const [toBed, setToBed] = useState("");

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers, session };
  };

  const fetchBeds = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      setBeds(response.data);
    } catch (error) {
      console.error("Failed to fetch beds for discharge grid:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBeds();
  }, []);

  const wardsList = useMemo(() => {
    return [...new Set(beds.map(b => b.wardUnit))];
  }, [beds]);

  const bedsInSelectedWard = useMemo(() => {
    if (!toWard) return [];
    return beds.filter(b => b.wardUnit === toWard && ((b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant"));
  }, [beds, toWard]);

  const handleSaveTransfer = async () => {
    if (!selectedTransferBed || !toWard || !toBed) {
      alert("Please select destination ward and bed details.");
      return;
    }
    const { API_BASE_URL, headers, session } = getApiConfig();
    const username = session.username || "nurse";
    const payload = {
      patientId: selectedTransferBed.patientId,
      patientName: selectedTransferBed.patient,
      fromWard: selectedTransferBed.wardUnit,
      fromBed: String(selectedTransferBed.bedNumber),
      toWard: toWard,
      toBed: toBed,
      reason: transferReason,
      doctorApproved: true,
      transferredBy: username
    };

    try {
      await axios.post(`${API_BASE_URL}/api/nurse/transfers`, payload, { headers });
      alert("✅ Patient transferred successfully!");
      setShowTransferModal(false);
      fetchBeds();
      setSelectedTransferBed(null);
      setToWard("");
      setToBed("");
      setTransferReason("");
    } catch (e) {
      console.error("Transfer failed:", e);
      alert("Error transferring patient: " + (e.response?.data || e.message));
    }
  };

  const filters = useMemo(() => {
    const all = beds.length;
    const vacant = beds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;
    const occupied = beds.filter(b => (b.status || "").toLowerCase() === "occupied").length;
    const reserved = beds.filter(b => (b.status || "").toLowerCase() === "reserved").length;
    const retained = beds.filter(b => (b.status || "").toLowerCase() === "retained").length;
    const maintenance = beds.filter(b => (b.status || "").toLowerCase() === "maintenance").length;
    return [
      { label: "All", count: all },
      { label: "Vacant", count: vacant },
      { label: "Occupied", count: occupied },
      { label: "Reserved", count: reserved, zeroPrefix: true },
      { label: "Retained", count: retained, zeroPrefix: true },
      { label: "Maintenance", count: maintenance, zeroPrefix: true }
    ];
  }, [beds]);

  const mappedBeds = useMemo(() => {
    return beds.map(b => {
      const isOccupied = (b.status || "").toLowerCase() === "occupied" || (b.status || "").toLowerCase() === "urgent" || (b.status || "").toLowerCase() === "critical";
      const isVacant = (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant";
      const isMaint = (b.status || "").toLowerCase() === "maintenance";
      const isRes = (b.status || "").toLowerCase() === "reserved";

      let type = "vacant";
      if (isOccupied) type = "occupied";
      else if (isMaint) type = "maintenance";
      else if (isRes) type = "reserved";

      let statusColor = "bg-[#061E8A] text-white";
      if (isMaint) statusColor = "bg-gray-500 text-white";
      else if (isRes) statusColor = "bg-orange-500 text-white";
      else if ((b.status || "").toLowerCase() === "urgent") statusColor = "bg-red-600 text-white";

      return {
        id: b.id,
        bedNumber: b.bedNumber,
        bedCode: b.wardUnit + "-" + b.bedNumber,
        patient: b.patientName,
        patientId: b.patientId,
        inpatientId: b.inpatientId,
        wardUnit: b.wardUnit,
        status: b.status ? b.status.toUpperCase() : "AVAILABLE",
        statusColor,
        age: "Age/Sex: N/A",
        admitted: b.admissionDate || "N/A",
        attending: b.doctorName || "Attending Physician",
        type,
        hasDetails: isOccupied,
        hasMenu: isOccupied,
        maintText: "Under routine sanitation & sterilization",
        estReady: "EST. READY: 6:00 PM"
      };
    });
  }, [beds]);

  const filteredBeds = useMemo(() => {
    if (activeFilter === "All") return mappedBeds;
    if (activeFilter === "Vacant") return mappedBeds.filter(b => b.type === "vacant");
    return mappedBeds.filter(b => b.type === activeFilter.toLowerCase());
  }, [mappedBeds, activeFilter]);

  const contextMenuItems = [
    { icon: ArrowRightLeft, label: "Bed Transfer", action: "transfer" },
    { icon: ClipboardCheck, label: "Mark for Discharge", action: "discharge" },
    { icon: FileEdit, label: "Update Case Details", action: "update" },
    { icon: XCircle, label: "Cancel Admission", action: "cancel", danger: true }
  ];

  const handleContextAction = async (action, bed) => {
    setShowContextMenu(null);
    if (action === "transfer") {
      setSelectedTransferBed(bed);
      setToWard(bed.wardUnit);
      setShowTransferModal(true);
    } else if (action === "discharge") {
      if (bed.patientId) {
        navigate(`/nurse/discharge-management?patientId=${bed.patientId}`);
      } else {
        alert("Patient ID not found for this bed.");
      }
    } else if (action === "update") {
      const newDiag = prompt(`Update Diagnosis for ${bed.patient}:`, bed.diagnosis || "");
      if (newDiag !== null && newDiag !== bed.diagnosis) {
        if (!bed.inpatientId) {
          alert("Inpatient ID not found.");
          return;
        }
        const { API_BASE_URL, headers } = getApiConfig();
        try {
          const res = await axios.get(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { headers });
          const currentInpatient = res.data;
          currentInpatient.diagnosis = newDiag;
          await axios.put(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, currentInpatient, { headers });
          alert("✅ Patient diagnosis updated successfully!");
          fetchBeds();
        } catch (err) {
          console.error("Failed to update case details:", err);
          alert("Failed to update case details.");
        }
      }
    } else if (action === "cancel") {
      if (window.confirm(`Are you sure you want to cancel the admission for ${bed.patient}? This will delete the admission record and set the bed status to Available.`)) {
        if (!bed.inpatientId) {
          alert("Inpatient ID not found.");
          return;
        }
        const { API_BASE_URL, headers } = getApiConfig();
        try {
          await axios.delete(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { headers });
          alert("✅ Admission cancelled successfully!");
          fetchBeds();
        } catch (err) {
          console.error("Failed to cancel admission:", err);
          alert("Failed to cancel admission.");
        }
      }
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4">
        {/* Breadcrumb */}
        <p className="text-xs font-semibold text-[#061E8A] tracking-wide">patient discharge</p>

        {/* ─── Filter Tabs + View Toggle ─── */}
        <div className="flex justify-between items-center">
          <div className="flex gap-2">
            {filters.map(f => (
              <button
                key={f.label}
                onClick={() => setActiveFilter(f.label)}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                  activeFilter === f.label
                    ? "bg-[#061E8A] text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {f.label}
                <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                  activeFilter === f.label ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                }`}>
                  {f.zeroPrefix && f.count < 10 ? `0${f.count}` : f.count}
                </span>
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setViewMode("grid")}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${viewMode === "grid" ? "border-[#061E8A] bg-blue-50" : "border-gray-200"}`}
            >
              <Grid3X3 size={14} className={viewMode === "grid" ? "text-[#061E8A]" : "text-gray-400"} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center ${viewMode === "list" ? "border-[#061E8A] bg-blue-50" : "border-gray-200"}`}
            >
              <List size={14} className={viewMode === "list" ? "text-[#061E8A]" : "text-gray-400"} />
            </button>
          </div>
        </div>

        {/* ─── Bed Cards Grid ─── */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <p className="text-[#061E8A] font-semibold animate-pulse">Loading beds...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {filteredBeds.map((bed, idx) => (
              <div
                key={bed.id}
                className={`rounded-2xl border p-4 min-h-[140px] relative transition hover:shadow-md ${
                  bed.type === "vacant" ? "border-dashed border-gray-300 bg-white" :
                  bed.type === "maintenance" ? "border-gray-200 bg-gray-50" :
                  showContextMenu === idx ? "border-[#061E8A] border-2 bg-white shadow-lg" :
                  "border-gray-200 bg-white"
                }`}
              >
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div>
                    {bed.patient && <p className="text-sm font-bold text-gray-900">{bed.patient}</p>}
                    {bed.status && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[8px] font-bold px-2 py-0.5 rounded ${bed.statusColor}`}>{bed.status}</span>
                        <span className="text-[10px] text-gray-400">BED #{bed.bedCode}</span>
                      </div>
                    )}
                  </div>
                  {bed.hasMenu && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowContextMenu(showContextMenu === idx ? null : idx); }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <MoreVertical size={16} />
                    </button>
                  )}
                </div>

                {/* Context Menu */}
                {showContextMenu === idx && (
                  <div className="absolute top-12 left-2 z-20 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 w-52">
                    {contextMenuItems.map((item, i) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={i}
                          onClick={() => handleContextAction(item.action, bed)}
                          className={`flex items-center gap-3 w-full px-4 py-2.5 text-xs font-semibold hover:bg-gray-50 transition text-left ${
                            item.danger ? "text-red-600" : "text-gray-700"
                          }`}
                        >
                          <Icon size={14} />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Vacant */}
                {bed.type === "vacant" && (
                  <div className="flex flex-col items-center justify-center h-full py-4">
                    <div className="w-10 h-10 rounded-full border-2 border-dashed border-gray-300 flex items-center justify-center mb-2">
                      <Plus size={18} className="text-gray-400" />
                    </div>
                    <p className="text-[10px] text-gray-400 font-semibold">BED #{bed.bedCode}</p>
                    <p className="text-xs text-gray-500 font-bold mt-0.5">Vacant</p>
                    <button onClick={() => navigate("/nurse/admissions")} className="mt-2 px-3 py-1.5 border border-gray-200 rounded-lg text-[10px] font-bold text-gray-500 hover:bg-gray-50 uppercase tracking-wider">
                      ASSIGN PATIENT
                    </button>
                  </div>
                )}

                {/* Occupied with details */}
                {bed.hasDetails && (
                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-gray-400 font-semibold">Age / Sex</span>
                      <span className="text-gray-700 font-bold">{bed.age}</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-gray-400 font-semibold">Admitted</span>
                      <span className="text-gray-700 font-bold">{bed.admitted}</span>
                    </div>
                    {bed.attending && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-400 font-semibold">Attending</span>
                        <span className="text-[#061E8A] font-bold">{bed.attending}</span>
                      </div>
                    )}
                    {bed.bedCode === "ICU-06" && (
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className="text-orange-500">🔔</span>
                        <button className="text-[10px] font-bold text-[#061E8A] uppercase tracking-wider hover:underline">VIEW VITALS</button>
                      </div>
                    )}
                  </div>
                )}

                {/* Maintenance */}
                {bed.type === "maintenance" && (
                  <div className="flex flex-col items-center justify-center py-4 text-center">
                    <p className="text-sm font-bold text-gray-900 mb-1">Maintenance</p>
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className={`text-[8px] font-bold px-2 py-0.5 rounded ${bed.statusColor}`}>{bed.status}</span>
                      <span className="text-[10px] text-gray-400">BED #{bed.bedCode}</span>
                    </div>
                    <Wrench size={24} className="text-gray-400 my-2" />
                    <p className="text-[10px] text-gray-500 leading-relaxed">{bed.maintText}</p>
                    <p className="text-[9px] text-gray-400 font-bold mt-2 uppercase">{bed.estReady}</p>
                  </div>
                )}

                {/* Reserved */}
                {bed.type === "reserved" && (
                  <div className="mt-3 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-gray-400 font-semibold">Age / Sex</span>
                      <span className="text-gray-700 font-bold">{bed.age}</span>
                    </div>
                    <div className="flex items-center text-[10px] mt-1">
                      <span className="text-gray-400 font-semibold">Reserved For:</span>
                      <span className="text-[#061E8A] font-bold ml-1">{bed.reserved}</span>
                    </div>
                  </div>
                )}

                {/* Simple occupied (Anand Nair) */}
                {bed.hasMenu && !bed.hasDetails && bed.type === "occupied" && (
                  <div className="mt-3">
                    {!bed.status && (
                      <p className="text-[10px] text-gray-400 font-semibold">BED #{bed.bedCode}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Bed Transfer Modal ─── */}
      {showTransferModal && selectedTransferBed && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden animate-fade-in">
            {/* Modal Header */}
            <div className="bg-[#061E8A] text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-lg">Bed Transfer Request</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-white hover:text-gray-200">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Patient Info Bar */}
              <div className="bg-[#F8FAFC] rounded-xl border border-gray-200 p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-[#061E8A] flex items-center justify-center text-white font-bold text-sm">
                  {selectedTransferBed.patient ? selectedTransferBed.patient.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "PT"}
                </div>
                <div className="grid grid-cols-4 gap-4 flex-1">
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">PATIENT NAME</p>
                    <p className="text-sm font-black text-[#061E8A] truncate">{selectedTransferBed.patient}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">MRN / ID</p>
                    <p className="text-sm font-bold text-gray-700">{selectedTransferBed.patientId}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">CURRENT BED</p>
                    <p className="text-sm font-bold text-gray-700">WARD {selectedTransferBed.wardUnit}, BED {selectedTransferBed.bedNumber}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">ADMISSION DATE</p>
                    <p className="text-sm font-bold text-gray-700 truncate">{selectedTransferBed.admitted}</p>
                  </div>
                </div>
              </div>

              {/* Transfer Details */}
              <div>
                <h4 className="text-sm font-black text-[#061E8A] flex items-center gap-2 mb-4">
                  <ArrowRightLeft size={16} /> Transfer details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Requested Date</label>
                    <input type="text" value={transferDate} onChange={e => setTransferDate(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Requested Time</label>
                    <input type="text" value={transferTime} onChange={e => setTransferTime(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Transfer Type</label>
                    <select value={transferType} onChange={e => setTransferType(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none">
                      <option>Internal Ward Transfer</option>
                      <option>External Transfer</option>
                      <option>ICU Transfer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Transfer Request Status</label>
                    <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="font-semibold text-gray-700">Pre-Approved (Attending)</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Reason for Transfer</label>
                  <textarea
                    placeholder="Specify clinical reason for bed movement..."
                    value={transferReason}
                    onChange={e => setTransferReason(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                  />
                </div>
              </div>

              {/* Destination Bed Details */}
              <div>
                <h4 className="text-sm font-black text-[#061E8A] flex items-center gap-2 mb-4">
                  🏥 Destination Bed Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Destination Ward</label>
                    <select 
                      value={toWard} 
                      onChange={e => { setToWard(e.target.value); setToBed(""); }} 
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none cursor-pointer"
                    >
                      <option value="">-- Choose Ward --</option>
                      {wardsList.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Destination Bed</label>
                    <select 
                      value={toBed} 
                      onChange={e => setToBed(e.target.value)} 
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none cursor-pointer"
                      disabled={!toWard}
                    >
                      <option value="">-- Choose Vacant Bed --</option>
                      {bedsInSelectedWard.map(b => (
                        <option key={b.id} value={b.bedNumber}>Bed {b.bedNumber} ({b.roomType})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Info Note */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-2.5">
                <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700 leading-relaxed">
                  Note: Patient monitoring vitals must be synced and equipment recalibrated upon successful physical transfer. Ensure all nursing handover notes are completed in the Ward Management module.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  onClick={() => setShowTransferModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 transition uppercase tracking-wider"
                >
                  CANCEL
                </button>
                <button 
                  onClick={handleSaveTransfer}
                  className="px-6 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition uppercase tracking-wider"
                >
                  SAVE TRANSFER REQUEST
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}
