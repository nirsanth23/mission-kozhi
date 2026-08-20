import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Users, HeartPulse, FileText } from "lucide-react";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { useNurseProfile } from "../context/NurseProfileContext";
import { getWardContextPatients } from "../../../services/nurseService";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseBadge from "../components/common/NurseBadge";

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

  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { 
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <NursePageHeader title="Patient Care Hub" subtitle="Patients List" />
          <NurseDutyBlock />
        </div>
      </NurseLayout>
    ); 
  }

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <NursePageHeader 
          title="Patient Care Hub" 
          subtitle="View and manage patients in your assigned ward or unit"
        />
        
        {/* ─── Top Navigation ─── */}
        <div className="flex gap-3 border-b border-slate-200 pb-3">
          <Link to="/nurse/patients" className="flex items-center gap-2 px-4 py-2 bg-[#061E8A] text-white rounded-xl font-bold text-sm shadow-sm transition-all hover:bg-[#04155f]">
            <Users size={16} /> Patient List
          </Link>
          <Link to="/nurse/vitals" className="flex items-center gap-2 px-4 py-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-xl font-bold text-sm transition-colors border border-transparent hover:border-slate-200">
            <HeartPulse size={16} /> Vitals
          </Link>
        </div>
        
        {loading ? (
          <div className="py-12 text-center text-slate-500 font-semibold animate-pulse">Loading patients…</div>
        ) : error ? (
          <div className="bg-rose-50 text-rose-700 p-6 rounded-2xl border border-rose-200 text-center font-bold">
            {error}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Age/Gender</th>
                    <th className="px-6 py-4">Diagnosis</th>
                    <th className="px-6 py-4">Room/Bed</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Last Vitals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                  {paginateData(patients, currentPage, itemsPerPage).map((p) => (
                    <tr
                      key={p.id || p.patientId}
                      className="cursor-pointer hover:bg-slate-50 transition-colors group"
                      onClick={() => handleRowClick(p.patientId)}
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900">{p.id || "-"}</td>
                      <td className="px-6 py-4 font-bold text-[#061E8A] group-hover:underline">{p.patientName || "-"}</td>
                      <td className="px-6 py-4 text-slate-600">{p.age || "-"} / {p.gender || "-"}</td>
                      <td className="px-6 py-4 text-slate-600 truncate max-w-[200px]">{p.diagnosis || "-"}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900">{p.bed ? (p.room ? `${p.room}/${p.bed}` : p.bed) : "Not assigned"}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <NurseBadge status={!p.lastVitalsTime ? "Not Assessed" : (p.status || "Status Not Set")} />
                      </td>
                      <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                        {p.lastVitalsTime ? new Date(p.lastVitalsTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "-"}
                      </td>
                    </tr>
                  ))}
                  {patients.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                        No admitted patients found in your assigned ward/unit.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {!loading && !error && patients.length > 0 && (
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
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
        )}
      </div>
    </NurseLayout>
  );
}
