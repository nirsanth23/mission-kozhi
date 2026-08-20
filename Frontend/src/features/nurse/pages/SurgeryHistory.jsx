import React, { useState, useEffect } from "react";
import { Scissors, AlertCircle, Clock, Calendar, CheckCircle, ChevronRight, User, History, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import nurseService from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import toast from "react-hot-toast";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseSurgeryHistory from "./HeadNurseSurgeryHistory";
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";

export default function SurgeryHistory() {
  const navigate = useNavigate();
  const { assignmentType } = useNurseProfile();
  const [surgeries, setSurgeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchPatient, setSearchPatient] = useState("");
  const [searchSurgeon, setSearchSurgeon] = useState("");

  if (assignmentType === "HEAD_NURSE") {
    return <HeadNurseSurgeryHistory />;
  }

  useEffect(() => {
    fetchSurgeries();
  }, []);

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

  if (loading) {
    return (
      <NurseLayout>
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-16 bg-gray-200 rounded-xl"></div>
            <div className="h-16 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </NurseLayout>
    );
  }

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

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 max-w-7xl mx-auto font-[Poppins]">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-black text-[#061E8A] flex items-center gap-2">
              <History size={24} />
              Completed Surgeries
            </h1>
            <p className="text-sm text-gray-500 font-medium mt-1">
              Completed surgeries for your assigned OT Room today
            </p>
          </div>
        </div>
        
        {/* Filters */}
        {!error && surgeries.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by Patient Name or ID..." 
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                value={searchPatient}
                onChange={(e) => setSearchPatient(e.target.value)}
              />
            </div>
            <div className="relative flex-1">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search by Surgeon Name..." 
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A] transition-all"
                value={searchSurgeon}
                onChange={(e) => setSearchSurgeon(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-center gap-3">
            <AlertCircle size={20} />
            <p className="font-semibold text-sm">{error}</p>
          </div>
        )}

        {!error && surgeries.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <History size={32} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">No Completed Surgeries Found</h3>
            <p className="text-gray-500 text-sm">There are no completed surgeries available in your scope for today.</p>
          </div>
        )}

        {!error && surgeries.length > 0 && filteredSurgeries.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-2">No Matches Found</h3>
            <p className="text-gray-500 text-sm">Try adjusting your search filters.</p>
          </div>
        )}

        {!error && filteredSurgeries.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
             <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                   <thead className="bg-[#061E8A]/5 text-[#061E8A] border-b border-gray-100 uppercase text-[10px] font-black tracking-wider">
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
                   <tbody className="divide-y divide-gray-100">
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
                            <tr key={idx} className="hover:bg-gray-50 transition">
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-[10px] uppercase font-black text-green-600 mb-0.5">{displayLabel}</div>
                                  <div className="font-bold text-gray-900">{displayDate}</div>
                                  <div className="text-xs text-gray-500 mt-0.5">{displayTime}</div>
                               </td>
                               <td className="px-6 py-4">
                                  <div className="flex items-center gap-2">
                                    <span className="bg-[#061E8A]/10 text-[#061E8A] text-[10px] font-bold px-1.5 py-0.5 rounded">
                                      {surgery.patientId}
                                    </span>
                                    <span className="font-bold text-gray-900">{surgery.patientName}</span>
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                    <Clock size={10} /> Ward: {ward}
                                  </div>
                               </td>
                               <td className="px-6 py-4 font-semibold text-[#061E8A]">
                                  {surgery.procedureName}
                               </td>
                               <td className="px-6 py-4">
                                  <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                                     <Scissors size={14} className="text-gray-400" />
                                     {surgery.otRoom}
                                  </div>
                               </td>
                               <td className="px-6 py-4 whitespace-nowrap">
                                  <span className="flex items-center gap-1.5 font-medium">
                                     <User size={14} className="text-gray-400" /> 
                                     Dr. {surgery.doctorName || "Unassigned"}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-center">
                                  <span className="inline-block bg-gray-100 text-gray-700 px-3 py-1 rounded-lg text-xs font-bold tracking-widest border border-gray-200">
                                     {surgery.totalDuration || "--:--:--"}
                                  </span>
                               </td>
                               <td className="px-6 py-4 text-right">
                                  <button 
                                     onClick={() => navigate(`/nurse/intraoperative-care?surgeryId=${surgery.id}`)}
                                     className="bg-white hover:bg-gray-50 border border-gray-200 text-[#061E8A] px-4 py-2 rounded-xl text-xs font-bold transition active:scale-95 inline-flex items-center gap-1.5 shadow-sm"
                                  >
                                     <CheckCircle size={14} className="text-green-600" />
                                     View Full Report
                                  </button>
                               </td>
                            </tr>
                         );
                      })}
                   </tbody>
                 </table>
              </div>
              {filteredSurgeries.length > 0 && (
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                  <Pagination
                    currentPage={currentPage}
                    totalItems={filteredSurgeries.length}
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
