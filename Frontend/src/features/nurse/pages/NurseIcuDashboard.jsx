import React, { useEffect, useState } from "react";
import { useNurseProfile } from "../context/NurseProfileContext";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import { getNurseDashboardStats } from "../../../services/nurseService";
import { Link, useNavigate } from "react-router-dom";
import { Activity, Users, BedDouble, AlertCircle, FileText, ChevronRight } from "lucide-react";

export default function NurseIcuDashboard() {
  const { nurseContext, assignmentType, profile } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (nurseContext?.dutyContextStatus === 'ACTIVE') {
      fetchStats();
      const interval = setInterval(fetchStats, 60000);
      return () => clearInterval(interval);
    }
  }, [nurseContext, profile]);

  const fetchStats = async () => {
    try {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const nurseId = session?.username || profile?.nurseId || profile?.id || "N-001";
      const response = await getNurseDashboardStats(nurseId);
      setStats(response.data);
    } catch (err) {
      console.error("Failed to load ICU dashboard stats", err);
    } finally {
      setLoading(false);
    }
  };

  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') {
    return (
      <NurseLayout>
        <div className="p-8 max-w-7xl mx-auto space-y-6">
          <NurseDutyBlock />
        </div>
      </NurseLayout>
    );
  }

  const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <NurseLayout>
      <div className="p-8 max-w-7xl mx-auto space-y-8 font-sans">
        
        {/* Header Section */}
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">ICU Care Portal</h1>
            <p className="text-gray-500 font-medium mt-1">Assigned Unit: <span className="font-bold text-gray-700">{nurseContext?.roomNumber || 'Unknown'}</span></p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">{currentDate}</p>
            <div className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-full font-bold text-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              Shift Active
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center text-gray-500 py-12">Loading ICU data...</div>
        ) : (
          <>
            {/* Critical Alerts Banner */}
            {stats?.criticalAlerts?.length > 0 && (
              <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-2xl">
                <div className="flex items-start gap-4">
                  <AlertCircle className="text-red-500 mt-1" size={24} />
                  <div>
                    <h3 className="text-red-800 font-bold text-lg">Critical Alerts ({stats.criticalAlerts.length})</h3>
                    <ul className="mt-2 space-y-1">
                      {stats.criticalAlerts.slice(0, 3).map((alert, idx) => (
                        <li key={idx} className="text-red-700 text-sm flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-red-400 rounded-full"></span>
                          {alert}
                        </li>
                      ))}
                      {stats.criticalAlerts.length > 3 && (
                        <li className="text-red-600 text-sm font-semibold mt-2">
                          + {stats.criticalAlerts.length - 3} more critical alerts...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                  <Users size={32} />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">ICU Patients</p>
                  <p className="text-4xl font-extrabold text-[#061E8A]">{stats?.patientsInWard || 0}</p>
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <BedDouble size={32} />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Bed Occupancy</p>
                  <div className="flex items-baseline gap-2">
                    <p className="text-4xl font-extrabold text-gray-800">{stats?.bedsOccupied || 0}</p>
                    <p className="text-lg font-bold text-gray-400">/ {stats?.bedsTotal || 0}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center text-red-600">
                  <Activity size={32} />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-1">Critical Patients</p>
                  <p className="text-4xl font-extrabold text-red-600">{stats?.criticalPatientsCount || 0}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* ICU Patient Overview */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#FAFBFF]">
                    <h2 className="text-lg font-bold text-[#061E8A]">ICU Patient Overview</h2>
                    <Link to="/nurse/patients" className="text-sm font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1">
                      View All <ChevronRight size={16} />
                    </Link>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                      <thead className="bg-white">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Bed</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Patient</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Last Vitals</th>
                          <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Action</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-50">
                        {stats?.patientsInAssignedArea?.map((patient, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-3 py-1 bg-gray-100 text-gray-700 font-bold text-xs rounded-lg">{patient.bed}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-gray-900">{patient.name}</div>
                              <div className="text-xs text-gray-500 mt-0.5">{patient.diagnosis || 'Diagnosis N/A'}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                patient.status === 'Critical' ? 'bg-red-50 text-red-700' :
                                patient.status === 'Stable' ? 'bg-emerald-50 text-emerald-700' :
                                'bg-gray-50 text-gray-700'
                              }`}>
                                {patient.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">
                              {patient.lastVitals}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <button
                                onClick={() => navigate(`/nurse/service-charges?patientId=${patient.patientId}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs rounded-lg transition-colors"
                              >
                                Service Charges
                              </button>
                            </td>
                          </tr>
                        ))}
                        {(!stats?.patientsInAssignedArea || stats.patientsInAssignedArea.length === 0) && (
                          <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-gray-500 font-medium">
                              No admitted patients in this ICU unit.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Sidebar: Activity & Pending */}
              <div className="space-y-6">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Activity className="text-gray-400" size={20} />
                    Recent Activity
                  </h2>
                  <div className="space-y-4">
                    {stats?.recentWardActivity?.slice(0, 5).map((activity, idx) => (
                      <div key={idx} className="flex gap-4">
                        <div className="w-2 h-2 mt-2 rounded-full bg-blue-400 flex-shrink-0"></div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">{activity.description}</p>
                          <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                        </div>
                      </div>
                    ))}
                    {(!stats?.recentWardActivity || stats.recentWardActivity.length === 0) && (
                      <p className="text-sm text-gray-500">No recent activity.</p>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="text-gray-400" size={20} />
                    Pending Items
                  </h2>
                  <ul className="space-y-3">
                    {stats?.pendingItemsList?.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                        <div className="w-1.5 h-1.5 mt-1.5 rounded-full bg-orange-400 flex-shrink-0"></div>
                        <span className="text-sm text-gray-700 font-medium">{item}</span>
                      </li>
                    ))}
                    {(!stats?.pendingItemsList || stats.pendingItemsList.length === 0) && (
                      <p className="text-sm text-gray-500">All tasks completed.</p>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </NurseLayout>
  );
}
