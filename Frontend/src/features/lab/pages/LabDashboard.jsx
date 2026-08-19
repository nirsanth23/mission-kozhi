import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutList,
  Zap,
  RefreshCcw,
  CheckCircle2,
  Package,
  Home
} from 'lucide-react';
import { getLabRequests, getLabDashboardStats, getInventoryAlerts, acknowledgeAlert } from '../services/labService';

function LabDashboard() {
  const navigate = useNavigate();
  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [testData, setTestData] = useState([]);
  const [stats, setStats] = useState({
    pending: 0,
    urgent: 0,
    inProgress: 0,
    completed: 0,
    weeklyCompletedTests: 0,
    weeklyChangePercentage: 0,
    dailyVolumes: []
  });
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const fetchDashboard = async () => {
    if (isInitialLoad) setLoading(true);
    try {
      const [queue, backendStats, alertsRes] = await Promise.all([
        getLabRequests(),
        getLabDashboardStats(),
        getInventoryAlerts()
      ]);

      const sortedQueue = [...queue].sort((a, b) =>
        new Date(b.orderedAt || 0) - new Date(a.orderedAt || 0)
      );

      setTestData(sortedQueue);
      setStats({
        pending: backendStats.pendingTests || 0,
        urgent: queue.filter(t => t.priority === 'high').length, // Derived from queue
        inProgress: backendStats.myInProgress || 0,
        completed: backendStats.myCompleted || 0,
        weeklyCompletedTests: backendStats.weeklyCompletedTests || 0,
        weeklyChangePercentage: backendStats.weeklyChangePercentage || 0,
        dailyVolumes: backendStats.dailyVolumes || []
      });
      setAlerts(alertsRes.data || []);
      window.dispatchEvent(new Event('labDataUpdated'));
      setIsInitialLoad(false);
    } catch (error) {
      console.error("Error fetching lab dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (alertId) => {
    try {
      await acknowledgeAlert(alertId);
      fetchDashboard();
    } catch (error) {
      console.error("Error acknowledging alert:", error);
    }
  };


  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 10000);
    return () => clearInterval(interval);
  }, []);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'SENT_TO_LAB':
      case 'PENDING': return 'bg-blue-50 text-blue-700';
      case 'IN_PROGRESS': return 'bg-yellow-50 text-yellow-700';
      case 'SAMPLE_COLLECTED': return 'bg-purple-50 text-purple-700';
      case 'PROCESSING': return 'bg-orange-50 text-orange-700';
      case 'COMPLETED': return 'bg-green-50 text-green-700';
      default: return 'bg-gray-50 text-gray-600';
    }
  };

  const changeMonth = (direction) => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + direction, 1));
  };

  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const firstDayOfWeek = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const isCurrentMonth = today.getMonth() === calendarMonth.getMonth() && today.getFullYear() === calendarMonth.getFullYear();

  const formattedDate = today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
        <main className="flex-1 overflow-auto p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                <Home className="text-[#061E8A]" size={26} />
                Lab Dashboard
              </h1>
              <p className="text-sm text-gray-400 font-medium mt-0.5">
                Overview of all lab tests, results and daily statistics
              </p>
            </div>
          </div>

          {/* Stats Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Pending Tests */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-blue-800 p-4 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-blue-50 rounded-lg text-blue-600">
                  <ClipboardList size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-800 bg-blue-50 px-2 py-1 rounded">Queued</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-[#061E8A] tracking-tighter">{stats.pending.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Pending Tests</p>
              </div>
            </div>

            {/* Urgent Tests */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-orange-700 p-4 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-red-50 rounded-lg text-red-500">
                  <Zap size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 bg-orange-50 px-2 py-1 rounded">Action Required</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-orange-700 tracking-tighter">{stats.urgent.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Urgent Tests</p>
              </div>
            </div>

            {/* In Progress */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-blue-400 p-4 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-blue-50 rounded-lg text-blue-400">
                  <RefreshCcw size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 bg-blue-50 px-2 py-1 rounded">Processing</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-gray-800 tracking-tighter">{stats.inProgress.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">In Progress</p>
              </div>
            </div>

            {/* Completed Today */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-indigo-400 p-4 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-indigo-50 rounded-lg text-indigo-500">
                  <CheckCircle2 size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500 bg-indigo-50 px-2 py-1 rounded">Efficiency 94%</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-[#061E8A] tracking-tighter">{stats.completed.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Completed Today</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Work Queue Table */}
            <div className="col-span-12 lg:col-span-9">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-white">
                  <h2 className="text-lg font-semibold text-[#061E8A] flex items-center">
                    <LayoutList size={20} className="mr-2" /> Today's Test Queue
                  </h2>
                  <button
                    onClick={() => navigate('/lab/tests')}
                    className="text-xs font-bold text-blue-500 hover:underline flex items-center"
                  >
                    View all orders <ChevronRight size={14} className="ml-1" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-[#061E8A] border-b border-gray-100 text-white">
                      <tr>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-white uppercase tracking-wider">Patient ID</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-white uppercase tracking-wider">Patient</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-white uppercase tracking-wider">Test</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-white uppercase tracking-wider">Doctor</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-white uppercase tracking-wider">Availability</th>
                        <th className="px-6 py-4 text-center text-[11px] font-black text-white uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {loading ? (
                        <tr><td colSpan="6" className="py-20 text-center text-gray-400 font-medium">Processing lab data...</td></tr>
                      ) : testData.length === 0 ? (
                        <tr><td colSpan="6" className="py-20 text-center text-gray-400 font-medium">No tests in queue.</td></tr>
                      ) : (
                        testData.slice(0, 10).map((test, idx) => (
                          <tr
                            key={`${test.itemId}-${idx}`}
                            className="hover:bg-blue-50/30 transition-colors cursor-pointer group"
                            onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm font-black text-[#061E8A]">{test.patientId || "P-N/A"}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-bold text-gray-900">{test.patientName || "-"}</div>
                              <div className="text-[11px] text-gray-500 mt-0.5">
                                {test.patientAge ? `${test.patientAge}/${test.patientGender ? test.patientGender.charAt(0).toUpperCase() : '-'}` : '-'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-bold text-gray-700 leading-tight">{test.testName}</span>
                                {test.priority === 'high' && (
                                  <span className="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1 w-fit mt-0.5">
                                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> Emergency
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-500">{test.doctorName}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {test.available ? (
                                <span className="text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded uppercase">Available</span>
                              ) : (
                                <span className="text-[10px] font-bold text-blue-400 italic">Locked by {test.assignedToName || "Tech"}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${getStatusStyle(test.status)}`}>
                                {test.status.replace(/_/g, " ")}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Sidebar: Daily Volume & Supply Alerts */}
            <div className="col-span-12 lg:col-span-3 flex flex-col gap-6">
              {/* Daily Volume Chart */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-black text-[#061E8A] uppercase tracking-wider">Daily Volume</h3>
                  <span className="text-[10px] font-black uppercase bg-gray-100 px-2 py-1 rounded text-gray-500">This Week</span>
                </div>

                {/* Dynamic Chart Area - Premium aesthetics with HSL styling & micro-animations */}
                <div className="flex items-end justify-between gap-2 px-1 mb-4 h-24">
                  {stats.dailyVolumes && stats.dailyVolumes.length > 0 ? (
                    stats.dailyVolumes.map((item, i) => {
                      const isToday = item.isToday || item.today;
                      return (
                        <div key={i} className="flex flex-col justify-end items-center gap-1 group w-full relative h-full">
                          {/* Hover Tooltip showing count */}
                          <div className="absolute bottom-full mb-1.5 bg-[#061E8A] text-white text-[9px] font-black py-1 px-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10 shadow-md">
                            {item.count} test{item.count !== 1 ? 's' : ''}
                          </div>
                          <div
                            className={`w-full rounded-t-sm transition-all duration-500 ${isToday
                              ? 'bg-[#061E8A] shadow-sm'
                              : 'bg-blue-100 group-hover:bg-blue-200'
                              }`}
                            style={{ height: `${item.percentage}%` }}
                          ></div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="w-full text-center py-8 text-gray-400 text-xs font-medium">No volume data</div>
                  )}
                </div>

                <div className="grid grid-cols-7 text-center text-[9px] font-black text-gray-300 uppercase tracking-widest mb-4">
                  {stats.dailyVolumes && stats.dailyVolumes.length > 0 ? (
                    stats.dailyVolumes.map((item, i) => {
                      const isToday = item.isToday || item.today;
                      return (
                        <span key={i} className={isToday ? 'text-[#061E8A] font-black' : ''}>
                          {item.dayLabel}
                        </span>
                      );
                    })
                  ) : (
                    <>
                      <span>M</span>
                      <span>T</span>
                      <span>W</span>
                      <span>T</span>
                      <span>F</span>
                      <span>S</span>
                      <span>S</span>
                    </>
                  )}
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xl font-black text-[#061E8A]">{stats.weeklyCompletedTests}</p>
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Total Tests</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-xs font-black flex items-center justify-end ${stats.weeklyChangePercentage > 0
                      ? 'text-green-500'
                      : stats.weeklyChangePercentage < 0
                        ? 'text-red-500'
                        : 'text-gray-400'
                      }`}>
                      <span className="mr-0.5">{stats.weeklyChangePercentage > 0 ? '↗' : stats.weeklyChangePercentage < 0 ? '↘' : '•'}</span>
                      {stats.weeklyChangePercentage > 0 ? '+' : ''}{stats.weeklyChangePercentage.toFixed(0)}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Supply Alerts Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col flex-1 border-l-4 border-l-orange-800">
                <div className="flex items-center gap-2 mb-6">
                  <div className="text-orange-800">
                    <Package size={18} />
                  </div>
                  <h3 className="text-sm font-black text-[#061E8A] uppercase tracking-wider">Supply Alerts</h3>
                </div>

                <div className="space-y-4 mb-6">
                  {alerts && alerts.length > 0 ? (
                    alerts.map((alert) => {
                      const isCritical = alert.alertType === 'CRITICAL' || (alert.alertMessage && alert.alertMessage.toUpperCase().includes('CRITICAL'));
                      return (
                        <div key={alert.id} className="flex items-start gap-3 group">
                          <div className={`w-1.5 h-10 rounded-full flex-shrink-0 mt-0.5 ${isCritical ? 'bg-red-500' : 'bg-orange-400'
                            }`}></div>
                          <div className="flex-1">
                            <p className="text-[12px] font-bold text-[#061E8A] leading-tight">{alert.itemName}</p>
                            <p className={`text-[10px] font-black uppercase tracking-wider mt-1 ${isCritical ? 'text-red-500' : 'text-orange-500'
                              }`}>
                              {alert.alertMessage}
                            </p>
                          </div>
                          <button
                            onClick={() => handleAcknowledge(alert.id)}
                            className="text-gray-400 hover:text-blue-600 transition-colors"
                            title="Acknowledge alert"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-gray-400 text-xs font-medium">
                      All supplies are fully stocked!
                    </div>
                  )}
                </div>

                <button
                  onClick={() => navigate('/lab/inventory')}
                  className="mt-auto w-full bg-[#F3F7FA] hover:bg-gray-100 text-[#061E8A] text-[10px] font-black uppercase tracking-widest py-3 rounded-xl transition-colors"
                >
                  Inventory Management
                </button>
              </div>
            </div>
          </div>

          {/* Calendar Widget - Moved to Bottom */}
          <div className="mt-8 grid grid-cols-12 gap-8">
            <div className="col-span-12 lg:col-span-4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-black text-[#061E8A] uppercase tracking-wider">
                    {calendarMonth.toLocaleString('default', { month: 'long' })} {calendarMonth.getFullYear()}
                  </h3>
                  <div className="flex gap-2">
                    <button onClick={() => changeMonth(-1)} className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-600 transition-colors">
                      <ChevronLeft size={16} />
                    </button>
                    <button onClick={() => changeMonth(1)} className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-600 transition-colors">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 text-center mb-2">
                  {"SMTWTFS".split("").map((d, i) => (
                    <div key={i} className="text-[10px] font-black text-gray-300">{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-8 w-8" />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
                    <div key={n} className="flex items-center justify-center">
                      <div
                        className={`h-8 w-8 flex items-center justify-center text-xs font-bold rounded-full transition-all
                          ${isCurrentMonth && n === today.getDate()
                            ? "bg-[#061E8A] text-white shadow-md"
                            : "text-gray-600 hover:bg-blue-50 hover:text-[#061E8A]"
                          }`}
                      >
                        {n}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional: Add another small card next to calendar for balance */}
            <div className="col-span-12 lg:col-span-8">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 h-full flex flex-col justify-center items-center text-center">
                <div className="p-4 bg-blue-50 rounded-full text-blue-600 mb-4">
                  <Zap size={24} />
                </div>
                <h4 className="text-lg font-black text-[#061E8A]">System Status: Operational</h4>
                <p className="text-sm text-gray-500 mt-2 max-w-md">All laboratory analyzers and reporting modules are currently online and functioning at optimal capacity.</p>
              </div>
            </div>
          </div>
        </main>
  );
}

export default LabDashboard
