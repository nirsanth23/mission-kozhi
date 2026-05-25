import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  ClipboardList, 
  Zap, 
  RefreshCcw, 
  CheckCircle2,
  Package
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getLabRequests, getLabDashboardStats } from '../services/labService';

function LabDashboard() {
  const navigate = useNavigate();
  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [testData, setTestData] = useState([]);
  const [stats, setStats] = useState({
    pending: 0,
    urgent: 0,
    inProgress: 0,
    completed: 0
  });
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const fetchDashboard = async () => {
    if (isInitialLoad) setLoading(true);
    try {
      const [queue, backendStats] = await Promise.all([
        getLabRequests(),
        getLabDashboardStats()
      ]);

      const sortedQueue = [...queue].sort((a, b) =>
        new Date(b.orderedAt || 0) - new Date(a.orderedAt || 0)
      );

      setTestData(sortedQueue);
      setStats({
        pending: backendStats.pendingTests || 0,
        urgent: queue.filter(t => t.priority === 'high').length, // Derived from queue
        inProgress: backendStats.myInProgress || 0,
        completed: backendStats.myCompleted || 0
      });
      setIsInitialLoad(false);
    } catch (error) {
      console.error("Error fetching lab dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 30000);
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
    <div className="flex flex-col h-screen bg-[#F0F4FA] font-['Poppins',sans-serif]">
      <Navbar />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        <main className="flex-1 overflow-auto p-8">
          {/* Header Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-black text-[#0F2E6B] tracking-tight">Lab Operations</h1>
            <p className="text-gray-500 mt-1 font-medium">
              Current session: <span className="text-[#0F2E6B] font-bold">08:00 AM - 04:00 PM</span> • {formattedDate}
            </p>
          </div>

          {/* Stats Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Pending Tests */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-blue-800 p-6 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-blue-50 rounded-lg text-blue-600">
                  <ClipboardList size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-800 bg-blue-50 px-2 py-1 rounded">Queued</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-[#0F2E6B] tracking-tighter">{stats.pending.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Pending Tests</p>
              </div>
            </div>

            {/* Urgent Tests */}
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-orange-700 p-6 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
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
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-blue-400 p-6 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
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
            <div className="bg-white rounded-2xl shadow-sm border-b-4 border-indigo-400 p-6 flex flex-col relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="p-2.5 bg-indigo-50 rounded-lg text-indigo-500">
                  <CheckCircle2 size={20} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500 bg-indigo-50 px-2 py-1 rounded">Efficiency 94%</span>
              </div>
              <div className="mt-2">
                <span className="text-4xl font-black text-[#0F2E6B] tracking-tighter">{stats.completed.toString().padStart(2, '0')}</span>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Completed Today</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Work Queue Table */}
            <div className="col-span-12 lg:col-span-9">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-white">
                  <h2 className="text-lg font-black text-[#0F2E6B]">Work Queue Summary</h2>
                  <button 
                    onClick={() => navigate('/lab/tests')}
                    className="text-xs font-bold text-blue-500 hover:underline"
                  >
                    View All Requests
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-[#F8F9FB] border-b border-gray-100">
                      <tr>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-wider">Patient ID</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-wider">Test</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-wider">Doctor</th>
                        <th className="px-6 py-4 text-left text-[11px] font-black text-gray-400 uppercase tracking-wider">Availability</th>
                        <th className="px-6 py-4 text-center text-[11px] font-black text-gray-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-wider">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {loading ? (
                        <tr><td colSpan="6" className="py-20 text-center text-gray-400 font-medium">Processing lab data...</td></tr>
                      ) : testData.length === 0 ? (
                        <tr><td colSpan="6" className="py-20 text-center text-gray-400 font-medium">No tests in queue.</td></tr>
                      ) : (
                        testData.slice(0, 10).map((test, idx) => (
                          <tr key={`${test.itemId}-${idx}`} className="hover:bg-blue-50/30 transition-colors group">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm font-black text-[#0F2E6B]">{test.patientId || "P-N/A"}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700">{test.testName}</td>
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
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <button 
                                onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                                className="text-[#0F2E6B] text-xs font-black hover:text-blue-700 group-hover:translate-x-1 transition-transform inline-flex items-center"
                              >
                                MANAGE ORDER <ChevronRight size={14} className="ml-1" />
                              </button>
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
                  <h3 className="text-sm font-black text-[#0F2E6B] uppercase tracking-wider">Daily Volume</h3>
                  <span className="text-[10px] font-black uppercase bg-gray-100 px-2 py-1 rounded text-gray-500">This Week</span>
                </div>
                
                {/* Mock Chart Area - Shorter height */}
                <div className="flex items-end justify-between gap-2 px-1 mb-4 h-24">
                  {[40, 70, 45, 90, 65, 30].map((h, i) => (
                    <div key={i} className="flex flex-col items-center gap-1 group w-full">
                      <div 
                        className={`w-full rounded-t-sm transition-all duration-500 ${i === 3 ? 'bg-[#0F2E6B]' : 'bg-blue-100 group-hover:bg-blue-200'}`}
                        style={{ height: `${h}%` }}
                      ></div>
                    </div>
                  ))}
                </div>
                
                <div className="grid grid-cols-6 text-center text-[9px] font-black text-gray-300 uppercase tracking-widest mb-4">
                  <span>M</span>
                  <span className="text-[#0F2E6B]">T</span>
                  <span>W</span>
                  <span>T</span>
                  <span>F</span>
                  <span>S</span>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xl font-black text-[#0F2E6B]">312</p>
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Total Tests</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-green-500 flex items-center justify-end">
                      <span className="mr-0.5">↗</span> +12%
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
                  <h3 className="text-sm font-black text-[#0F2E6B] uppercase tracking-wider">Supply Alerts</h3>
                </div>

                <div className="space-y-4 mb-6">
                  {/* Item 1 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-10 bg-orange-800 rounded-full flex-shrink-0 mt-0.5"></div>
                    <div className="flex-1">
                      <p className="text-[12px] font-bold text-[#0F2E6B] leading-tight">EDTA Lavender Tubes</p>
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-wider mt-1">CRITICAL: 14 UNITS LEFT</p>
                    </div>
                    <button className="text-gray-400 hover:text-blue-600">
                      <RefreshCcw size={14} />
                    </button>
                  </div>

                  {/* Item 2 */}
                  <div className="flex items-start gap-3">
                    <div className="w-1.5 h-10 bg-orange-300 rounded-full flex-shrink-0 mt-0.5"></div>
                    <div className="flex-1">
                      <p className="text-[12px] font-bold text-[#0F2E6B] leading-tight">Glucose Reagent Kit</p>
                      <p className="text-[10px] font-black text-orange-500 uppercase tracking-wider mt-1">LOW STOCK: 2 DAYS LEFT</p>
                    </div>
                    <button className="text-gray-400 hover:text-blue-600">
                      <RefreshCcw size={14} />
                    </button>
                  </div>
                </div>

                <button 
                  onClick={() => navigate('/lab/inventory')}
                  className="mt-auto w-full bg-[#F3F7FA] hover:bg-gray-100 text-[#0F2E6B] text-[10px] font-black uppercase tracking-widest py-3 rounded-xl transition-colors"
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
                  <h3 className="text-sm font-black text-[#0F2E6B] uppercase tracking-wider">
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
                            ? "bg-[#0F2E6B] text-white shadow-md"
                            : "text-gray-600 hover:bg-blue-50 hover:text-[#0F2E6B]"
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
                <h4 className="text-lg font-black text-[#0F2E6B]">System Status: Operational</h4>
                <p className="text-sm text-gray-500 mt-2 max-w-md">All laboratory analyzers and reporting modules are currently online and functioning at optimal capacity.</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default LabDashboard