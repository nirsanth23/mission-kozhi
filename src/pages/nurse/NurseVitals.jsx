import NurseLayout from "../../components/layout/NurseLayout";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function NurseVitals() {
  const navigate = useNavigate();

  const initialRows = [
    { id: "HMS-18", name: "Jane", doctor: "Dr. Perera", wardBed: "G-24 / 101", last: "2025/5/10", status: "normal" },
    { id: "HMS-12", name: "Charles", doctor: "Dr. Perera", wardBed: "ICU-1 / 101", last: "2025", status: "critical" },
    { id: "HMS-9", name: "Antony", doctor: "Dr. Perera", wardBed: "G-24 / 102", last: "March 26, 2025", status: "missed" },
    { id: "HMS-8", name: "Mark", doctor: "Dr. Perera", wardBed: "G-24 / 103", last: "March 26, 2025", status: "critical" },
    { id: "HMS-2", name: "Mano", doctor: "Dr. Perera", wardBed: "G-24 / 104", last: "March 26, 2025", status: "normal" },
    { id: "HMS-238", name: "Andrew", doctor: "Dr. Perera", wardBed: "G-24 / 105", last: "March 26, 2025", status: "missed" },
    { id: "HMS-223", name: "Dhanu", doctor: "Dr. Perera", wardBed: "G-24 / 106", last: "March 26, 2025", status: "critical" },
    { id: "HMS-167", name: "Jospeph", doctor: "Dr. Perera", wardBed: "G-24 / 107", last: "March 26, 2025", status: "normal" },
    { id: "HMS-129", name: "Varadha", doctor: "Dr. Perera", wardBed: "G-24 / 108", last: "March 26, 2025", status: "missed" },
    { id: "HMS-48", name: "Vidyut", doctor: "Dr. Perera", wardBed: "G-24 / 109", last: "March 26, 2025", status: "critical" },
  ];

  const [rows, setRows] = useState(initialRows);
  const [openDropdownId, setOpenDropdownId] = useState(null); // ID of the row with open dropdown

  function changeStatus(id, newStatus) {
    setRows(prev =>
      prev.map(r => (r.id === id ? { ...r, status: newStatus } : r))
    );
  }

  return (
    <NurseLayout title="Vitals & Monitoring">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-140px)]">

        <div className="overflow-auto flex-1 custom-scrollbar">
          <div className="w-max min-w-full">
            {/* TABLE HEADER - Sticky */}
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[130px_220px_200px_150px_200px_120px_100px] gap-4 text-[#000000] font-[Poppins] text-[16px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Patient ID</div>
              <div>Patient Name</div>
              <div>Doctor Name</div>
              <div>Ward / Bed</div>
              <div>Last Vitals</div>
              <div className="text-center">Status</div>
              <div className="text-center">Add Vitals</div>
            </div>

            {/* TABLE BODY */}
            <div>
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="px-6 py-5 grid grid-cols-[130px_220px_200px_150px_200px_120px_100px] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition-colors font-[Poppins] text-[14px] font-normal relative"
                >
                  <div>{r.id}</div>
                  <div>{r.name}</div>
                  <div>{r.doctor}</div>
                  <div className="text-sm">
                    <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{r.wardBed}</span>
                  </div>
                  <div className="text-sm">{r.last}</div>

                  {/* STATUS DROPDOWN */}
                  <div className="relative text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdownId(openDropdownId === r.id ? null : r.id);
                      }}
                      className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-200 capitalize w-full shadow-md text-white
                        ${r.status === "normal" ? "bg-[#2EB67D]" :
                          r.status === "critical" ? "bg-[#D73F3F]" :
                            "bg-[#E4A812]"}`}
                    >
                      {r.status}
                    </button>

                    {/* Dropdown Menu */}
                    {openDropdownId === r.id && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setOpenDropdownId(null)}
                        />
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-[120px] mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-30 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
                          {["normal", "critical", "missed"].map(s => (
                            <button
                              key={s}
                              onClick={() => {
                                changeStatus(r.id, s);
                                setOpenDropdownId(null);
                              }}
                              className="px-4 py-2.5 text-xs font-medium text-left hover:bg-gray-50 capitalize text-gray-700 transition flex items-center gap-2"
                            >
                              <span className={`w-2 h-2 rounded-full ${s === "normal" ? "bg-[#2EB67D]" : s === "critical" ? "bg-[#D73F3F]" : "bg-[#E4A812]"}`}></span>
                              {s}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* ADD BUTTON */}
                  <div className="text-center">
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="bg-[#53B4E4] text-white w-full py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#3D56A9] hover:shadow-md active:scale-95 transition-all duration-200"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}