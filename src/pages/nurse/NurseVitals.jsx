import NurseLayout from "../../components/layout/NurseLayout";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function NurseVitals() {
  const navigate = useNavigate();

  const initialRows = [
    { id: "HMS-18", name: "Jane", doctor: "Dr. Thirumaran", wardBed: "G-24 / 101", last: "2025/5/10", status: "normal" },
    { id: "HMS-12", name: "Charles", doctor: "Dr. Thirumaran", wardBed: "ICU-1 / 101", last: "2025", status: "critical" },
    { id: "HMS-9", name: "Antony", doctor: "Dr. Thirumaran", wardBed: "G-24 / 102", last: "March 26, 2025", status: "missed" },
    { id: "HMS-8", name: "Mark", doctor: "Dr. Thirumaran", wardBed: "G-24 / 103", last: "March 26, 2025", status: "critical" },
    { id: "HMS-2", name: "Mano", doctor: "Dr. Thirumaran", wardBed: "G-24 / 104", last: "March 26, 2025", status: "normal" },
    { id: "HMS-238", name: "Andrew", doctor: "Dr. Thirumaran", wardBed: "G-24 / 105", last: "March 26, 2025", status: "missed" },
    { id: "HMS-223", name: "Dhanu", doctor: "Dr. Thirumaran", wardBed: "G-24 / 106", last: "March 26, 2025", status: "critical" },
    { id: "HMS-167", name: "Jospeph", doctor: "Dr. Thirumaran", wardBed: "G-24 / 107", last: "March 26, 2025", status: "normal" },
    { id: "HMS-129", name: "Varadha", doctor: "Dr. Thirumaran", wardBed: "G-24 / 108", last: "March 26, 2025", status: "missed" },
    { id: "HMS-48", name: "Vidyut", doctor: "Dr. Thirumaran", wardBed: "G-24 / 109", last: "March 26, 2025", status: "critical" },
  ];

  const [rows, setRows] = useState(initialRows);

  function changeStatus(id, newStatus) {
    setRows(prev =>
      prev.map(r => (r.id === id ? { ...r, status: newStatus } : r))
    );
  }

  return (
    <NurseLayout title="Vitals & Monitoring">
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        
        {/* TABLE HEADER - 12 Column Grid */}
        <div className="bg-[#F1F1F1] px-6 py-4 font-semibold grid grid-cols-12 gap-3 text-[#1D242E]">
          <div className="col-span-2">Patient ID</div>
          <div className="col-span-2">Patient Name</div>
          <div className="col-span-2">Doctor Name</div>
          <div className="col-span-2">Ward / Bed</div>
          <div className="col-span-2">Last Vitals Recorded</div>
          <div className="col-span-2 text-center">Status & Action</div>
        </div>

        {/* TABLE BODY */}
        <div className="max-h-[520px] overflow-y-auto">
          {rows.map((r) => (
            <div
              key={r.id}
              className="px-6 py-5 grid grid-cols-12 gap-3 items-center border-t text-[#1D242E] hover:bg-gray-50 transition"
            >
              <div className="col-span-2 font-medium">{r.id}</div>
              <div className="col-span-2">{r.name}</div>
              <div className="col-span-2">{r.doctor}</div>
              <div className="col-span-2 text-gray-500">{r.wardBed}</div>
              <div className="col-span-2 text-sm">{r.last}</div>

              {/* COMBINED STATUS & ADD BUTTON COLUMN */}
              <div className="col-span-2 flex flex-col items-center gap-3">
                {/* Status Toggle Buttons */}
                <div className="flex gap-1">
                  {["normal", "critical", "missed"].map((s) => {
                    const activeStyles = {
                      normal: "bg-[#27AE60] text-white",
                      critical: "bg-[#EB3B3B] text-white",
                      missed: "bg-[#E89C1D] text-white",
                    };

                    return (
                      <button
                        key={s}
                        onClick={() => changeStatus(r.id, s)}
                        className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase transition
                          ${r.status === s ? activeStyles[s] : "bg-gray-100 text-gray-400 hover:bg-gray-200"}`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>

                {/* Add Vitals Action Button */}
                <button
                  onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                  className="bg-[#53B4E4] text-white w-full py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#42a3d3] active:scale-95 transition"
                >
                  + Add Vitals
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </NurseLayout>
  );
}