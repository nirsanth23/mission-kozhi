import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import { Users, AlertTriangle, ClipboardCheck, Activity, Calendar, ShieldAlert, X } from "lucide-react";
import { getHeadNurseDashboard, getHeadNurseStaff, getHeadNurseOnDuty, getHeadNurseUnassigned, getHeadNurseWardsWithoutIncharge } from "../../../services/nurseService";
import toast from "react-hot-toast";

export default function HeadNurseDashboard() {
  const { nurseContext, assignmentType } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Detail View State
  const [activeDetail, setActiveDetail] = useState(null); // 'staff', 'onduty', 'unassigned', 'without-incharge', 'requests'
  const [detailData, setDetailData] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const toLocalDateString = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const todayStr = toLocalDateString();

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const res = await getHeadNurseDashboard(todayStr);
      setStats(res.data);
    } catch (err) {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = async (type) => {
    setActiveDetail(type);
    setDetailLoading(true);
    setDetailData([]);
    try {
      if (type === 'staff') {
        const res = await getHeadNurseStaff();
        setDetailData(res.data);
      } else if (type === 'onduty') {
        const res = await getHeadNurseOnDuty(todayStr);
        setDetailData(res.data);
      } else if (type === 'unassigned') {
        const res = await getHeadNurseUnassigned(todayStr);
        setDetailData(res.data);
      } else if (type === 'without-incharge') {
        const res = await getHeadNurseWardsWithoutIncharge(todayStr);
        setDetailData(res.data);
      } else if (type === 'requests') {
        setDetailData([]); // No doctor requests available
      }
    } catch (error) {
      toast.error("Failed to load details");
      setActiveDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="flex justify-center py-20 text-indigo-600 font-bold">
          Loading Head Nurse Dashboard...
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-['Poppins',sans-serif]">
        
        {/* Header Section */}
        <div className="bg-gradient-to-br from-[#061E8A] to-[#041B83] border border-indigo-100 rounded-xl p-6 shadow-sm mb-2 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-black uppercase tracking-widest text-white/90">
                Global Nursing Administration
              </h2>
              <p className="text-sm font-bold mt-1 text-white/70">
                Role: Head Nurse | Department: Nursing Administration
              </p>
              {nurseContext?.shiftLabel && (
                <p className="text-xs font-semibold mt-1 text-white/60">
                  Current Shift: {nurseContext.shiftLabel}
                </p>
              )}
            </div>
            <span className="px-3 py-1 bg-white/20 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
              System Wide View
            </span>
          </div>
        </div>

        {/* Top KPI Cards */}
        {stats ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div 
              onClick={() => handleCardClick('staff')}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Nursing Staff</p>
                <div className="text-3xl font-black text-[#041B83] leading-none mt-2">{stats.totalNurses}</div>
              </div>
              <Users className="w-8 h-8 text-gray-200" />
            </div>

            <div 
              onClick={() => handleCardClick('onduty')}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-green-300 hover:shadow-md transition-all"
            >
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Nurses On Duty Now</p>
                <div className="text-3xl font-black text-green-600 leading-none mt-2">{stats.todayAssignedNurses}</div>
              </div>
              <Activity className="w-8 h-8 text-gray-200" />
            </div>

            <div 
              onClick={() => handleCardClick('unassigned')}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-amber-300 hover:shadow-md transition-all"
            >
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Unassigned Nurses</p>
                <div className="text-3xl font-black text-amber-500 leading-none mt-2">{stats.unassignedNurses}</div>
              </div>
              <Calendar className="w-8 h-8 text-gray-200" />
            </div>

            <div 
              onClick={() => handleCardClick('without-incharge')}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-red-300 hover:shadow-md transition-all"
            >
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Wards Without In-charge</p>
                <div className="text-3xl font-black text-red-600 leading-none mt-2">{stats.wardsWithoutIncharge}</div>
              </div>
              <ShieldAlert className="w-8 h-8 text-gray-200" />
            </div>

            <div 
              onClick={() => handleCardClick('requests')}
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between cursor-pointer hover:border-blue-300 hover:shadow-md transition-all"
            >
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending Doctor Requests</p>
                <div className="text-3xl font-black text-blue-600 leading-none mt-2">0</div>
              </div>
              <ClipboardCheck className="w-8 h-8 text-gray-200" />
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-10 bg-white rounded-xl border border-dashed">
            No active shift right now.
          </div>
        )}

        {/* Detail View Section */}
        {activeDetail && (
          <div className="bg-white rounded-xl border border-indigo-100 shadow-lg p-5 mt-2 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
              <h3 className="font-black text-[#041B83] uppercase tracking-wider text-sm flex items-center gap-2">
                {activeDetail === 'staff' && <Users className="w-5 h-5" />}
                {activeDetail === 'onduty' && <Activity className="w-5 h-5 text-green-600" />}
                {activeDetail === 'unassigned' && <Calendar className="w-5 h-5 text-amber-500" />}
                {activeDetail === 'without-incharge' && <ShieldAlert className="w-5 h-5 text-red-600" />}
                
                {activeDetail === 'staff' && "Total Nursing Staff Details"}
                {activeDetail === 'onduty' && "Nurses On Duty Now"}
                {activeDetail === 'unassigned' && "Unassigned Nurses Details"}
                {activeDetail === 'without-incharge' && "Wards/Shifts Needing In-charge"}
              </h3>
              <button 
                onClick={() => setActiveDetail(null)}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {detailLoading ? (
              <div className="py-10 text-center text-indigo-500 font-semibold animate-pulse">
                Loading details...
              </div>
            ) : detailData.length === 0 ? (
              <div className="py-8 text-center text-gray-400 font-medium bg-gray-50 rounded-lg">
                No records found.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-gray-50/95 backdrop-blur z-10">
                    <tr className="border-b border-gray-200 text-xs font-bold text-gray-600 uppercase tracking-wider">
                      {activeDetail === 'staff' && (
                        <>
                          <th className="py-3 px-4">Nurse ID</th>
                          <th className="py-3 px-4">Name</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Department</th>
                          <th className="py-3 px-4">Status</th>
                        </>
                      )}
                      {activeDetail === 'onduty' && (
                        <>
                          <th className="py-3 px-4">Nurse ID</th>
                          <th className="py-3 px-4">Name</th>
                          <th className="py-3 px-4">Ward</th>
                          <th className="py-3 px-4">Shift</th>
                          <th className="py-3 px-4">Work Type</th>
                        </>
                      )}
                      {activeDetail === 'unassigned' && (
                        <>
                          <th className="py-3 px-4">Nurse ID</th>
                          <th className="py-3 px-4">Name</th>
                          <th className="py-3 px-4">Category</th>
                          <th className="py-3 px-4">Reason</th>
                        </>
                      )}
                      {activeDetail === 'without-incharge' && (
                        <>
                          <th className="py-3 px-4">Ward Code</th>
                          <th className="py-3 px-4">Ward Name</th>
                          <th className="py-3 px-4">Shift Label</th>
                          <th className="py-3 px-4">Assigned Staff</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detailData.map((row, i) => (
                      <tr key={i} className="hover:bg-indigo-50/30 transition-colors text-sm">
                        {activeDetail === 'staff' && (
                          <>
                            <td className="py-3 px-4 font-semibold text-gray-900">{row.nurseId}</td>
                            <td className="py-3 px-4">{row.name}</td>
                            <td className="py-3 px-4 text-xs text-indigo-700 bg-indigo-50 rounded inline-block mt-2 px-2 py-1">{row.category}</td>
                            <td className="py-3 px-4">{row.department}</td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-1 bg-green-50 text-green-700 font-bold text-xs rounded">{row.status}</span>
                            </td>
                          </>
                        )}
                        {activeDetail === 'onduty' && (
                          <>
                            <td className="py-3 px-4 font-semibold text-gray-900">{row.nurseId}</td>
                            <td className="py-3 px-4">{row.name}</td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-gray-800">{row.wardCode}</div>
                              <div className="text-xs text-gray-500">{row.wardName}</div>
                            </td>
                            <td className="py-3 px-4 font-medium text-indigo-700">{row.shiftLabel}</td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-1 font-bold text-xs rounded ${row.workType === 'In-charge' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                                {row.workType}
                              </span>
                            </td>
                          </>
                        )}
                        {activeDetail === 'unassigned' && (
                          <>
                            <td className="py-3 px-4 font-semibold text-gray-900">{row.nurseId}</td>
                            <td className="py-3 px-4">{row.name}</td>
                            <td className="py-3 px-4 text-xs text-gray-600">{row.category}</td>
                            <td className="py-3 px-4 font-medium text-amber-600">{row.reason}</td>
                          </>
                        )}
                        {activeDetail === 'without-incharge' && (
                          <>
                            <td className="py-3 px-4 font-bold text-[#061E8A]">{row.wardCode}</td>
                            <td className="py-3 px-4 text-gray-600">{row.wardName}</td>
                            <td className="py-3 px-4 font-semibold text-gray-800">{row.shiftLabel}</td>
                            <td className="py-3 px-4 font-medium text-gray-600">{row.assignedStaffCount} Staff</td>
                            <td className="py-3 px-4 text-right">
                              <Link 
                                to={`/nurse/head-nurse/ward-incharge?wardCode=${row.wardCode}&date=${row.date}&shiftId=${row.shiftId}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded transition-colors uppercase tracking-wider"
                              >
                                Assign
                              </Link>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Global Nursing Coverage Summary */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm mt-4 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="font-bold text-gray-800 uppercase tracking-wider text-sm flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#061E8A]" />
              Global Nursing Coverage (Current Shift)
            </h3>
            <Link to="/nurse/head-nurse/ward-incharge" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider">
              Manage Ward In-charges &rarr;
            </Link>
          </div>
          
          <div className="p-4">
            {stats?.coverage && stats.coverage.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Ward Code</th>
                      <th className="py-3 px-4">Ward Name</th>
                      <th className="py-3 px-4">Assigned Staff</th>
                      <th className="py-3 px-4">Ward In-charge</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stats.coverage.map((c, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-gray-900 text-sm">{c.wardCode}</td>
                        <td className="py-3 px-4 text-sm text-gray-700">{c.wardName}</td>
                        <td className="py-3 px-4 text-sm font-semibold text-[#061E8A]">{c.assignedNursesCount} Staff</td>
                        <td className="py-3 px-4">
                          {c.hasIncharge ? (
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-gray-900">{c.inchargeNurseName}</span>
                              <span className="text-xs text-gray-500">{c.inchargeNurseId}</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded">
                              <AlertTriangle className="w-3 h-3" />
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link 
                            to={`/nurse/head-nurse/ward-incharge?wardCode=${c.wardCode}&date=${todayStr}`} 
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider"
                          >
                            Update
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3 border border-gray-100">
                  <ClipboardCheck className="w-8 h-8 text-gray-300" />
                </div>
                <h4 className="font-bold text-gray-700">No Active Shift</h4>
                <p className="text-sm text-gray-400 mt-1 max-w-sm">
                  No active shift right now.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
