import { useState, useEffect } from "react";
import axios from "axios";
import NurseLayout from "../component/layout/NurseLayout";
import Modal from "../component/common/Modal";

export default function NursePatients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [detailModal, setDetailModal] = useState({ open: false, patient: null });

  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setIsLoading(true);
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').trim();
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      const response = await axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers });
      
      const mappedData = response.data.map(p => ({
        id: p.patientId || p.id?.toString() || "Unknown",
        name: p.patientName || "Unknown",
        age: p.age || "N/A", 
        gender: p.gender || "N/A",
        diagnosis: p.diagnosis || "No diagnosis",
        room: p.room || "-",
        bed: p.bed || "-",
        status: p.status || "Stable", 
        vitals: { 
          hr: p.vitals?.hr || "-", 
          bp: p.vitals?.bp || "-", 
          spo2: p.vitals?.spo2 || "-" 
        }
      }));
      setPatients(mappedData);
    } catch (error) {
      console.error("Error fetching patients:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "All" || patient.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  function changeStatus(id, newStatus) {
    setPatients(prev => prev.map(p => (p.id === id ? { ...p, status: newStatus } : p)));
  }

  function statusPillClass(status) {
    switch (status) {
      case "Critical": return "bg-[#D73F3F]";
      case "Stable": return "bg-[#2EB67D]";
      case "Recovering": return "bg-[#2D6CDF]";
      default: return "bg-gray-400";
    }
  }

  const statusOptions = ["Stable", "Critical", "Recovering"];

  return (
    <NurseLayout title="Patients Under Care">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="flex flex-wrap items-end gap-6">
          <div className="flex-1 min-w-[220px]">
            <div className="text-sm font-semibold text-gray-700 mb-1.5">Search</div>
            <input
              type="text"
              placeholder="Search by name or ID..."
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 bg-white outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <div className="text-sm font-semibold text-gray-700 mb-1.5">Status</div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 bg-white outline-none focus:ring-2 focus:ring-labBlue focus:border-transparent transition shadow-sm"
            >
              <option value="All">All</option>
              <option value="Critical">Critical</option>
              <option value="Stable">Stable</option>
              <option value="Recovering">Recovering</option>
            </select>
          </div>
          <button
            onClick={() => { setSearchTerm(""); setFilterStatus("All"); }}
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
            <div className="sticky top-0 z-20 bg-[#F1F1F1] px-6 py-4 grid grid-cols-[100px_180px_60px_80px_160px_100px_110px_80px_80px_80px_100px] gap-4 text-[#000000] font-[Poppins] text-[16px] font-medium items-center border-b border-gray-200 shadow-sm">
              <div>Patient ID</div>
              <div>Name</div>
              <div>Age</div>
              <div>Gender</div>
              <div>Diagnosis</div>
              <div>Room / Bed</div>
              <div className="text-center">Status</div>
              <div className="text-center">HR</div>
              <div className="text-center">BP</div>
              <div className="text-center">SpO2</div>
              <div className="text-center">Action</div>
            </div>

            {/* TABLE BODY */}
            <div>
              {filteredPatients.map((p) => (
                <div
                  key={p.id}
                  className="px-6 py-5 grid grid-cols-[100px_180px_60px_80px_160px_100px_110px_80px_80px_80px_100px] gap-4 items-center border-b border-gray-50 last:border-0 text-[#1D242E] hover:bg-gray-50 transition-colors font-[Poppins] text-[14px] font-normal relative"
                >
                  <div className="font-semibold">{p.id}</div>
                  <div>{p.name}</div>
                  <div>{p.age}</div>
                  <div className="text-sm">{p.gender}</div>
                  <div className="text-sm truncate" title={p.diagnosis}>{p.diagnosis}</div>
                  <div className="text-sm">
                    <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">{p.room}-{p.bed}</span>
                  </div>

                  {/* STATUS DROPDOWN */}
                  <div className="relative text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdownId(openDropdownId === p.id ? null : p.id);
                      }}
                      className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-200 w-full shadow-md text-white ${statusPillClass(p.status)}`}
                    >
                      {p.status}
                    </button>

                    {openDropdownId === p.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setOpenDropdownId(null)} />
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-[120px] mt-2 bg-white border border-gray-100 rounded-xl shadow-xl z-30 overflow-hidden flex flex-col">
                          {statusOptions.map(s => (
                            <button
                              key={s}
                              onClick={() => {
                                changeStatus(p.id, s);
                                setOpenDropdownId(null);
                              }}
                              className="px-4 py-2.5 text-xs font-medium text-left hover:bg-gray-50 text-gray-700 transition flex items-center gap-2"
                            >
                              <span className={`w-2 h-2 rounded-full ${statusPillClass(s)}`}></span>
                              {s}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="text-center text-sm font-medium">{p.vitals.hr}</div>
                  <div className="text-center text-sm font-medium">{p.vitals.bp}</div>
                  <div className="text-center text-sm font-medium">{p.vitals.spo2}</div>

                  {/* DETAILS BUTTON */}
                  <div className="text-center">
                    <button
                      onClick={() => setDetailModal({ open: true, patient: p })}
                      className="bg-[#53B4E4] text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-[#3D56A9] hover:shadow-md active:scale-95 transition-all duration-200"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}

              {filteredPatients.length === 0 && (
                <div className="text-center py-16 text-gray-400 font-medium">
                  No patients found matching your search.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Patient Details Modal */}
      <Modal
        open={detailModal.open}
        title={detailModal.patient ? `Patient — ${detailModal.patient.id}` : "Patient Details"}
        onClose={() => setDetailModal({ open: false, patient: null })}
      >
        {detailModal.patient && (() => {
          const p = detailModal.patient;
          return (
            <div className="space-y-5">
              {/* Patient Info */}
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <div>
                  <div className="font-bold text-gray-900 text-lg">{p.name}</div>
                  <div className="text-sm text-gray-500">{p.age} yrs • {p.gender}</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[12px] font-medium text-white ${statusPillClass(p.status)}`}>
                  {p.status}
                </span>
              </div>

              {/* Details Grid */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
                <div className="text-sm flex justify-between">
                  <span className="text-gray-500">Patient ID</span>
                  <b className="text-gray-900">{p.id}</b>
                </div>
                <div className="text-sm flex justify-between">
                  <span className="text-gray-500">Diagnosis</span>
                  <b className="text-gray-900">{p.diagnosis}</b>
                </div>
                <div className="text-sm flex justify-between">
                  <span className="text-gray-500">Room / Bed</span>
                  <b className="text-gray-900">Room {p.room} - Bed {p.bed}</b>
                </div>
              </div>

              {/* Vitals */}
              <div>
                <div className="font-semibold text-gray-800 mb-3 text-sm">Current Vitals</div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-red-50 rounded-xl p-3 text-center border border-red-100">
                    <div className="text-xs font-bold text-red-500 mb-1">Heart Rate</div>
                    <div className="text-lg font-bold text-gray-900">{p.vitals.hr}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
                    <div className="text-xs font-bold text-blue-500 mb-1">Blood Pressure</div>
                    <div className="text-lg font-bold text-gray-900">{p.vitals.bp}</div>
                  </div>
                  <div className="bg-cyan-50 rounded-xl p-3 text-center border border-cyan-100">
                    <div className="text-xs font-bold text-cyan-500 mb-1">SpO2</div>
                    <div className="text-lg font-bold text-gray-900">{p.vitals.spo2}</div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-gray-200">
                <button
                  className="px-6 py-2.5 rounded-xl bg-labBlue text-white font-medium hover:bg-labBlueHover transition shadow-md"
                  onClick={() => setDetailModal({ open: false, patient: null })}
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </NurseLayout>
  );
}
