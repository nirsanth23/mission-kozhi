import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useNurseProfile } from "../context/NurseProfileContext";
import { 
  Users, AlertTriangle, Activity, Calendar, ShieldAlert, X, ChevronRight,
  BedDouble, Clock, CheckCheck, Crown, LayoutDashboard
} from "lucide-react";
import { 
  getHeadNurseDashboard, getHeadNurseStaff, getHeadNurseOnDuty, 
  getHeadNurseUnassigned
} from "../../../services/nurseService";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseStatCard from "../components/common/NurseStatCard";
import NurseBadge from "../components/common/NurseBadge";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { customSwal } from "../../../utils/customSwal";

export default function HeadNurseDashboard() {
  const { profile, nurseContext } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Detail View State
  const [activeDetail, setActiveDetail] = useState(null); // 'staff', 'onduty', 'unassigned'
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
      customSwal.fire({ title: 'Error', text: "Failed to load dashboard data", icon: 'error' });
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
      }
    } catch (error) {
      customSwal.fire({ title: 'Error', text: "Failed to load details", icon: 'error' });
      setActiveDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const formatName = (name) => {
    if (!name) return "Head Nurse";
    return name.replace(/\sstaff$/i, '').trim();
  };

  const getWardCoverage = () => {
    if (!stats || !stats.coverage) return { covered: 0, total: stats?.totalWards || 0 };
    const covered = stats.coverage.filter(c => c.assignedNursesCount > 0).length;
    return { covered, total: stats.totalWards || 0 };
  };

  const coverage = getWardCoverage();

  const getSubtitle = () => {
    if (loading) return "Loading assignment...";
    if (!stats?.assignedUnit || stats.assignedUnit === "No active shift" || stats.assignedUnit.includes("No active")) {
      return "Head Nurse • No active unit assignment for this shift";
    }
    const unitName = stats.assignedUnit === 'Global View' ? 'Global Administration' : stats.assignedUnit;
    return `Head Nurse • ${unitName}${stats.currentShiftLabel ? " • " + stats.currentShiftLabel : ""}`;
  };

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
      
      {/* ================= HEADER ================= */}
      <NursePageHeader 
        title={`Good ${now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening'}, ${formatName(profile?.name)}`}
        subtitle={getSubtitle()}
        action={
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-xl shadow-sm border border-slate-200">
              <Clock size={16} className="text-[#061E8A]" />
              <span className="text-xs font-bold text-slate-700">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
            </div>
            <div className="flex items-center gap-2 mt-1 px-2">
              {!loading && stats?.assignedUnit && (
                <span className="text-[10px] font-bold text-[#061E8A] bg-[#EAF6FF] px-2 py-0.5 rounded uppercase tracking-wider">
                  {stats.assignedUnit === 'Global View' ? 'Global Admin' : 'Unit Admin'}
                </span>
              )}
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Updated {now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          </div>
        }
      />

      {nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE" ? (
        <div><NurseDutyBlock /></div>
      ) : (
        <>
          {/* ================= KPI CARDS ================= */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            
            {/* On-Duty Nursing Staff */}
            <div 
              onClick={() => handleCardClick('onduty')}
              className={`bg-white rounded-2xl p-6 border shadow-sm flex flex-col justify-center gap-2 cursor-pointer transition-all duration-200 hover:-translate-y-1 ${activeDetail === 'onduty' ? 'border-[#061E8A] shadow-md ring-1 ring-[#061E8A]/20' : 'border-slate-100 hover:border-[#061E8A]/30'}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">On Duty Staff</span>
                <Users size={18} className="text-[#061E8A]" />
              </div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl font-black text-slate-900 leading-none">{loading ? "—" : (stats?.todayAssignedNurses || 0)}</span>
                <span className="text-xs font-bold text-slate-400">Nurses</span>
              </div>
            </div>

            <NurseStatCard 
              label="Ward Coverage"
              value={loading ? "—" : coverage.covered}
              trend={`of ${coverage.total} Wards`}
              icon={LayoutDashboard}
              isBlueBorder
            />

            <NurseStatCard 
              label="Room Occupancy"
              value={loading || !stats?.assignedUnit || stats?.assignedUnit === "Loading..." ? "—" : `${stats.bedOccupancyPercent}%`}
              trend={loading || !stats?.assignedUnit || stats?.assignedUnit === "Loading..." ? "" : `${stats.unitBedsOccupied}/${stats.unitBedsTotal} Beds`}
              icon={BedDouble}
              isEmeraldBorder={(stats?.bedOccupancyPercent || 0) > 0}
            />

            <NurseStatCard 
              label="Critical Cases"
              value={loading ? "—" : (stats?.criticalCasesCount || 0)}
              trend="Patients"
              icon={AlertTriangle}
              fontColor={!loading && stats?.criticalCasesCount > 0 ? 'text-rose-600' : undefined}
              isRedBorder={!loading && stats?.criticalCasesCount > 0}
            />

            <NurseStatCard 
              label="Issues"
              value={loading ? "—" : (stats?.pendingOperationalIssuesCount || 0)}
              trend="Warnings"
              icon={ShieldAlert}
              fontColor={!loading && stats?.pendingOperationalIssuesCount > 0 ? 'text-amber-500' : undefined}
              isOrangeBorder={!loading && stats?.pendingOperationalIssuesCount > 0}
            />

          </div>

          {/* ================= INTERACTIVE DETAIL PANE ================= */}
          {activeDetail && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden animate-in slide-in-from-top-4 duration-300">
              <div className="px-6 py-4 flex justify-between items-center bg-slate-50 border-b border-slate-200">
                <h3 className="font-bold text-[#061E8A] text-sm flex items-center gap-2">
                  {activeDetail === 'staff' && <Users size={16} />}
                  {activeDetail === 'onduty' && <Activity size={16} />}
                  {activeDetail === 'unassigned' && <Calendar size={16} />}
                  
                  {activeDetail === 'staff' && "Total Nursing Staff Details"}
                  {activeDetail === 'onduty' && "Nurses On Duty"}
                  {activeDetail === 'unassigned' && "Unassigned Staff Directory"}
                </h3>
                <button 
                  onClick={() => setActiveDetail(null)}
                  className="p-1 hover:bg-slate-200 rounded transition-colors text-slate-500 cursor-pointer bg-transparent border-none"
                >
                  <X size={16} />
                </button>
              </div>
              
              <div className="p-0">
                {detailLoading ? (
                  <div className="py-12 text-center text-sm font-semibold text-slate-500 animate-pulse">
                    Fetching details...
                  </div>
                ) : detailData.length === 0 ? (
                  <NurseEmptyState icon={Users} title="No records found" />
                ) : (
                  <div className="overflow-x-auto max-h-[400px]">
                    <table className="w-full text-left">
                      <thead className="sticky top-0 bg-slate-50 z-10 shadow-sm border-b border-slate-200">
                        <tr>
                          {activeDetail === 'staff' && (
                            <>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Nurse ID</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Department</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                            </>
                          )}
                          {activeDetail === 'onduty' && (
                            <>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Nurse ID</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Ward</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Shift</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                            </>
                          )}
                          {activeDetail === 'unassigned' && (
                            <>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Nurse ID</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Name</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                              <th className="py-3 px-6 text-xs font-bold text-slate-500 uppercase tracking-wider">Reason</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {detailData.map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50 transition-colors">
                            {activeDetail === 'staff' && (
                              <>
                                <td className="py-3 px-6 font-semibold text-slate-900">{row.nurseId}</td>
                                <td className="py-3 px-6 font-medium text-slate-700">{row.name}</td>
                                <td className="py-3 px-6">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#061E8A] bg-[#EAF6FF] px-2 py-1 rounded">{row.category}</span>
                                </td>
                                <td className="py-3 px-6 text-slate-600">{row.department}</td>
                                <td className="py-3 px-6">
                                  <NurseBadge status={row.status} />
                                </td>
                              </>
                            )}
                            {activeDetail === 'onduty' && (
                              <>
                                <td className="py-3 px-6 font-semibold text-slate-900">{row.nurseId}</td>
                                <td className="py-3 px-6 font-medium text-slate-700">{row.name}</td>
                                <td className="py-3 px-6">
                                  <div className="font-semibold text-slate-900">{row.wardCode}</div>
                                  <div className="text-[10px] text-slate-500">{row.wardName}</div>
                                </td>
                                <td className="py-3 px-6 font-medium text-slate-700">{row.shiftLabel}</td>
                                <td className="py-3 px-6">
                                  {row.workType === 'In-charge' || row.workType === 'Head Nurse' ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 px-2 py-1 rounded">
                                      <Crown size={12}/> In-Charge
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2 py-1 rounded">
                                      General Care
                                    </span>
                                  )}
                                </td>
                              </>
                            )}
                            {activeDetail === 'unassigned' && (
                              <>
                                <td className="py-3 px-6 font-semibold text-slate-900">{row.nurseId}</td>
                                <td className="py-3 px-6 font-medium text-slate-700">{row.name}</td>
                                <td className="py-3 px-6 text-slate-500">{row.category}</td>
                                <td className="py-3 px-6 text-amber-600 font-medium">{row.reason}</td>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Critical Alerts */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-3">
                <AlertTriangle className="text-rose-500" size={18} />
                <h4 className="text-base font-semibold text-slate-900">Critical Patient Alerts</h4>
              </div>

              {loading ? (
                <div className="py-6 text-center">
                  <div className="animate-pulse flex flex-col gap-3">
                    {[1, 2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl w-full"></div>)}
                  </div>
                </div>
              ) : !stats?.criticalPatients || stats.criticalPatients.length === 0 ? (
                <NurseEmptyState icon={CheckCheck} title="No critical alerts" description="No critical patient alerts currently." />
              ) : (
                <div className="flex flex-col gap-3">
                  {stats.criticalPatients.map((p, idx) => (
                    <div key={idx} className="p-4 bg-rose-50 border-l-4 border-rose-500 rounded-r-xl flex items-center justify-between">
                      <div>
                        <h5 className="text-sm font-bold text-slate-900 mb-1">{p.bed} - {p.patientName}</h5>
                        <p className="text-xs font-semibold text-rose-700">{p.severityReason}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Last Vitals: {p.lastVitalsTime}</p>
                      </div>
                      <Link to="/nurse/patients" className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg uppercase tracking-wider transition-colors shadow-sm whitespace-nowrap">
                        View
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Operational Issues */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-3">
                <ShieldAlert className="text-amber-500" size={18} />
                <h4 className="text-base font-semibold text-slate-900">Operational Issues</h4>
              </div>

              {loading ? (
                <div className="py-6 text-center">
                  <div className="animate-pulse flex flex-col gap-3">
                    {[1, 2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl w-full"></div>)}
                  </div>
                </div>
              ) : !stats?.operationalIssues || stats.operationalIssues.length === 0 ? (
                <NurseEmptyState icon={CheckCheck} title="Operations Normal" description="Unit operations are normal." />
              ) : (
                <div className="flex flex-col gap-3">
                  {stats.operationalIssues.map((issue, idx) => (
                    <div key={idx} className={`p-4 border-l-4 rounded-r-xl ${issue.priority === 'High' ? 'bg-rose-50 border-rose-500' : 'bg-amber-50 border-amber-500'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${issue.priority === 'High' ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'}`}>
                          {issue.priority} Priority
                        </span>
                      </div>
                      <p className={`text-sm font-semibold ${issue.priority === 'High' ? 'text-rose-900' : 'text-amber-900'}`}>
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
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-3">
                <Activity className="text-[#061E8A]" size={18} />
                <h4 className="text-base font-semibold text-slate-900">Today's Unit Movement</h4>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mb-2">
                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-100">
                  <div className="text-2xl font-black text-[#061E8A] leading-none">{loading ? "-" : stats?.unitAdmissionsToday || 0}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Admitted</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-100">
                  <div className="text-2xl font-black text-[#061E8A] leading-none">{loading ? "-" : stats?.unitDischargesToday || 0}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Discharged</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-100">
                  <div className="text-2xl font-black text-[#061E8A] leading-none">{loading ? "-" : stats?.unitAwaitingBedToday || 0}</div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Awaiting Room</div>
                </div>
              </div>
              
              {loading ? (
                <div className="py-4 text-center">
                  <div className="animate-pulse flex flex-col gap-4">
                    <div className="h-6 bg-slate-100 rounded w-full"></div>
                    <div className="h-6 bg-slate-100 rounded w-3/4"></div>
                  </div>
                </div>
              ) : !stats?.unitMovements || stats.unitMovements.length === 0 ? (
                <div className="py-4 text-center text-xs font-medium text-slate-400 italic">No recent movements today.</div>
              ) : (
                <ul className="flex flex-col gap-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100 mt-2">
                  {stats.unitMovements.map((act, idx) => (
                    <li key={idx} className="flex items-start gap-4 relative">
                      <div className={`w-4 h-4 rounded-full bg-white border-4 z-10 shrink-0 mt-0.5 ${act.action === 'Admitted' ? 'border-emerald-500' : act.action === 'Discharged' ? 'border-[#061E8A]' : 'border-amber-500'}`} />
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-slate-800">
                          {act.patientName} <span className="text-slate-500 font-medium">was {act.action.toLowerCase()}</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 tracking-wider">{act.time}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Global/Unit Coverage Snapshot */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col gap-4 p-6">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="text-[#061E8A]" size={18} />
                  <h3 className="font-semibold text-slate-900 text-base">Coverage Snapshot</h3>
                </div>
                <Link to="/nurse/head-nurse/schedule" className="text-xs font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors">
                  View Schedule <ChevronRight size={14} />
                </Link>
              </div>
              
              <div className="p-0 flex-1">
                {loading ? (
                  <div className="py-8 text-center">
                    <div className="animate-pulse flex flex-col gap-3">
                      {[1, 2, 3].map(i => <div key={i} className="h-10 bg-slate-100 rounded-lg w-full"></div>)}
                    </div>
                  </div>
                ) : stats?.coverage && stats.coverage.length > 0 ? (
                  <div className="w-full overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-slate-500 font-bold tracking-wider uppercase text-xs">
                        <tr>
                          <th className="py-3 px-4">Ward / Unit</th>
                          <th className="py-3 px-4">Current Shift</th>
                          <th className="py-3 px-4 text-center">Nurses On Duty</th>
                          <th className="py-3 px-4 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                        {stats.coverage.map((c, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-[#061E8A]">{c.wardCode}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">{c.wardName}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {stats.currentShiftLabel || "N/A"}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-xs font-bold">{c.assignedNursesCount}</span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              {c.assignedNursesCount > 0 ? (
                                <NurseBadge status="Covered" />
                              ) : (
                                <NurseBadge status="Uncovered" />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <NurseEmptyState icon={LayoutDashboard} title="No Shift Data" description="No active shift data available for coverage summary." />
                )}
              </div>
            </div>

          </div>
        </>
      )}
      </div>
    </NurseLayout>
  );
}
