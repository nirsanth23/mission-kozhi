import { useMemo, useState } from "react";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";

const initialBeds = [
  { id: "G-24-101", ward: "G-24", bed: "101", status: "available" },
  { id: "G-24-102", ward: "G-24", bed: "102", status: "occupied", patient: "Jane Doe", doctor: "Dr A Sharma", admission: "2024-03-08" },
  { id: "G-24-103", ward: "G-24", bed: "103", status: "cleaning" },
  { id: "G-24-104", ward: "G-24", bed: "104", status: "reserved" },
  { id: "ICU-1-101", ward: "ICU-1", bed: "101", status: "occupied", patient: "Charles", doctor: "Dr Thirumaran", admission: "2024-03-01" },
  { id: "ICU-2-101", ward: "ICU-2", bed: "101", status: "available" },
];

function statusStyle(status) {
  switch (status) {
    case "available":
      return "bg-[#27AE60] text-white";
    case "occupied":
      return "bg-[#EB3B3B] text-white";
    case "cleaning":
      return "bg-[#E89C1D] text-white";
    case "reserved":
      return "bg-gray-700 text-white";
    default:
      return "bg-gray-200 text-black";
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
      <div className="bg-white rounded-2xl border shadow-sm p-6 mb-6">
        <div className="grid grid-cols-12 gap-4 items-end">
          <div className="col-span-4">
            <div className="text-sm font-semibold mb-2">Ward</div>
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-full rounded-xl border px-4 py-3 bg-[#EAF2F9] outline-none focus:ring-2 focus:ring-[#53B4E4]"
            >
              {wards.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-4">
            <div className="text-sm font-semibold mb-2">Status</div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border px-4 py-3 bg-[#EAF2F9] outline-none focus:ring-2 focus:ring-[#53B4E4]"
            >
              <option value="All">All</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="cleaning">Cleaning</option>
              <option value="reserved">Reserved</option>
            </select>
          </div>

          <div className="col-span-4 flex justify-end">
            <button
              onClick={() => {
                setWardFilter("All");
                setStatusFilter("All");
              }}
              className="px-6 py-3 rounded-xl border hover:bg-gray-100"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Bed grid */}
      <div className="bg-white rounded-2xl border shadow-sm p-6">
        <div className="text-lg font-bold mb-4">Beds</div>

        <div className="grid grid-cols-4 gap-6">
          {filteredBeds.map((b) => (
            <button
  key={b.id}
  onClick={() => openBed(b)}
  className="rounded-2xl border p-5 text-left hover:shadow-md transition bg-[#F9F9F9]"
>
  <div className="font-extrabold text-xl">{b.id}</div>

  <div className="mt-3">
    <span
      className={`inline-block px-4 py-2 rounded-full text-sm font-semibold capitalize ${statusStyle(
        b.status
      )}`}
    >
      {b.status}
    </span>
  </div>

  <div className="mt-3 text-sm text-gray-600">
    Ward: <b>{b.ward}</b> • Bed: <b>{b.bed}</b>
  </div>
</button>

          ))}
        </div>
      </div>

      {/* Bed popup */}
      <Modal
        open={open}
        title={selected ? `Bed Details — ${selected.id}` : "Bed Details"}
        onClose={() => setOpen(false)}
      >
        {!selected ? null : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold">Current Status</div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${statusStyle(selected.status)}`}>
                {selected.status}
              </span>
            </div>

            {selected.status === "occupied" ? (
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="font-semibold mb-2">Occupancy Details</div>
                <div className="text-sm text-gray-700">Patient: <b>{selected.patient}</b></div>
                <div className="text-sm text-gray-700">Doctor: <b>{selected.doctor}</b></div>
                <div className="text-sm text-gray-700">Admission Date: <b>{selected.admission}</b></div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700">
                No patient is currently assigned to this bed.
              </div>
            )}

            <div className="font-semibold">Update Status (Prototype)</div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => updateStatus("available")}
                className="px-4 py-2 rounded-xl border hover:bg-gray-100"
              >
                Available
              </button>
              <button
                onClick={() => updateStatus("occupied")}
                className="px-4 py-2 rounded-xl border hover:bg-gray-100"
              >
                Occupied
              </button>
              <button
                onClick={() => updateStatus("cleaning")}
                className="px-4 py-2 rounded-xl border hover:bg-gray-100"
              >
                Cleaning
              </button>
              <button
                onClick={() => updateStatus("reserved")}
                className="px-4 py-2 rounded-xl border hover:bg-gray-100"
              >
                Reserved
              </button>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button className="px-4 py-2 rounded-xl border" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </NurseLayout>
  );
}
