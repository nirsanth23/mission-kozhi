import NurseLayout from "../component/layout/NurseLayout";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";

export default function NurseVitals() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // WHY: This list is filtered by nurseId at the Backend to ensure nurses only monitor patients currently under their care.
  const fetchVitals = async () => {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      const nurseId = session?.username || '';

      const response = await axios.get(`${API_BASE_URL}/api/nurse/patients?nurseId=${nurseId}`, { headers });
      
      const mappedData = response.data.map(p => {
        let mappedStatus = "normal";
        if (p.status?.toLowerCase() === "critical") mappedStatus = "critical";
        else if (p.status?.toLowerCase() === "missed" || p.status === "") mappedStatus = "missed";
        
        return {
          id: p.patientId || p.id?.toString(),
          name: p.patientName || "Unknown",
          shift: p.shiftLabel || "General",
          wardBed: `${p.room || '-'} / ${p.bed || '-'}`,
          last: p.lastVitalsTime ? new Date(p.lastVitalsTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : "No records",
          // WHY: Mapping the clinical status (Normal/Critical) helps nurses prioritize urgent patient rounds.
          status: mappedStatus
        };
      });
      setRows(mappedData);
    } catch (error) {
      console.error("Error fetching vitals:", error);
    }
  };

  useEffect(() => {
    fetchVitals();
  }, []);

  async function changeStatus(id, newStatus) {
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
      
      // Update the database to reflect this status change universally (e.g. in Patient Services page)
      await axios.patch(`${API_BASE_URL}/api/nurse/vitals/patient/${id}/status`, { status: newStatus }, { headers });
      
      // Update local state for immediate feedback
      setRows(prev =>
        prev.map(r => (r.id === id ? { ...r, status: newStatus } : r))
      );
    } catch (error) {
      console.error("Error updating patient status:", error);
      alert("Failed to update status on server.");
    }
  }

  return (
    <NurseLayout title="Vitals & Monitoring">
      <div className="mt-4 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] pt-4">
        {/* TABLE HEADER */}
        <div className="mx-4 rounded-2xl bg-[#F1F1F1] px-4 py-3">
          <div className="grid grid-cols-[130px_220px_200px_150px_200px_120px_100px] gap-4 text-base font-semibold text-gray-800">
            <div>Patient ID</div>
            <div>Patient Name</div>
            <div>Doctor Name</div>
            <div>Ward / Bed</div>
            <div>Last Vitals</div>
            <div className="text-center">Status</div>
            <div className="text-center">Add Vitals</div>
          </div>
        </div>

        <div className="overflow-auto flex-1 custom-scrollbar">
          <div className="w-max min-w-full">
            {/* TABLE HEADER - Sticky */}
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[110px_200px_180px_130px_180px_110px_160px] gap-4 text-[#000000] font-[Poppins] text-[15px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Patient ID</div>
              <div>Patient Name</div>
              <div>Assigned Shift</div>
              <div>Ward / Bed</div>
              <div>Last Vitals</div>
              <div className="text-center">Status</div>
              <div className="text-center">Actions</div>
            </div>

            {/* TABLE BODY */}
            <div>
              {rows.map((r) => (
                <div
                  key={r.id}
                  className="px-6 py-5 grid grid-cols-[110px_200px_180px_130px_180px_110px_160px] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition-colors font-[Poppins] text-[13px] font-normal relative"
                >
                  <div>{r.id}</div>
                  <div className="font-medium">{r.name}</div>
                  <div className="text-blue-600 font-bold">{r.shift}</div>
                  <div className="text-xs">
                    <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{r.wardBed}</span>
                  </div>
                  <div className="text-gray-500">{r.last}</div>

                  {/* STATUS DROPDOWN */}
                  <div className="relative text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdownId(openDropdownId === r.id ? null : r.id);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all duration-200 capitalize w-full shadow-sm text-white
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
                              className="px-4 py-2.5 text-[11px] font-bold text-left hover:bg-gray-50 capitalize text-gray-700 transition flex items-center gap-2"
                            >
                              <span className={`w-2 h-2 rounded-full ${s === "normal" ? "bg-[#2EB67D]" : s === "critical" ? "bg-[#D73F3F]" : "bg-[#E4A812]"}`}></span>
                              {s}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* ACTIONS */}
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="bg-white text-[#53B4E4] border border-[#53B4E4] px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-sm hover:bg-blue-50 transition-all"
                    >
                      View
                    </button>
                    <button
                      onClick={() => navigate(`/nurse/vitals/add/${r.id}`)}
                      className="bg-[#53B4E4] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold shadow-sm hover:bg-[#3D56A9] transition-all"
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
