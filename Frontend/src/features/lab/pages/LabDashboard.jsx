import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getLabRequests, getLabDashboardStats } from '../services/labService';

function LabDashboard() {
  const navigate = useNavigate();
  const [calendarMonth, setCalendarMonth] = useState(new Date(2025, 3, 1)); // April 2025
  const [testData, setTestData] = useState([]);
  const [stats, setStats] = useState([
    { label: 'Pending Tests', value: '0' },
    { label: 'My In Progress', value: '0' },
    { label: 'My Samples', value: '0' },
    { label: 'My Completed', value: '0' },
  ]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const queue = await getLabRequests();
        setTestData(queue);

        const backendStats = await getLabDashboardStats();
        setStats([
          { label: 'Pending Tests', value: backendStats.pendingTests || '0' },
          { label: 'My In Progress', value: backendStats.myInProgress || '0' },
          { label: 'My Samples', value: backendStats.mySampleCollected || '0' },
          { label: 'My Completed', value: backendStats.myCompleted || '0' },
        ]);
      } catch (error) {
        console.error("Error fetching lab dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getPriorityColor = (priority) => {
    return priority === 'high' ? 'bg-red-500' : 'bg-blue-500';
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'bg-orange-500 text-white';
      case 'COMPLETED':
        return 'bg-green-500 text-white';
      case 'SENT_TO_LAB':
        return 'bg-gray-300 text-gray-700';
      case 'SAMPLE_COLLECTED':
        return 'bg-blue-600 text-white';
      default:
        return 'bg-gray-200 text-gray-700';
    }
  };

  const changeMonth = (direction) => {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + direction, 1));
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Layout: Sidebar + Content */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black">Dashboard</h1>

          <div className="mt-6 grid grid-cols-12 gap-7">
            {/* LEFT: Stats */}
            <div className="col-span-12 lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-7">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-3xl bg-[#F2F2F7] px-8 py-7 text-center shadow-sm"
                >
                  <p className="text-[14px] font-semibold text-gray-800">{s.label}</p>
                  <p className="mt-3 text-[56px] leading-none font-extrabold text-black">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* RIGHT: Calendar */}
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
                      className="hover:text-[#0a84ff] transition"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button 
                      onClick={() => changeMonth(1)}
                      className="hover:text-[#0a84ff] transition"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold text-gray-400">
                  {"SUN MON TUE WED THU FRI SAT".split(" ").map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="mt-2 grid grid-cols-7 gap-y-2 text-center text-[13px] text-gray-700">
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                    <div key={n} className="flex items-center justify-center">
                      <div
                        className={[
                          "flex h-8 w-8 items-center justify-center rounded-full transition",
                          n === 20
                            ? "bg-[#cfeeff] text-[#2aa7ff] font-semibold"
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

            {/* Test Queue Table */}
            <div className="col-span-12 mt-1">
              <h2 className="mb-3 text-base font-bold text-gray-800">
                Work Queue Summary
              </h2>
              <div className="px-4 py-3 rounded-xl bg-white shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
                {/* Header */}
                <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                  <div className="grid grid-cols-[140px_1fr_1.2fr_100px_140px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                    <div>Patient ID</div>
                    <div>Test</div>
                    <div>Doctor</div>
                    <div>Availability</div>
                    <div>Status</div>
                    <div>Action</div>
                  </div>
                </div>

                {/* Rows (scroll) */}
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
                            <span className="text-blue-500 text-xs italic">
                              Locked by: {test.assignedToName || "Technician"}
                            </span>
                          )}
                        </div>
                        <div className="flex justify-center">
                          <span
                            className={`inline-flex items-center justify-center min-w-[120px] h-8 rounded-full text-xs font-medium ${getStatusStyle(
                              test.status
                            )}`}
                          >
                            {test.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="flex justify-center">
                          <button 
                            onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                            className="text-[#2aa7ff] text-sm hover:underline inline-flex items-center justify-center"
                          >
                          <button className="text-[#2aa7ff] text-sm hover:underline inline-flex items-center justify-center">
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