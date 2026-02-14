import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import NurseLayout from "../../components/layout/NurseLayout";
import Modal from "../../components/common/Modal";
import { dashboardSummary, appointments as seed } from "../../services/nurseService";

function StatCard({ title, value, onClick }) {
  return (
    <div
      onClick={onClick}
      className="bg-[#F1F1F1] rounded-[28px] px-10 py-8 cursor-pointer hover:shadow-md transition"
    >
      <div className="text-[15px] font-semibold text-center">{title}</div>
      <div className="text-[56px] leading-none font-extrabold text-center mt-4">{value}</div>
    </div>
  );
}

function SimpleCalendar({ selectedDay, onSelectDay }) {
  const days = Array.from({ length: 30 }, (_, i) => i + 1);

  return (
    <div className="bg-white rounded-2xl border shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="font-semibold text-[15px]">April 2025</div>
        <div className="flex items-center gap-2 text-lg">
          <button className="px-2 rounded hover:bg-gray-100">‹</button>
          <button className="px-2 rounded hover:bg-gray-100">›</button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-xs text-gray-400 mb-2">
        {["SUN","MON","TUE","WED","THU","FRI","SAT"].map(d => (
          <div key={d} className="text-center py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-sm">
        {days.map((d) => {
          const active = d === selectedDay;
          return (
            <div
              key={d}
              onClick={() => onSelectDay(d)}
              className={`h-9 flex items-center justify-center rounded-full cursor-pointer
                ${active ? "bg-[#53B4E4] text-white font-semibold" : "hover:bg-gray-100"}
              `}
            >
              {d}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function NurseDashboard() {
  const navigate = useNavigate();

  const [selectedDay, setSelectedDay] = useState(1);
  const [rows, setRows] = useState(seed);
  const [modal, setModal] = useState({ open: false, type: "", row: null });

  const filteredRows = useMemo(() => {
    // simple “logic”: day 29 shows only March 29 rows, otherwise March 26 rows
    if (selectedDay === 29) return rows.filter(r => r.date.includes("29"));
    return rows.filter(r => r.date.includes("26"));
  }, [rows, selectedDay]);

  function openEdit(row) {
    setModal({ open: true, type: "edit", row });
  }

  function openDelete(row) {
    setModal({ open: true, type: "delete", row });
  }

  function confirmDelete() {
    setRows(prev => prev.filter(x => x.no !== modal.row.no));
    setModal({ open: false, type: "", row: null });
  }

  return (
    <NurseLayout title="">
      <div className="flex items-start justify-between mb-4">
        <div className="text-3xl font-extrabold">Dashboard</div>
      </div>

      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-8">
          <div className="grid grid-cols-2 gap-5">
            <StatCard
              title="Patient Under Care"
              value={dashboardSummary.patientUnderCare}
              onClick={() => navigate("/nurse/admissions")}
            />
            <StatCard
              title="Pending Vital Updates"
              value={dashboardSummary.pendingVitals}
              onClick={() => navigate("/nurse/vitals")}
            />
            <StatCard
              title="Bed Occupancy Percentage"
              value={dashboardSummary.bedOccupancy}
              onClick={() => navigate("/nurse/beds")}
            />
            <StatCard
              title="Urgent Tasks or Alerts"
              value={dashboardSummary.urgentTasks}
              onClick={() => navigate("/nurse/notifications")}
            />
          </div>
        </div>

        <div className="col-span-4">
          <SimpleCalendar selectedDay={selectedDay} onSelectDay={setSelectedDay} />
        </div>
      </div>

      <div className="mt-8">
        <div className="font-semibold mb-3">Upcoming Appointment Queue – Today</div>

        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-[#F1F1F1] text-sm font-semibold grid grid-cols-12 gap-2">
            <div className="col-span-1">No</div>
            <div className="col-span-2">Patient ID</div>
            <div className="col-span-3">Patient Name</div>
            <div className="col-span-3">Doctor Name</div>
            <div className="col-span-2">Date</div>
            <div className="col-span-1">Time</div>
          </div>

          <div className="max-h-[260px] overflow-y-auto">
            {filteredRows.map((r) => (
              <div key={r.no} className="px-4 py-4 text-sm grid grid-cols-12 gap-2 border-t items-center text-[#1D242E]">
                <div className="col-span-1">{r.no}</div>
                <div className="col-span-2">{r.pid}</div>
                <div className="col-span-3">{r.name}</div>
                <div className="col-span-3">{r.doctor}</div>
                <div className="col-span-2">{r.date}</div>

                <div className="col-span-1 flex items-center justify-between gap-2">
                  <span>{r.time}</span>
                  <span className="flex items-center gap-3">
                    <button onClick={() => openEdit(r)} className="text-[#E4A812] hover:opacity-80">✎</button>
                    <button onClick={() => openDelete(r)} className="text-[#C40E0E] hover:opacity-80">🗑</button>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={modal.open}
        title={modal.type === "delete" ? "Delete Appointment" : "Edit Appointment"}
        onClose={() => setModal({ open: false, type: "", row: null })}
      >
        {modal.type === "delete" ? (
          <>
            <div className="mb-4">
              Delete appointment for <b>{modal.row?.name}</b>?
            </div>
            <div className="flex justify-end gap-3">
              <button className="px-4 py-2 rounded-lg border" onClick={() => setModal({ open: false, type: "", row: null })}>
                Cancel
              </button>
              <button className="px-4 py-2 rounded-lg bg-[#C40E0E] text-white" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="text-sm text-gray-600 mb-4">
              Prototype mode: edit will be connected to backend later.
            </div>
            <div className="flex justify-end">
              <button className="px-4 py-2 rounded-lg bg-[#53B4E4] text-white" onClick={() => setModal({ open: false, type: "", row: null })}>
                OK
              </button>
            </div>
          </>
        )}
      </Modal>
    </NurseLayout>
  );
}
