import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";
import { 
  Users, AlertTriangle, Activity, Calendar, ShieldAlert, X, ChevronRight,
  BedDouble, Info, Clock, CheckCheck
} from "lucide-react";
import { 
  getHeadNurseDashboard, getHeadNurseStaff, getHeadNurseOnDuty, 
  getHeadNurseUnassigned, getHeadNurseWardsWithoutIncharge 
} from "../../../services/nurseService";
import toast from "react-hot-toast";

export default function HeadNurseDashboard() {
  const { profile } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Detail View State
  const [activeDetail, setActiveDetail] = useState(null); // 'staff', 'onduty', 'unassigned', 'without-incharge'
  const [detailData, setDetailData] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const toLocalDateString = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const todayStr = toLocalDateString();
  const now = new Date();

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
    if (activeDetail === type) {
      setActiveDetail(null);
      return;
    }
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
      }
    } catch (error) {
      toast.error("Failed to load details");
      setActiveDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const formatName = (name) => {
    if (!name) return "Head Nurse";
    return name.replace(/\sstaff$/i, '').trim();
  };

  return (
    <div className="flex flex-col gap-6 font-['Inter',sans-serif]">
      
      {/* ================= HEADER ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Good {now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, {formatName(profile?.name)}
          </h1>
          <p className="text-[14px] text-gray-500 font-medium mt-1 flex items-center gap-2">
            {loading ? (
              <span className="animate-pulse bg-gray-200 h-4 w-48 rounded"></span>
            ) : !stats?.assignedUnit || stats.assignedUnit === "No active shift" || stats.assignedUnit.includes("No active") ? (
              <>
                <span className="font-bold text-gray-700">Head Nurse</span>
                <span className="text-gray-300">•</span>
                <span>No active unit assignment for this shift</span>
              </>
            ) : (
              <>
                <span className="font-bold text-gray-700">Head Nurse</span>
                <span className="text-gray-300">•</span>
                <span>{stats?.assignedUnit === 'Global View' ? 'Global Administration' : stats?.assignedUnit}</span>
                <span className="text-gray-300">•</span>
                <span>{stats?.currentShiftLabel || "No Active Shift"}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
            <Clock size={18} className="text-[#061E8A]" />
            <span className="text-[13px] font-bold text-gray-700">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          </div>
          <div className="flex items-center gap-2 mt-1 px-2">
            {!loading && stats?.assignedUnit && (
              <span className="text-[10px] font-bold text-[#061E8A] bg-[#EAF6FF] px-2 py-0.5 rounded uppercase tracking-widest">
                {stats.assignedUnit === 'Global View' ? 'Global Administration' : 'Unit Administration'}
              </span>
            )}
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Last updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </span>
          </div>
        </div>
      </div>

      {/* ================= KPI CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Unit Status */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Unit Occupancy</h3>
            <div className="flex items-baseline gap-1.5 mt-2">
              {loading ? (
                <span className="text-[28px] font-extrabold text-gray-400 leading-none">—</span>
              ) : !stats?.assignedUnit || stats?.assignedUnit === "Loading..." ? (
                <span className="text-[28px] font-extrabold text-gray-400 leading-none">—</span>
              ) : (
                <>
                  <span className="text-[28px] font-extrabold text-[#061E8A] leading-none">{stats.bedOccupancyPercent}%</span>
                  <span className="text-[12px] font-bold text-gray-400">{stats.unitBedsOccupied} of {stats.unitBedsTotal} Beds</span>
                </>
              )}
            </div>
          </div>
          <div className="w-11 h-11 bg-[#EAF6FF] text-[#061E8A] rounded-full flex items-center justify-center shrink-0">
            <BedDouble size={20} />
          </div>
        </div>

        {/* Assigned Staff */}
        <div 
          onClick={() => handleCardClick('onduty')}
          className={`bg-white rounded-2xl p-5 border shadow-sm flex items-center justify-between cursor-pointer transition-all duration-300 ${activeDetail === 'onduty' ? 'border-[#061E8A] shadow-md ring-1 ring-[#061E8A]/20' : 'border-gray-200 hover:border-[#061E8A]/50'}`}
        >
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">On Duty Staff</h3>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-[28px] font-extrabold text-[#061E8A] leading-none">{loading ? "-" : stats?.todayAssignedNurses || 0}</span>
              <span className="text-[12px] font-bold text-gray-400">Nurses</span>
            </div>
          </div>
          <div className="w-11 h-11 bg-[#EAF6FF] text-[#061E8A] rounded-full flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
        </div>

        {/* Critical Cases */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Critical Cases</h3>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className={`text-[28px] font-extrabold leading-none ${!loading && stats?.criticalCasesCount > 0 ? 'text-rose-600' : 'text-gray-400'}`}>
                {loading ? "-" : stats?.criticalCasesCount || 0}
              </span>
              <span className="text-[12px] font-bold text-gray-400">Patients</span>
            </div>
          </div>
          <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${!loading && stats?.criticalCasesCount > 0 ? 'bg-rose-100 text-rose-600' : 'bg-gray-100 text-gray-400'}`}>
            <AlertTriangle size={20} />
          </div>
        </div>

        {/* Operational Issues */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Operational Issues</h3>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className={`text-[28px] font-extrabold leading-none ${!loading && stats?.pendingOperationalIssuesCount > 0 ? 'text-amber-500' : 'text-gray-400'}`}>
                {loading ? "-" : stats?.pendingOperationalIssuesCount || 0}
              </span>
              <span className="text-[12px] font-bold text-gray-400">Warnings</span>
            </div>
          </div>
          <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${!loading && stats?.pendingOperationalIssuesCount > 0 ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-gray-400'}`}>
            <ShieldAlert size={20} />
          </div>
        </div>
      </div>

      {/* ================= INTERACTIVE DETAIL PANE ================= */}
      {activeDetail && (
        <div className="bg-white rounded-[20px] border border-gray-200 shadow-[0_4px_20px_rgba(0,0,0,0.05)] overflow-hidden animate-in slide-in-from-top-4 duration-300">
          <div className="px-6 py-4 flex justify-between items-center bg-[#F8FAFC] border-b border-gray-200">
            <h3 className="font-extrabold text-[#061E8A] tracking-tight text-[15px] flex items-center gap-2">
              {activeDetail === 'staff' && <Users size={18} />}
              {activeDetail === 'onduty' && <Activity size={18} className="text-[#061E8A]" />}
              {activeDetail === 'unassigned' && <Calendar size={18} className="text-amber-500" />}
              {activeDetail === 'without-incharge' && <ShieldAlert size={18} className="text-rose-600" />}
              
              {activeDetail === 'staff' && "Total Nursing Staff Details"}
              {activeDetail === 'onduty' && "Nurses On Duty"}
              {activeDetail === 'unassigned' && "Unassigned Staff Directory"}
              {activeDetail === 'without-incharge' && "Wards Requiring In-charge Assignment"}
            </h3>
            <button 
              onClick={() => setActiveDetail(null)}
              className="p-1.5 hover:bg-gray-200 rounded-full transition-colors text-gray-500 cursor-pointer bg-transparent border-none outline-none"
            >
              <X size={18} />
            </button>
          </div>
          
          <div className="p-0">
            {detailLoading ? (
              <div className="py-16 text-center text-[13px] font-bold text-[#061E8A] animate-pulse">
                Fetching details...
              </div>
            ) : detailData.length === 0 ? (
              <div className="py-12 text-center text-[13px] font-bold text-gray-400 bg-gray-50/50">
                No records found.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[400px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#F8FAFC] z-10 shadow-sm">
                    <tr className="border-b border-gray-200">
                      {activeDetail === 'staff' && (
                        <>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Nurse ID</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Name</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Category</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Department</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                        </>
                      )}
                      {activeDetail === 'onduty' && (
                        <>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Nurse ID</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Name</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Ward</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Shift</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Role</th>
                        </>
                      )}
                      {activeDetail === 'unassigned' && (
                        <>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Nurse ID</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Name</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Category</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Reason</th>
                        </>
                      )}
                      {activeDetail === 'without-incharge' && (
                        <>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Ward Code</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Ward Name</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Shift</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Assigned Staff</th>
                          <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-right">Action</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detailData.map((row, i) => (
                      <tr key={i} className="hover:bg-[#F8FAFC]/80 transition-colors">
                        {activeDetail === 'staff' && (
                          <>
                            <td className="py-3.5 px-6 text-[13px] font-bold text-gray-900">{row.nurseId}</td>
                            <td className="py-3.5 px-6 text-[13px] font-medium text-gray-700">{row.name}</td>
                            <td className="py-3.5 px-6">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#061E8A] bg-[#EAF6FF] px-2.5 py-1 rounded-md">{row.category}</span>
                            </td>
                            <td className="py-3.5 px-6 text-[13px] text-gray-600">{row.department}</td>
                            <td className="py-3.5 px-6">
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold text-[10px] uppercase tracking-wider rounded-md">{row.status}</span>
                            </td>
                          </>
                        )}
                        {activeDetail === 'onduty' && (
                          <>
                            <td className="py-3.5 px-6 text-[13px] font-bold text-gray-900">{row.nurseId}</td>
                            <td className="py-3.5 px-6 text-[13px] font-medium text-gray-700">{row.name}</td>
                            <td className="py-3.5 px-6">
                              <div className="font-bold text-[13px] text-[#061E8A]">{row.wardCode}</div>
                              <div className="text-[11px] text-gray-500 font-medium">{row.wardName}</div>
                            </td>
                            <td className="py-3.5 px-6 text-[13px] font-semibold text-gray-700">{row.shiftLabel}</td>
                            <td className="py-3.5 px-6">
                              <span className={`px-2.5 py-1 font-bold text-[10px] uppercase tracking-wider rounded-md ${row.workType === 'In-charge' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                                {row.workType}
                              </span>
                            </td>
                          </>
                        )}
                        {activeDetail === 'unassigned' && (
                          <>
                            <td className="py-3.5 px-6 text-[13px] font-bold text-gray-900">{row.nurseId}</td>
                            <td className="py-3.5 px-6 text-[13px] font-medium text-gray-700">{row.name}</td>
                            <td className="py-3.5 px-6 text-[12px] font-semibold text-gray-500">{row.category}</td>
                            <td className="py-3.5 px-6 text-[13px] font-semibold text-amber-600">{row.reason}</td>
                          </>
                        )}
                        {activeDetail === 'without-incharge' && (
                          <>
                            <td className="py-3.5 px-6 text-[13px] font-bold text-rose-600">{row.wardCode}</td>
                            <td className="py-3.5 px-6 text-[13px] font-medium text-gray-700">{row.wardName}</td>
                            <td className="py-3.5 px-6 text-[13px] font-semibold text-gray-700">{row.shiftLabel}</td>
                            <td className="py-3.5 px-6 text-[13px] font-bold text-gray-600">{row.assignedStaffCount} Staff</td>
                            <td className="py-3.5 px-6 text-right">
                              <Link 
                                to={`/nurse/head-nurse/ward-incharge?wardCode=${row.wardCode}&date=${row.date}&shiftId=${row.shiftId}`}
                                className="inline-flex items-center justify-center text-[11px] font-bold text-white bg-[#061E8A] hover:bg-[#041566] px-4 py-1.5 rounded-lg transition-colors uppercase tracking-widest"
                              >
                                Assign Now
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
        </div>
      )}

      {/* ================= MAIN CONTENT ROW 1 ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Critical Alerts */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
            <AlertTriangle className="text-rose-500" size={18} />
            <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Critical Patient Alerts</h4>
          </div>

          {loading ? (
            <div className="py-6 text-center">
              <div className="animate-pulse flex flex-col gap-3">
                {[1, 2].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl w-full"></div>)}
              </div>
            </div>
          ) : !stats?.criticalPatients || stats.criticalPatients.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <CheckCheck size={28} className="text-emerald-400 mb-2" />
              <p className="text-[13px] font-semibold text-gray-500">No critical patient alerts in unit</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.criticalPatients.map((p, idx) => (
                <div key={idx} className="p-4 bg-rose-50 border-l-[3px] border-rose-500 rounded-r-xl flex items-center justify-between">
                  <div>
                    <h5 className="text-[14px] font-bold text-gray-900 leading-tight mb-1">{p.bed} - {p.patientName}</h5>
                    <p className="text-[12px] font-medium text-rose-700">{p.severityReason}</p>
                    <p className="text-[11px] font-bold text-gray-400 uppercase mt-1.5">Last Vitals: {p.lastVitalsTime}</p>
                  </div>
                  <Link to="/nurse/patients" className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg uppercase tracking-wider transition-colors shadow-sm">
                    View
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Operational Issues */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
            <ShieldAlert className="text-amber-500" size={18} />
            <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Operational Issues</h4>
          </div>

          {loading ? (
            <div className="py-6 text-center">
              <div className="animate-pulse flex flex-col gap-3">
                {[1, 2].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl w-full"></div>)}
              </div>
            </div>
          ) : !stats?.operationalIssues || stats.operationalIssues.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
              <CheckCheck size={28} className="text-emerald-400 mb-2" />
              <p className="text-[13px] font-semibold text-gray-500">Unit operations normal</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.operationalIssues.map((issue, idx) => (
                <div key={idx} className={`p-4 border-l-[3px] rounded-r-xl ${issue.priority === 'High' ? 'bg-rose-50 border-rose-500' : 'bg-amber-50 border-amber-500'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${issue.priority === 'High' ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'}`}>
                      {issue.priority} Priority
                    </span>
                  </div>
                  <p className={`text-[13px] font-semibold ${issue.priority === 'High' ? 'text-rose-900' : 'text-amber-900'}`}>
                    {issue.issue}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================= MAIN CONTENT ROW 2 ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Unit Activity */}
        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
            <Activity className="text-[#061E8A]" size={18} />
            <h4 className="text-[16px] font-bold tracking-tight text-gray-900">Today's Unit Movement</h4>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
              <div className="text-[20px] font-extrabold text-[#061E8A] leading-none">{loading ? "-" : stats?.unitAdmissionsToday || 0}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Admitted</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
              <div className="text-[20px] font-extrabold text-[#061E8A] leading-none">{loading ? "-" : stats?.unitDischargesToday || 0}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Discharged</div>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
              <div className="text-[20px] font-extrabold text-[#061E8A] leading-none">{loading ? "-" : stats?.unitAwaitingBedToday || 0}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Awaiting Bed</div>
            </div>
          </div>
          
          {loading ? (
            <div className="py-4 text-center">
              <div className="animate-pulse flex flex-col gap-4">
                <div className="h-6 bg-gray-100 rounded w-full"></div>
                <div className="h-6 bg-gray-100 rounded w-3/4"></div>
              </div>
            </div>
          ) : !stats?.unitMovements || stats.unitMovements.length === 0 ? (
            <div className="py-4 text-center text-[13px] font-medium text-gray-400 italic">No recent movements today.</div>
          ) : (
            <ul className="flex flex-col gap-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100">
              {stats.unitMovements.map((act, idx) => (
                <li key={idx} className="flex items-start gap-4 relative">
                  <div className={`w-[16px] h-[16px] rounded-full bg-white border-[4px] z-10 shrink-0 mt-0.5 ${act.action === 'Admitted' ? 'border-emerald-500' : act.action === 'Discharged' ? 'border-[#061E8A]' : 'border-amber-500'}`} />
                  <div className="flex flex-col">
                    <span className="text-[13px] font-bold text-gray-800">
                      {act.patientName} <span className="text-gray-500 font-medium">was {act.action.toLowerCase()}</span>
                    </span>
                    <span className="text-[11px] font-bold text-gray-400 tracking-wider">{act.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Global/Unit Coverage Snapshot */}
        <div className="bg-white rounded-[20px] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-white">
            <h3 className="font-extrabold text-gray-900 text-[16px] flex items-center gap-2">
              <Users className="text-[#061E8A]" size={18} />
              Coverage Snapshot
            </h3>
            <Link to="/nurse/head-nurse/ward-incharge" className="text-[12px] font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors">
              Manage <ChevronRight size={14} />
            </Link>
          </div>
          
          <div className="p-0 flex-1">
            {loading ? (
              <div className="py-16 text-center">
                <div className="animate-pulse flex flex-col gap-3 px-6">
                  {[1, 2, 3].map(i => <div key={i} className="h-10 bg-gray-100 rounded-lg w-full"></div>)}
                </div>
              </div>
            ) : stats?.coverage && stats.coverage.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-gray-200">
                      <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Ward</th>
                      <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">Staff</th>
                      <th className="py-3.5 px-6 text-[11px] font-bold text-gray-400 uppercase tracking-widest">In-charge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stats.coverage.map((c, idx) => (
                      <tr key={idx} className="hover:bg-[#F8FAFC]/50 transition-colors">
                        <td className="py-4 px-6 text-[14px] font-extrabold text-[#061E8A]">{c.wardCode}</td>
                        <td className="py-4 px-6 text-[13px] font-bold text-gray-800">{c.assignedNursesCount} Staff</td>
                        <td className="py-4 px-6">
                          {c.hasIncharge ? (
                            <div className="flex flex-col">
                              <span className="text-[12px] font-bold text-gray-900 leading-tight">{c.inchargeNurseName}</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                              <AlertTriangle size={10} /> None
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 flex flex-col items-center justify-center text-center bg-gray-50/30">
                <p className="text-[13px] text-gray-500 mt-1 font-medium max-w-sm">
                  No active shift data available for coverage summary.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
