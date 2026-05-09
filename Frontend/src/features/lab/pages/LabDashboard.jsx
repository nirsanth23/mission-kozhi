import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getLabRequests, getLabDashboardStats } from '../services/labService';

function LabDashboard() {
  const navigate = useNavigate();
  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(new Date()); 
  const [testData, setTestData] = useState([]);
  const [stats, setStats] = useState([
    { label: 'Pending Tests', value: '0' },
    { label: 'My In Progress', value: '0' },
    { label: 'My Samples', value: '0' },
    { label: 'My Completed', value: '0' },
  ]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const fetchDashboard = async () => {
    if (isInitialLoad) setLoading(true);
    try {
      const [queue, backendStats] = await Promise.all([
        getLabRequests(),
        getLabDashboardStats()
      ]);

      // Sort by latest first (orderedAt)
      const sortedQueue = [...queue].sort((a, b) => 
        new Date(b.orderedAt || 0) - new Date(a.orderedAt || 0)
      );

      setTestData(sortedQueue);
      setStats([
        { label: 'Pending Tests', value: backendStats.pendingTests || '0' },
        { label: 'My In Progress', value: backendStats.myInProgress || '0' },
        { label: 'My Samples', value: backendStats.mySampleCollected || '0' },
        { label: 'My Completed', value: backendStats.myCompleted || '0' },
      ]);
      setIsInitialLoad(false);
    } catch (error) {
      console.error("Error fetching lab dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(() => {
      fetchDashboard();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const getPriorityColor = (priority) => {
    return priority === 'high' ? 'bg-red-500' : 'bg-[#2aa7ff]';
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'SENT_TO_LAB':
      case 'PENDING':
        return 'bg-blue-100 text-blue-700';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-700';
      case 'SAMPLE_COLLECTED':
        return 'bg-purple-100 text-purple-700';
      case 'PROCESSING':
        return 'bg-orange-100 text-orange-700';
      case 'COMPLETED':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const changeMonth = (direction) => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + direction, 1));
  };

  // Calculate calendar view details
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const firstDayOfWeek = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay();
  const isCurrentMonth = today.getMonth() === calendarMonth.getMonth() && 
                         today.getFullYear() === calendarMonth.getFullYear();

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      {/* Top navigation bar */}
      <Navbar />

      {/* Main wrapper for dashboard layout */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        {/* Main dashboard content area */}
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black">Dashboard</h1>

            <div className="mt-6 grid grid-cols-12 gap-7">
              {/* Top level statistical summary cards */}
              <div className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-7">
                {stats.map((s) => (
                  <div
                    key={s.label}
                    className="rounded-3xl bg-white border border-gray-100 px-8 py-7 text-center shadow-sm"
                  >
                    <p className="text-[14px] font-semibold text-gray-800">{s.label}</p>
                    <p className="mt-3 text-[56px] leading-none font-extrabold text-black">
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Calendar widget for scheduling */}
              <div className="col-span-12 lg:col-span-4">
                <div className="rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <p className="text-[13px] font-semibold text-gray-800">
                        {calendarMonth.toLocaleString('default', { month: 'long' })} {calendarMonth.getFullYear()}
                      </p>
                      <span className="text-gray-400">{">"}</span>
                    </div>

                    <div className="flex items-center gap-3 text-[#2aa7ff]">
                      <button
                        onClick={() => changeMonth(-1)}
                        className="hover:text-[#1a97ef] transition"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        onClick={() => changeMonth(1)}
                        className="hover:text-[#1a97ef] transition"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-7 text-center text-xs font-semibold text-gray-400">
                    {"SUN MON TUE WED THU FRI SAT".split(" ").map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 grid grid-cols-7 gap-y-2 text-center text-[13px] text-gray-700">
                    {/* Empty cells for month offset */}
                    {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-8 w-8" />
                    ))}
                    
                    {/* Display the numeric days of the month */}
                    {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
                      <div key={n} className="flex items-center justify-center">
                        <div
                          className={[
                            "flex h-8 w-8 items-center justify-center rounded-full transition cursor-default",
                            isCurrentMonth && n === today.getDate()
                              ? "bg-[#2aa7ff]/10 text-[#2aa7ff] font-semibold"
                              : "hover:bg-gray-100",
                          ].join(" ")}
                        >
                          {n}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Table showing current work queue */}
              <div className="col-span-12 mt-1">
                <h2 className="mb-3 text-base font-bold text-gray-800">
                  Work Queue Summary
                </h2>
                <div className="px-4 py-3 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
                  {/* Table headers */}
                  <div className="bg-gray-100 px-6 py-4 rounded-2xl">
                    <div className="grid grid-cols-[140px_1fr_1.2fr_100px_140px_140px] items-center text-sm font-semibold text-gray-700 text-center">
                      <div>Patient ID</div>
                      <div>Test</div>
                      <div>Doctor</div>
                      <div>Availability</div>
                      <div>Status</div>
                      <div>Action</div>
                    </div>
                  </div>

                  {/* Scrollable table rows */}
                  <div className="px-6 py-2 max-h-[260px] overflow-y-auto">
                    {loading ? (
                      <div className="py-10 text-center text-gray-500">Loading data...</div>
                    ) : testData.length === 0 ? (
                      <div className="py-10 text-center text-gray-500">No tests in your lab queue.</div>
                    ) : (
                      testData.map((test, idx) => (
                        <div
                          key={`${test.itemId}-${idx}`}
                          className="grid grid-cols-[140px_1fr_1.2fr_100px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                        >
                          <div className="font-medium text-gray-900">{test.patientId || "P-N/A"}</div>
                          <div>{test.testName}</div>
                          <div>{test.doctorName}</div>
                          <div className="flex items-center justify-center">
                            {test.available ? (
                              <span className="text-green-500 font-bold text-xs uppercase">Available</span>
                            ) : (
                              <span className="text-[#2aa7ff] text-xs italic">
                                Locked by: {test.assignedToName || "Technician"}
                              </span>
                            )}
                          </div>
                          <div className="flex justify-center">
                            <span
                              className={`inline-flex items-center justify-center min-w-[130px] h-8 rounded-full text-xs font-bold uppercase ${getStatusStyle(
                                test.status
                              )}`}
                            >
                              {test.status.replace(/_/g, " ")}
                            </span>
                          </div>
                          <div className="flex justify-center">
                            <button
                              onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                              className="text-[#2aa7ff] text-sm hover:underline inline-flex items-center justify-center font-bold"
                            >
                              Manage Order »
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LabDashboard;