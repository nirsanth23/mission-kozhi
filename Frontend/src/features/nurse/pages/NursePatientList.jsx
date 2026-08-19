import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Users, HeartPulse, FileText } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import { getWardContextPatients } from "../../../services/nurseService";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";

export default function NursePatientList() {
  const location = useLocation();
  const navigate = useNavigate();
  const {  assignmentType, hasReliableContext , nurseContext } = useNurseProfile();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { currentPage, itemsPerPage, setCurrentPage, setItemsPerPage } = usePagination(patients, 10);

  // Extract query parameters
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const assignedTo = query.get("assignedTo") || undefined;
  const filter = query.get("filter") || undefined;

  const fetchPatients = async () => {
    try {
      setLoading(true);
      if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { setLoading(false); return; }
      
      if (!assignedTo && !filter) {
        const response = await getWardContextPatients();
        setPatients(response.data || []);
      } else {
        const params = new URLSearchParams();
        if (assignedTo) params.append("assignedTo", assignedTo);
        if (filter) params.append("filter", filter);
        const qs = params.toString();
        const url = `/patients${qs ? '?' + qs : ''}`;
        const response = await nurseService.get(url);
        setPatients(response.data || []);
      }
    } catch (e) {
      console.error("Failed to fetch patients", e);
      setError("Unable to load patient data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
    const interval = setInterval(fetchPatients, 20000);
    return () => clearInterval(interval);
  }, [assignedTo, filter]);

  const handleRowClick = (patientId) => {
    navigate(`/nurse/service-charges?patientId=${patientId}`);
  };
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { return <NurseLayout><div className="p-8 max-w-7xl mx-auto space-y-6"><NurseDutyBlock /></div></NurseLayout>; }



  return (
    <NurseLayout>
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight mb-2">Patient Care Hub</h1>
        
        {/* ─── Top Navigation ─── */}
        <div className="flex gap-3 mb-6 pb-3 border-b border-gray-100">
          <Link to="/nurse/patients" className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg font-bold text-sm">
            <Users size={16} /> Patient List
          </Link>
          <Link to="/nurse/vitals" className="flex items-center gap-2 px-4 py-2 text-gray-500 hover:bg-gray-50 hover:text-gray-700 rounded-lg font-bold text-sm transition-colors">
            <HeartPulse size={16} /> Vitals
          </Link>
        </div>
        {loading && <p className="text-gray-500">Loading patients…</p>}
        {error && <p className="text-red-600">{error}</p>}
        {!loading && !error && (
          <div className="overflow-x-auto rounded-xl shadow-sm border border-gray-100 bg-white">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-[#F4F7FC]">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">ID</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Age</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Gender</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Diagnosis</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Room/Bed</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Last Vitals</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {paginateData(patients, currentPage, itemsPerPage).map((p) => (
                  <tr
                    key={p.id || p.patientId}
                    className="cursor-pointer hover:bg-[#F0F4FF] transition-colors"
                    onClick={() => handleRowClick(p.patientId)}
                  >
                    <td className="px-4 py-2 text-sm text-gray-800">{p.id || "-"}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{p.patientName || "-"}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{p.age || "-"}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{p.gender || "-"}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{p.diagnosis || "-"}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{p.bed ? (p.room ? `${p.room}/${p.bed}` : p.bed) : "Not assigned"}</td>
                    <td className={`px-4 py-2 text-sm font-medium ${
                      !p.lastVitalsTime ? "text-gray-500" :
                      p.status?.toLowerCase() === "critical" ? "text-[#C92A2A]" :
                      p.status?.toLowerCase() === "urgent" ? "text-[#C92A2A]" :
                      p.status?.toLowerCase() === "stable" ? "text-emerald-600" :
                      "text-gray-700"
                    }`}>
                      {!p.lastVitalsTime ? "Not Assessed" : (p.status || "Status Not Set")}
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600">{p.lastVitalsTime ? new Date(p.lastVitalsTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "-"}</td>
                  </tr>
                ))}
                {patients.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      No admitted patients found in your assigned ward/unit.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && patients.length > 0 && (
          <div className="mt-4">
            <Pagination
              currentPage={currentPage}
              totalItems={patients.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onPageSizeChange={setItemsPerPage}
            />
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
