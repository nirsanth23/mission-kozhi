import React, { useState, useEffect } from "react";
import { Scissors, AlertCircle, Clock, Calendar, CheckCircle, ChevronRight, User, History, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import toast from "react-hot-toast";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseSurgeryHistory from "./HeadNurseSurgeryHistory";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function SurgeryHistory() {
  const navigate = useNavigate();
  const { assignmentType } = useNurseProfile();
  const [surgeries, setSurgeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchPatient, setSearchPatient] = useState("");
  const [searchSurgeon, setSearchSurgeon] = useState("");

  useEffect(() => {
    if (assignmentType !== "HEAD_NURSE") {
      fetchSurgeries();
    }
  }, [assignmentType]);

  const fetchSurgeries = async () => {
    try {
      const response = await nurseService.get("/surgeries/history");
      setSurgeries(response.data || []);
      setError(null);
    } catch (err) {
      setError("Failed to fetch Surgery History. Make sure you have the correct permissions.");
      console.error("Failed to fetch surgery history", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredSurgeries = surgeries.filter(item => {
    const pName = (item.surgery?.patientName || "").toLowerCase();
    const pId = (item.surgery?.patientId || "").toLowerCase();
    const docName = (item.surgery?.doctorName || "").toLowerCase();
    
    const matchesPatient = searchPatient === "" || pName.includes(searchPatient.toLowerCase()) || pId.includes(searchPatient.toLowerCase());
    const matchesSurgeon = searchSurgeon === "" || docName.includes(searchSurgeon.toLowerCase());
    
    return matchesPatient && matchesSurgeon;
  });

  const {
    currentPage,
    itemsPerPage,
    setCurrentPage,
    setItemsPerPage
  } = usePagination(filteredSurgeries, 10);

  if (assignmentType === "HEAD_NURSE") {
    return <HeadNurseSurgeryHistory />;
  }

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <NursePageHeader 
          title="Completed Surgeries"
          subtitle="Completed surgeries for your assigned OT Room today"
        />
        
        {/* Filters */}
        {!error && !loading && surgeries.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by Patient Name or ID..." 
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all placeholder:text-slate-400 text-slate-900"
                value={searchPatient}
                onChange={(e) => setSearchPatient(e.target.value)}
              />
            </div>
            <div className="relative flex-1">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by Surgeon Name..." 
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all placeholder:text-slate-400 text-slate-900"
                value={searchSurgeon}
                onChange={(e) => setSearchSurgeon(e.target.value)}
              />
            </div>
          </div>
        )}

        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-20 bg-slate-100 rounded-2xl"></div>
            <div className="h-64 bg-slate-100 rounded-2xl"></div>
          </div>
        ) : error ? (
          <div className="bg-rose-50 text-rose-700 p-6 rounded-2xl border border-rose-200 flex items-center gap-3">
            <AlertCircle size={24} />
            <p className="font-semibold">{error}</p>
          </div>
        ) : surgeries.length === 0 ? (
          <NurseEmptyState 
            icon={History} 
            title="No Completed Surgeries Found" 
            description="There are no completed surgeries available in your scope for today." 
          />
        ) : filteredSurgeries.length === 0 ? (
          <NurseEmptyState 
            icon={Search} 
            title="No Matches Found" 
            description="Try adjusting your search filters." 
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
             <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                   <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                      <tr>
                         <th className="px-6 py-4">Date & Time</th>
                         <th className="px-6 py-4">Patient</th>
                         <th className="px-6 py-4">Procedure</th>
                         <th className="px-6 py-4">Operation Theatre</th>
                         <th className="px-6 py-4">Doctor</th>
                         <th className="px-6 py-4 text-center">Duration</th>
                         <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                      {paginateData(filteredSurgeries, currentPage, itemsPerPage).map((item, idx) => {
                         const { surgery, ward } = item;
                         
                         const formatDateTime = (dt) => {
                             if (!dt) return null;
                             let d;
                             if (Array.isArray(dt)) {
                                 d = new Date(dt[0], dt[1] - 1, dt[2], dt[3] || 0, dt[4] || 0);
                             } else {
                                 d = new Date(dt);
                             }
                             if (isNaN(d.getTime())) return null;
                             return {
                                 date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                                 time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
                             };
                         };

                         let displayLabel = "Scheduled";
                         let displayDate = "--";
                         let displayTime = "--:--";

                         if (surgery.actualEndTime) {
                             const f = formatDateTime(surgery.actualEndTime);
                             if (f) {
                                 displayLabel = "Ended";
                                 displayDate = f.date;
                                 displayTime = f.time;
                             }
                         } else if (surgery.actualStartTime) {
                             const f = formatDateTime(surgery.actualStartTime);
                             if (f) {
                                 displayLabel = "Started";
                                 displayDate = f.date;
                                 displayTime = f.time;
                             }
                         } else {
                             displayDate = new Date(surgery.surgeryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                             displayTime = surgery.startTime ? surgery.startTime.slice(0, 5) : "--:--";
                         }
                         
                         return (
                            <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-[10px] uppercase font-bold text-emerald-600 tracking-wider mb-0.5">{displayLabel}</div>
                                  <div className="font-semibold text-slate-900">{displayDate}</div>
                                  <div className="text-xs text-slate-500 mt-0.5">{displayTime}</div>
                               </td>
                               <td className="px-6 py-4">
                                  <div className="flex items-center gap-2">
                                    <span className="bg-[#EAF6FF] text-[#061E8A] text-[10px] font-bold px-2 py-0.5 rounded tracking-wider">
                                      {surgery.patientId}
                                    </span>
                                    <span className="font-bold text-slate-900 group-hover:text-[#061E8A] transition-colors">{surgery.patientName}</span>
                                  </div>
                                  <div className="text-xs text-slate-500 font-medium mt-1.5 flex items-center gap-1.5">
                                    <Clock size={12} className="text-slate-400" /> Ward: {ward}
                                  </div>
                               </td>
                               <td className="px-6 py-4 font-semibold text-[#061E8A]">
                                  {surgery.procedureName}
                               </td>
                               <td className="px-6 py-4">
                                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                                     <Scissors size={14} className="text-slate-400" />
                                     {surgery.otRoom}
                                  </div>
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                                     <User size={14} className="text-slate-400" /> 
                                     Dr. {surgery.doctorName || "Unassigned"}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-center">
                                  <span className="inline-block bg-slate-100 text-slate-700 px-3 py-1 rounded-lg text-xs font-bold tracking-widest">
                                     {surgery.totalDuration || "--:--:--"}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-right">
                                  <button 
                                     onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                                     className="bg-white hover:bg-slate-50 border border-slate-200 text-[#061E8A] px-4 py-2 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                                  >
                                     <CheckCircle size={14} className="text-emerald-600" />
                                     View Full Report
                                  </button>
                               </td>
                            </tr>
                         );
                      })}
                   </tbody>
                 </table>
              </div>
              
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filteredSurgeries.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setItemsPerPage}
                />
              </div>
           </div>
        )}
      </div>
    </NurseLayout>
  );
}
