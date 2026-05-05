import { useMemo, useState, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";

function statusPill(status) {
  const base = "px-3 py-1 rounded-full text-[12px] font-medium capitalize text-white";
  const normalized = status?.toLowerCase();
  switch (normalized) {
    case "available": return `${base} bg-[#2EB67D]`;
    case "occupied": return `${base} bg-[#D73F3F]`;
    case "cleaning": return `${base} bg-[#E4A812]`;
    case "reserved": return `${base} bg-[#2D6CDF]`;
    default: return `${base} bg-gray-400`;
  }
}

export default function NurseBedWard() {
  const [beds, setBeds] = useState([]);
  const [allBedsForTransfer, setAllBedsForTransfer] = useState([]);
  const [wardFilter, setWardFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetchBeds();
    fetchAllBedsForTransfer();
  }, []);

  // WHY: This fetch is filtered by nurseId to show ONLY the rooms the current nurse is assigned to (Source of Truth).
  const fetchBeds = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || '';
      
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds?nurseId=${nurseId}`, { headers });
      const mappedBeds = response.data.map(b => ({
        id: b.id,
        bedId: `${b.wardUnit}-${b.bedNumber}`,
        ward: b.wardUnit,
        bed: String(b.bedNumber),
        status: (b.status || "Available").toLowerCase(),
        patient: b.patientName || null,
        patientId: b.patientId || null,
        doctor: b.doctorName || null,
        admission: b.admissionDate || null,
      }));
      setBeds(mappedBeds);
    } catch (error) {
      console.error("Error fetching nurse beds:", error);
    }
  };

  // WHY: This fetch retrieves ALL beds in the hospital so a nurse can see available rooms in OTHER wards for transfers.
  const fetchAllBedsForTransfer = async () => {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      // Call without nurseId to get ALL beds for transfer selection
      const response = await axios.get(`${API_BASE_URL}/api/nurse/beds`, { headers });
      const mapped = response.data.map(b => ({
        id: b.id,
        bedId: `${b.wardUnit}-${b.bedNumber}`,
        ward: b.wardUnit,
        bed: String(b.bedNumber),
        status: (b.status || "Available").toLowerCase(),
      }));
      setAllBedsForTransfer(mapped);
    } catch (error) {
      console.error("Error fetching all beds for transfer:", error);
    }
  };

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const wards = useMemo(() => ["All", ...Array.from(new Set(beds.map((b) => b.ward)))], [beds]);

  const filteredBeds = useMemo(() => {
    return beds.filter((b) => {
      const wardOk = wardFilter === "All" || b.ward === wardFilter;
      const statusOk = statusFilter === "All" || b.status === statusFilter;
      return wardOk && statusOk;
    });
  }, [beds, wardFilter, statusFilter]);

  // Transfer State
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferWard, setTransferWard] = useState("");
  const [transferBed, setTransferBed] = useState("");
  const [doctorApproved, setDoctorApproved] = useState(false);
  const [transferReason, setTransferReason] = useState("");

  function openBed(bed) {
    setSelected(bed);
    setOpen(true);
    setIsTransferring(false);
    resetTransferState();
  }

  function resetTransferState() {
    setTransferWard("");
    setTransferBed("");
    setDoctorApproved(false);
    setTransferReason("");
  }

  // Use ALL beds for transfer options, not just nurse-assigned ones
  const wardOptions = useMemo(() => [...new Set(allBedsForTransfer.map(b => b.ward))].filter(Boolean), [allBedsForTransfer]);
  const availableBedsForWard = useMemo(() => 
    allBedsForTransfer.filter(b => b.ward === transferWard && b.status === "available").map(b => b.bed),
    [allBedsForTransfer, transferWard]
  );

  // WHY: This logic updates the room status in the database AND switches the patient's room record in the Backend.
  async function handleTransfer() {
    if (!transferWard || !transferBed) return alert("Please select a target Ward and Bed.");
    if (!doctorApproved) return alert("Transfer requires doctor approval confirmation.");

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/nurse/transfers`, {
        patientId: selected.patientId,
        patientName: selected.patient,
        fromWard: selected.ward,
        fromBed: selected.bed,
        toWard: transferWard,
        toBed: transferBed,
        reason: transferReason,
        doctorApproved: doctorApproved,
        transferredBy: "Nurse",
      }, { headers });

      alert("Transfer successful!");
      setOpen(false);
      fetchBeds();
      fetchAllBedsForTransfer();
    } catch (error) {
      console.error("Error transferring patient:", error);
      alert("Failed to transfer patient!");
    }
  }

  async function updateStatus(newStatus) {
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const dbStatus = newStatus.charAt(0).toUpperCase() + newStatus.slice(1);

      await axios.put(`${API_BASE_URL}/api/nurse/beds/${selected.id}/status`, { status: dbStatus }, { headers });

      setBeds((prev) =>
        prev.map((b) => (b.id === selected.id ? { ...b, status: newStatus } : b))
      );
      // Also update allBedsForTransfer to keep sync
      setAllBedsForTransfer((prev) =>
        prev.map((b) => (b.id === selected.id ? { ...b, status: newStatus } : b))
      );
      setSelected((p) => ({ ...p, status: newStatus }));
    } catch (error) {
      console.error("Error updating bed status:", error);
      alert("Failed to update bed status!");
    }
  }

  return (
    <NurseLayout title="Room & Ward Management">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="flex flex-wrap items-end gap-6">
          <div className="flex-1 min-w-[180px]">
            <div className="text-sm font-semibold text-gray-700 mb-1.5">Ward</div>
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 bg-white outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm"
            >
              {wards.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <div className="text-sm font-semibold text-gray-700 mb-1.5">Status</div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 bg-white outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm"
            >
              <option value="All">All</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="cleaning">Cleaning</option>
              <option value="reserved">Reserved</option>
            </select>
          </div>
          <button
            onClick={() => { setWardFilter("All"); setStatusFilter("All"); }}
            className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-600 font-medium hover:bg-gray-50 transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-260px)]">
        <div className="overflow-auto flex-1 custom-scrollbar">
          <div className="w-max min-w-full">
            {/* TABLE HEADER */}
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[120px_100px_80px_120px_180px_180px_150px_100px] gap-4 text-[#000000] font-[Poppins] text-[16px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Room ID</div>
              <div>Ward</div>
              <div>Room</div>
              <div className="text-center">Status</div>
              <div>Patient</div>
              <div>Doctor</div>
              <div>Admission</div>
              <div className="text-center">Action</div>
            </div>

            {/* TABLE BODY */}
            <div>
              {filteredBeds.map((b) => (
                <div
                  key={b.id}
                  className="px-6 py-5 grid grid-cols-[120px_100px_80px_120px_180px_180px_150px_100px] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition-colors font-[Poppins] text-[14px] font-normal"
                >
                  <div className="font-semibold">{b.bedId}</div>
                  <div>{b.ward}</div>
                  <div>{b.bed}</div>
                  <div className="text-center">
                    <span className={statusPill(b.status)}>{b.status}</span>
                  </div>
                  <div>{b.patient || "—"}</div>
                  <div>{b.doctor || "—"}</div>
                  <div className="text-sm">{b.admission || "—"}</div>
                  <div className="text-center">
                    <button
                      onClick={() => openBed(b)}
                      className="bg-[#53B4E4] text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#3D56A9] hover:shadow-md active:scale-95 transition-all duration-200"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}

              {filteredBeds.length === 0 && (
                <div className="text-center py-16 text-gray-400 font-medium">
                  No beds match the selected filters.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bed Detail Modal */}
      <Modal
        isOpen={open}
        title={selected ? `Room Details — ${selected.bedId}` : "Room Details"}
        onClose={() => setOpen(false)}
      >
        {!selected ? null : (
          <div className="space-y-6">
            {!isTransferring ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                  <div className="font-medium text-gray-600">Current Status</div>
                  <span className={statusPill(selected.status)}>
                    {selected.status}
                  </span>
                </div>

                {selected.status === "occupied" ? (
                  <div className="bg-blue-50/50 rounded-xl p-5 border border-blue-100">
                    <div className="flex justify-between items-center mb-3">
                      <div className="font-semibold text-blue-900">Occupancy Details</div>
                      <button 
                        onClick={() => setIsTransferring(true)}
                        className="text-xs bg-white border border-blue-200 text-blue-600 px-3 py-1 rounded-lg font-bold hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                      >
                        Transfer Patient
                      </button>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm flex justify-between">
                        <span className="text-gray-500">Patient</span>
                        <b className="text-gray-900">{selected.patient} ({selected.patientId})</b>
                      </div>
                      <div className="text-sm flex justify-between">
                        <span className="text-gray-500">Doctor</span>
                        <b className="text-gray-900">{selected.doctor || "—"}</b>
                      </div>
                      <div className="text-sm flex justify-between">
                        <span className="text-gray-500">Admission</span>
                        <b className="text-gray-900">{selected.admission || "—"}</b>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-xl p-6 text-center">
                    <div className="text-gray-400 text-4xl mb-2">🛏️</div>
                    <div className="text-sm text-gray-500 font-medium">No patient is currently assigned to this bed.</div>
                  </div>
                )}

                <div>
                  <div className="font-semibold text-gray-800 mb-3">Update Status</div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => updateStatus("available")}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition ${selected.status === 'available' ? 'bg-green-50 border-green-200 text-green-700 ring-2 ring-green-500/20' : 'hover:bg-gray-50 border-gray-200 text-gray-600'}`}
                    >
                      Available
                    </button>
                    <button
                      onClick={() => updateStatus("occupied")}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition ${selected.status === 'occupied' ? 'bg-red-50 border-red-200 text-red-700 ring-2 ring-red-500/20' : 'hover:bg-gray-50 border-gray-200 text-gray-600'}`}
                    >
                      Occupied
                    </button>
                    <button
                      onClick={() => updateStatus("cleaning")}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition ${selected.status === 'cleaning' ? 'bg-orange-50 border-orange-200 text-orange-700 ring-2 ring-orange-500/20' : 'hover:bg-gray-50 border-gray-200 text-gray-600'}`}
                    >
                      Cleaning
                    </button>
                    <button 
                      onClick={() => updateStatus("reserved")}
                      className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition ${selected.status === 'reserved' ? 'bg-blue-50 border-blue-200 text-blue-700 ring-2 ring-blue-500/20' : 'hover:bg-gray-50 border-gray-200 text-gray-600'}`}
                    >
                      Reserved
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200">
                  <button className="px-6 py-2.5 rounded-xl bg-[#53B4E4] text-white font-medium hover:bg-labBlueHover transition shadow-md" onClick={() => setOpen(false)}>
                    Done
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className="flex items-center gap-2 text-blue-600 font-bold mb-2 cursor-pointer hover:underline" onClick={() => setIsTransferring(false)}>
                   ← Back to Details
                </div>
                
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                   <div className="text-xs font-bold text-gray-400 uppercase mb-1">Transferring Patient</div>
                   <div className="font-bold text-gray-800">{selected.patient}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">Target Ward</label>
                    <select
                      value={transferWard}
                      onChange={(e) => { setTransferWard(e.target.value); setTransferBed(""); }}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue transition"
                    >
                      <option value="">Select Ward</option>
                      {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">Target Room</label>
                    <select
                      value={transferBed}
                      disabled={!transferWard}
                      onChange={(e) => setTransferBed(e.target.value)}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-labBlue disabled:bg-gray-100 transition"
                    >
                      <option value="">Select Room</option>
                      {availableBedsForWard.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                   <label className="text-xs font-bold text-gray-500 uppercase block mb-1.5">Reason for Transfer</label>
                   <textarea
                     value={transferReason}
                     onChange={(e) => setTransferReason(e.target.value)}
                     rows={3}
                     placeholder="Enter reason..."
                     className="w-full rounded-xl border border-gray-300 px-4 py-2 outline-none focus:ring-2 focus:ring-labBlue resize-none transition"
                   />
                </div>

                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 hover:bg-white transition">
                  <input
                    type="checkbox"
                    checked={doctorApproved}
                    onChange={(e) => setDoctorApproved(e.target.checked)}
                    className="w-5 h-5 accent-labBlue rounded"
                  />
                  <span className="text-sm font-semibold text-gray-700">Doctor Approval Confirmed</span>
                </label>

                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button 
                    onClick={() => setIsTransferring(false)}
                    className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-600 font-bold hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleTransfer}
                    className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold shadow-md hover:bg-blue-700 transition active:scale-95"
                  >
                    Confirm Transfer
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}

