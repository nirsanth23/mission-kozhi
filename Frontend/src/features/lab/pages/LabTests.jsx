import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Loader2, ArrowRight, Beaker, CheckCircle2, ClipboardList, AlertTriangle } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import Swal from 'sweetalert2';
import { getLabRequests, takeTest } from '../services/labService';

const LabTests = () => {
  const navigate = useNavigate();
  const [allTests, setAllTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [processingId, setProcessingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const PAGE_SIZE = 15;

  const fetchTests = async () => {
    if (isInitialLoad) setLoading(true);
    try {
      const apiStatus = statusFilter === 'ALL' ? null : statusFilter;
      const data = await getLabRequests(apiStatus);

      // Sort test requests by latest order time
      const sortedData = [...data].sort((a, b) =>
        new Date(b.orderedAt || 0) - new Date(a.orderedAt || 0)
      );

      setAllTests(sortedData);
      setLastUpdated(new Date().toLocaleTimeString());
      setIsInitialLoad(false);
    } catch (error) {
      console.error("Error fetching test orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
    const interval = setInterval(() => {
      fetchTests();
    }, 10000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  const handleTakeTest = async (itemId) => {
    setProcessingId(itemId);
    try {
      const result = await takeTest(itemId);

      Swal.fire({
        title: '',
        html: `
          <div class="flex flex-col items-center p-2">
            <div class="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#061E8A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            
            <h2 class="text-2xl font-black text-gray-800 mb-2">Test Assigned!</h2>
            <p class="text-sm text-gray-400 font-bold text-center px-4 mb-8">
              Test has been assigned to you. Please print and attach the barcode to the sample container.
            </p>

            <div class="w-full bg-gray-50/50 rounded-3xl p-6 border border-gray-100 shadow-inner relative overflow-hidden">
               <div class="flex justify-between items-start mb-6">
                  <div class="text-left">
                     <p class="text-[9px] font-black text-gray-300 uppercase tracking-widest">Patient: ${result.patientName}</p>
                  </div>
                  <div class="text-right">
                     <p class="text-[9px] font-black text-gray-300 uppercase tracking-widest text-right">ID: ${result.patientId}</p>
                  </div>
               </div>

               <div class="py-4 bg-white rounded-2xl border border-dashed border-gray-200 mb-4">
                  <p class="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 text-center">Unique Barcode ID</p>
                  <p class="text-2xl font-black text-[#061E8A] font-mono tracking-[0.2em] text-center">${result.barcode}</p>
               </div>

               <p class="text-[9px] font-black text-gray-400 italic text-center uppercase tracking-widest">Test: ${result.testName}</p>
               ${result.priority === 'high' ? `<div class="flex justify-center mt-2"><span class="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest inline-flex items-center gap-1">⚠️ Emergency</span></div>` : ''}
            </div>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Continue',
        cancelButtonText: 'Print Barcode',
        confirmButtonColor: '#061E8A',
        cancelButtonColor: '#111827',
        reverseButtons: true,
        customClass: {
          container: 'rounded-[3rem]',
          popup: 'rounded-[2.5rem] p-8',
          confirmButton: 'rounded-2xl px-12 py-4 font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100/50',
          cancelButton: 'rounded-2xl px-12 py-4 font-black text-xs uppercase tracking-widest'
        }
      }).then((swalResult) => {
        if (swalResult.dismiss === Swal.DismissReason.cancel) {
          handlePrintBarcode(result);
        }
      });
      fetchTests();
    } catch (error) {
      const msg = error.response?.data?.message || "Already taken by someone else.";
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: msg,
        confirmButtonColor: '#061E8A'
      });
      fetchTests();
    } finally {
      setProcessingId(null);
    }
  };

  const handlePrintBarcode = (data) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Print Barcode - ${data.barcode}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;700;900&display=swap');
            body { 
              margin: 0; 
              padding: 20px; 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              height: 100vh;
              font-family: 'Poppins', sans-serif;
            }
            .barcode-card {
              width: 500px;
              padding: 40px;
              border-radius: 40px;
              background: white;
              border: 1px solid #f3f4f6;
              box-shadow: 0 10px 30px rgba(0,0,0,0.05);
              text-align: center;
            }
            .header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
            }
            .label {
              font-size: 10px;
              font-weight: 900;
              color: #d1d5db;
              text-transform: uppercase;
              letter-spacing: 2px;
            }
            .barcode-box {
              padding: 30px;
              border: 2px dashed #e5e7eb;
              border-radius: 24px;
              margin-bottom: 20px;
            }
            .barcode-id {
              font-size: 28px;
              font-weight: 900;
              color: #061E8A;
              letter-spacing: 5px;
              margin: 10px 0;
              font-family: monospace;
            }
            .test-name {
              font-size: 10px;
              font-weight: 900;
              color: #9ca3af;
              text-transform: uppercase;
              letter-spacing: 2px;
              font-style: italic;
            }
          </style>
        </head>
        <body>
          <div class="barcode-card">
            <div class="header">
              <span class="label">Patient: ${data.patientName}</span>
              <span class="label">ID: ${data.patientId}</span>
            </div>
            <div class="barcode-box">
              <div class="label" style="color: #9ca3af;">Unique Barcode ID</div>
              <div class="barcode-id">${data.barcode}</div>
            </div>
            <div class="test-name">Test: ${data.testName}</div>
            ${data.priority === 'high' ? '<div style="margin-top: 15px; font-size: 14px; font-weight: 900; color: #dc2626; text-transform: uppercase; letter-spacing: 2px;">⚠️ EMERGENCY</div>' : ''}
          </div>
          <script>
            window.onload = function() {
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filteredTests = allTests.filter((test) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      (test.patientId && test.patientId.toLowerCase().includes(query)) ||
      (test.patientName && test.patientName.toLowerCase().includes(query)) ||
      (test.testName && test.testName.toLowerCase().includes(query)) ||
      (test.doctorName && test.doctorName.toLowerCase().includes(query)) ||
      (test.itemId && test.itemId.toString().toLowerCase().includes(query));

    let matchesDate = true;
    if (test.orderedAt) {
      const testDate = new Date(test.orderedAt);
      // Reset time to start of day for accurate comparison
      testDate.setHours(0, 0, 0, 0);

      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (testDate < start) matchesDate = false;
      }

      if (endDate) {
        const end = new Date(endDate);
        end.setHours(0, 0, 0, 0);
        if (testDate > end) matchesDate = false;
      }
    } else if (startDate || endDate) {
      // If there's a filter but the test has no date
      matchesDate = false;
    }

    return matchesSearch && matchesDate;
  });

  const handleExport = () => {
    const csvContent = [
      ['Order ID', 'Patient ID', 'Patient Name', 'Test Name', 'Doctor', 'Status', 'Date'],
      ...filteredTests.map(test => [
        test.itemId || '',
        test.patientId || '',
        test.patientName || '',
        test.testName || '',
        test.doctorName || '',
        test.status || '',
        test.orderedAt ? new Date(test.orderedAt).toLocaleDateString() : ''
      ])
    ].map(e => e.join(",")).join("\\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `test_orders_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getTestColor = (index) => {
    const colors = ['#1e3a8a', '#4c1d95', '#7e22ce', '#10b981', '#38bdf8', '#f59e0b', '#ef4444', '#8b5cf6'];
    return colors[index % colors.length];
  };

  const testDistributionData = useMemo(() => {
    const counts = {};
    const total = filteredTests.length;

    // Count occurrences of each specific test
    filteredTests.forEach(test => {
      const testName = test.testName || 'Unknown Test';
      counts[testName] = (counts[testName] || 0) + 1;
    });

    // Convert to array and sort by most requested
    let sortedData = Object.entries(counts)
      .map(([name, count]) => ({
        name,
        value: count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0
      }))
      .sort((a, b) => b.value - a.value);

    // If there are more than 5 distinct tests, group the rest into "Other" to keep chart clean
    if (sortedData.length > 5) {
      const top5 = sortedData.slice(0, 5);
      const others = sortedData.slice(5);

      const otherValue = others.reduce((sum, item) => sum + item.value, 0);
      const otherPercentage = total > 0 ? Math.round((otherValue / total) * 100) : 0;

      top5.push({
        name: 'Other Tests',
        value: otherValue,
        percentage: otherPercentage
      });

      sortedData = top5;
    }

    // Assign colors after sorting/grouping
    return sortedData.map((item, index) => ({
      ...item,
      color: item.name === 'Other Tests' ? '#94a3b8' : getTestColor(index)
    }));

  }, [filteredTests]);

  const totalPages = Math.ceil(filteredTests.length / PAGE_SIZE);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = filteredTests.slice(pageStart, pageStart + PAGE_SIZE);

  const getPaginationGroup = () => {
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + 4);
    if (end - start < 4) {
      start = Math.max(1, end - 4);
    }
    const pages = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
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

  return (
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
              <span>›</span>
              <span className="text-gray-600 font-semibold">Test Orders</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                  <ClipboardList className="text-[#061E8A]" size={26} />
                  Test Orders
                </h1>
                <p className="text-sm text-gray-400 font-medium mt-0.5">
                  View and manage all incoming lab test requests
                </p>
              </div>
            </div>

            {/* Main content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* Left Column: Filters + Test queue table */}
              <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-6 min-w-0">

                {/* Search and filter controls */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Search */}
                    <div>
                      <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-2">Search</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          placeholder="Search by Order ID, Patient or Test..."
                          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                          }}
                        />
                      </div>
                    </div>

                    {/* Status Filter */}
                    <div>
                      <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-2">Status</label>
                      <div className="relative">
                        <select
                          className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition cursor-pointer appearance-none"
                          value={statusFilter}
                          onChange={(e) => {
                            setStatusFilter(e.target.value);
                            setCurrentPage(1);
                          }}
                        >
                          <option value="ALL">All Statuses</option>
                          <option value="SENT_TO_LAB">Available (Pending)</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="SAMPLE_COLLECTED">Sample Collected</option>
                          <option value="PROCESSING">Processing</option>
                          <option value="COMPLETED">Completed</option>
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Date and Export */}
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <label className="block text-[11px] font-black text-gray-400 uppercase tracking-wider mb-2">Date Range</label>
                      <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl p-1 focus-within:ring-2 focus-within:ring-[#061E8A] focus-within:border-transparent transition">
                        <input
                          type="date"
                          className="pl-3 pr-2 py-1.5 bg-transparent text-sm font-medium text-gray-700 focus:outline-none w-32"
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            setCurrentPage(1);
                          }}
                        />
                        <span className="text-gray-400 font-bold text-sm">-</span>
                        <input
                          type="date"
                          className="pl-2 pr-3 py-1.5 bg-transparent text-sm font-medium text-gray-700 focus:outline-none w-32"
                          value={endDate}
                          onChange={(e) => {
                            setEndDate(e.target.value);
                            setCurrentPage(1);
                          }}
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleExport}
                      className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-[#061E8A] px-5 py-2.5 rounded-xl text-sm font-bold transition-colors h-11"
                    >
                      <svg className="w-4 h-4 text-[#061E8A]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                      Export
                    </button>
                  </div>
                </div>

                {/* Table Card */}
                <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] flex-1 overflow-hidden flex flex-col">

                  {/* Scrollable container for table */}
                  <div className="overflow-x-auto flex-1">
                    <div className="min-w-[800px]">

                      {/* Table column headers */}
                      <div className="bg-[#061E8A] px-6 py-4 rounded-t-xl">
                        <div className="grid grid-cols-[120px_1.5fr_1.2fr_140px_140px_140px] items-center text-sm font-semibold text-white text-center">
                          <div>Patient ID</div>
                          <div>Test Details</div>
                          <div>Requesting Doctor</div>
                          <div>Availability</div>
                          <div>Status</div>
                          <div>Action</div>
                        </div>
                      </div>

                      {/* Scrollable table rows */}
                      <div className="py-2 max-h-[600px] overflow-y-auto">
                        {loading ? (
                          <div className="py-20 text-center text-gray-500 flex flex-col items-center gap-2">
                            <Loader2 className="animate-spin text-[#061E8A]" />
                            <p className="font-bold text-gray-400 uppercase tracking-widest text-xs">Syncing with Lab...</p>
                          </div>
                        ) : visibleRows.length > 0 ? (
                          visibleRows.map((test) => (
                            <div
                              key={test.itemId}
                              className="grid grid-cols-[120px_1.5fr_1.2fr_140px_140px_140px] items-center px-6 py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                            >
                              <div className="font-bold text-gray-900">{test.patientId}</div>
                              <div className="px-4 flex flex-col items-center justify-center gap-0.5">
                                <p className="font-bold text-gray-800 leading-tight">{test.testName}</p>
                                <p className="text-[11px] text-gray-400 font-bold uppercase tracking-tighter">
                                  {test.testCode} | {test.sampleType || 'N/A'}
                                </p>
                                {test.priority === 'high' && (
                                  <span className="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1 mt-0.5">
                                    <AlertTriangle size={9} strokeWidth={3} /> Emergency
                                  </span>
                                )}
                              </div>
                              <div className="font-medium text-gray-600">Dr. {test.doctorName}</div>

                              <div>
                                {test.available ? (
                                  <span className="text-emerald-600 font-bold text-xs px-2 py-1 bg-emerald-50 rounded uppercase tracking-widest">Available</span>
                                ) : (
                                  <span className="text-blue-500 text-[11px] font-bold">
                                    Locked: {test.assignedToName?.split(' ')[0] || "Self"}
                                  </span>
                                )}
                              </div>

                              <div className="flex justify-center">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-tight ${getStatusStyle(test.status)}`}>
                                  {test.status.replace(/_/g, ' ')}
                                </span>
                              </div>

                              <div className="flex justify-center">
                                {test.available ? (
                                  <button
                                    onClick={() => handleTakeTest(test.itemId)}
                                    disabled={processingId === test.itemId}
                                    className="bg-[#061E8A] text-white px-5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-[#041357] transition shadow-lg shadow-blue-100/50 disabled:opacity-50"
                                  >
                                    {processingId === test.itemId ? <Loader2 size={14} className="animate-spin mx-auto" /> : "Take Test"}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                                    className="text-gray-400 text-[11px] font-bold border border-gray-100 px-4 py-2 rounded-xl hover:bg-gray-50 transition flex items-center gap-1.5"
                                  >
                                    Manage <ArrowRight size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-20 text-center text-gray-400">
                            <Beaker className="mx-auto mb-4 opacity-20" size={48} />
                            <p className="font-bold text-gray-300 uppercase tracking-widest text-xs">No tests found in your department's queue.</p>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>

                  {/* Pagination controls for test list */}
                  {totalPages > 1 && (
                    <div className="px-6 py-8 border-t border-gray-50 bg-white">
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-2 mb-4">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center gap-2 ${currentPage === 1
                              ? 'text-gray-300 cursor-not-allowed opacity-40'
                              : 'text-gray-600 hover:bg-gray-50 border border-gray-200'
                              }`}
                          >
                            ← Prev
                          </button>

                          <div className="flex items-center gap-2">
                            {getPaginationGroup()[0] > 1 && (
                              <>
                                <button
                                  onClick={() => setCurrentPage(1)}
                                  className="w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold border border-gray-200 text-gray-600 hover:bg-gray-50"
                                >
                                  1
                                </button>
                                {getPaginationGroup()[0] > 2 && <span className="text-gray-400">...</span>}
                              </>
                            )}

                            {getPaginationGroup().map(page => (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-all ${currentPage === page
                                  ? 'bg-[#061E8A] text-white shadow-lg shadow-blue-100/50'
                                  : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                                  }`}
                              >
                                {page}
                              </button>
                            ))}

                            {getPaginationGroup()[getPaginationGroup().length - 1] < totalPages && (
                              <>
                                {getPaginationGroup()[getPaginationGroup().length - 1] < totalPages - 1 && <span className="text-gray-400">...</span>}
                                <button
                                  onClick={() => setCurrentPage(totalPages)}
                                  className="w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold border border-gray-200 text-gray-600 hover:bg-gray-50"
                                >
                                  {totalPages}
                                </button>
                              </>
                            )}
                          </div>

                          <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className={`px-4 py-2 text-sm font-bold rounded-xl transition-all flex items-center gap-2 ${currentPage === totalPages
                              ? 'text-gray-300 cursor-not-allowed opacity-40'
                              : 'text-gray-600 hover:bg-gray-50 border border-gray-200'
                              }`}
                          >
                            Next →
                          </button>
                        </div>

                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                          Showing {pageStart + 1} – {Math.min(pageStart + PAGE_SIZE, filteredTests.length)} of {filteredTests.length} tests
                        </p>
                      </div>
                    </div>
                  )}

                </div>
              </div>

              {/* Right Column: Analytics & Distributions */}
              <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6 min-w-0">

                {/* Test Distribution by Service Card */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-[500px]">
                  <h3 className="text-[14px] font-black text-[#061E8A] mb-2">Test Distribution by Service</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase mb-4">Top requested tests in queue</p>

                  {testDistributionData.length > 0 ? (
                    <>
                      <div className="flex-1 min-h-[200px] w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                            <Pie
                              data={testDistributionData}
                              cx="50%"
                              cy="50%"
                              innerRadius="60%"
                              outerRadius="80%"
                              paddingAngle={5}
                              dataKey="value"
                              stroke="none"
                            >
                              {testDistributionData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value, name, props) => [`${value} orders (${props.payload.percentage}%)`, name]}
                              contentStyle={{
                                borderRadius: '8px',
                                border: '1px solid #e5e7eb',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                                fontSize: '11px',
                                padding: '6px 10px',
                                maxWidth: '180px',
                                whiteSpace: 'normal'
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        {/* Center text for Total Tests */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="text-3xl font-black text-gray-800">{filteredTests.length}</span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total</span>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-[auto_1fr_auto_auto] items-center gap-y-3 gap-x-2">
                        {testDistributionData.map((testItem, idx) => (
                          <div key={idx} className="contents">
                            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: testItem.color }} />
                            <span className="text-[13px] font-medium text-gray-600 truncate pl-1" title={testItem.name}>
                              {testItem.name}
                            </span>
                            <span className="text-[13px] font-black text-gray-800 text-right min-w-[20px]">
                              {testItem.value}
                            </span>
                            <span className="text-[11px] font-bold text-[#8ba3bb] w-10 text-right">
                              ({testItem.percentage}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                      <Beaker size={32} className="mb-2 opacity-20" />
                      <p className="text-xs font-bold uppercase tracking-widest">No tests available</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
  );
};

export default LabTests;