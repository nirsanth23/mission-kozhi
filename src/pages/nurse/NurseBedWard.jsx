import { useMemo, useState } from "react";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";

const initialBeds = [
  { id: "G-24-101", ward: "G-24", bed: "101", status: "available" },
  { id: "G-24-102", ward: "G-24", bed: "102", status: "occupied", patient: "Jane Doe", doctor: "Dr. Perera", admission: "2024-03-08" },
  { id: "G-24-103", ward: "G-24", bed: "103", status: "cleaning" },
  { id: "G-24-104", ward: "G-24", bed: "104", status: "reserved" },
  { id: "ICU-1-101", ward: "ICU-1", bed: "101", status: "occupied", patient: "Charles", doctor: "Dr. Perera", admission: "2024-03-01" },
  { id: "ICU-2-101", ward: "ICU-2", bed: "101", status: "available" },
];

function statusPill(status) {
  const base = "px-3 py-1 rounded-full text-[12px] font-medium capitalize text-white";
  switch (status) {
    case "available": return `${base} bg-[#2EB67D]`;
    case "occupied": return `${base} bg-[#D73F3F]`;
    case "cleaning": return `${base} bg-[#E4A812]`;
    case "reserved": return `${base} bg-[#2D6CDF]`;
    default: return `${base} bg-gray-400`;
  }
}

export default function NurseBedWard() {
  const [beds, setBeds] = useState(initialBeds);
  const [wardFilter, setWardFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const wards = useMemo(() => ["All", ...Array.from(new Set(beds.map((b) => b.ward)))], [beds]);

  const filteredBeds = useMemo(() => {
    return beds.filter((b) => {
      const wardOk = wardFilter === "All" || b.ward === wardFilter;
      const statusOk = statusFilter === "All" || b.status === statusFilter;
      return wardOk && statusOk;
    });
  }, [beds, wardFilter, statusFilter]);

  function openBed(bed) {
    setSelected(bed);
    setOpen(true);
  }

  function updateStatus(newStatus) {
    setBeds((prev) =>
      prev.map((b) => (b.id === selected.id ? { ...b, status: newStatus } : b))
    );
    setSelected((p) => ({ ...p, status: newStatus }));
  }

  return (
    <NurseLayout title="Bed & Ward Management">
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
              <div>Bed ID</div>
              <div>Ward</div>
              <div>Bed</div>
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
                  <div className="font-semibold">{b.id}</div>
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
        open={open}
        title={selected ? `Bed Details — ${selected.id}` : "Bed Details"}
        onClose={() => setOpen(false)}
      >
        {!selected ? null : (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
              <div className="font-medium text-gray-600">Current Status</div>
              <span className={statusPill(selected.status)}>
                {selected.status}
              </span>
            </div>

            {selected.status === "occupied" ? (
              <div className="bg-blue-50/50 rounded-xl p-5 border border-blue-100">
                <div className="font-semibold text-blue-900 mb-3">Occupancy Details</div>
                <div className="space-y-2">
                  <div className="text-sm flex justify-between">
                    <span className="text-gray-500">Patient</span>
                    <b className="text-gray-900">{selected.patient}</b>
                  </div>
                  <div className="text-sm flex justify-between">
                    <span className="text-gray-500">Doctor</span>
                    <b className="text-gray-900">{selected.doctor}</b>
                  </div>
                  <div className="text-sm flex justify-between">
                    <span className="text-gray-500">Admission</span>
                    <b className="text-gray-900">{selected.admission}</b>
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
              <button className="px-6 py-2.5 rounded-xl bg-labBlue text-white font-medium hover:bg-labBlueHover transition shadow-md" onClick={() => setOpen(false)}>
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}
