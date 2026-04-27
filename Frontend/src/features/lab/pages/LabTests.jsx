import React, { useState, useEffect } from 'react';
import { Search, Filter, Loader2, ArrowRight, Beaker, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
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
  const PAGE_SIZE = 15;

  const fetchTests = async () => {
    if (isInitialLoad) setLoading(true);
    try {
      const apiStatus = statusFilter === 'ALL' ? null : statusFilter;
      const data = await getLabRequests(apiStatus);

      // Sort by latest first (orderedAt)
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
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2aa7ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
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
                  <p class="text-2xl font-black text-[#2aa7ff] font-mono tracking-[0.2em] text-center">${result.barcode}</p>
               </div>

               <p class="text-[9px] font-black text-gray-400 italic text-center uppercase tracking-widest">Test: ${result.testName}</p>
            </div>
          </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Continue',
        cancelButtonText: 'Print Barcode',
        confirmButtonColor: '#2aa7ff',
        cancelButtonColor: '#111827',
        reverseButtons: true,
        customClass: {
          container: 'rounded-[3rem]',
          popup: 'rounded-[2.5rem] p-8',
          confirmButton: 'rounded-2xl px-12 py-4 font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-100',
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
        confirmButtonColor: '#2aa7ff'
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
              color: #2aa7ff;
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
      (test.doctorName && test.doctorName.toLowerCase().includes(query));
    return matchesSearch;
  });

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
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <div className="flex items-center gap-4 mb-6">
              <h1 className="text-[22px] font-bold text-black text-center">Laboratory Work Queue</h1>
              {lastUpdated && (
                <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest mt-1">
                  Last updated: {lastUpdated}
                </span>
              )}
            </div>

            {/* Filters Section */}
            <div className="bg-white rounded-2xl shadow-[0_8px_25px_rgba(0,0,0,0.05)] p-6 mb-8 border border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Department Status</label>
                  <div className="flex items-center gap-3">
                    <Filter className="text-gray-400" size={18} />
                    <select
                      className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#2aa7ff] cursor-pointer"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="ALL">All Requests</option>
                      <option value="SENT_TO_LAB">Available (Pending)</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="SAMPLE_COLLECTED">Sample Collected</option>
                      <option value="PROCESSING">Processing</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Search Registry</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by ID, Patient name or Test..."
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-[#2aa7ff] text-sm transition-all"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                    />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  </div>
                </div>
              </div>
            </div>

            {/* Table Section */}
            <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
              <div className="px-4 py-3">
                {/* Header */}
                <div className="bg-gray-100 px-6 py-4 rounded-2xl">
                  <div className="grid grid-cols-[120px_1.5fr_1.2fr_140px_140px_140px] items-center text-sm font-semibold text-gray-700 text-center">
                    <div>Patient ID</div>
                    <div>Test Details</div>
                    <div>Requesting Doctor</div>
                    <div>Availability</div>
                    <div>Status</div>
                    <div>Action</div>
                  </div>
                </div>

                {/* Rows */}
                <div className="px-6 py-2 max-h-[600px] overflow-y-auto">
                  {loading ? (
                    <div className="py-20 text-center text-gray-500 flex flex-col items-center gap-2">
                      <Loader2 className="animate-spin text-[#2aa7ff]" />
                      <p className="font-bold text-gray-400 uppercase tracking-widest text-xs">Syncing with Lab...</p>
                    </div>
                  ) : visibleRows.length > 0 ? (
                    visibleRows.map((test) => (
                      <div
                        key={test.itemId}
                        className="grid grid-cols-[120px_1.5fr_1.2fr_140px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                      >
                        <div className="font-bold text-gray-900">{test.patientId}</div>
                        <div className="px-4">
                          <p className="font-bold text-gray-800">{test.testName}</p>
                          <p className="text-xs text-gray-400 font-bold uppercase tracking-tighter">
                            {test.testCode} | {test.sampleType || 'N/A'}
                          </p>
                        </div>
                        <div className="font-medium text-gray-600">Dr. {test.doctorName}</div>

                        <div>
                          {test.available ? (
                            <span className="text-emerald-600 font-black text-xs px-2 py-1 bg-emerald-50 rounded uppercase italic tracking-widest">AVAILABLE</span>
                          ) : (
                            <span className="text-blue-500 text-[11px] font-bold">
                              Locked: {test.assignedToName?.split(' ')[0] || "Self"}
                            </span>
                          )}
                        </div>

                        <div className="flex justify-center">
                          <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-tight ${getStatusStyle(test.status)}`}>
                            {test.status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="flex justify-center">
                          {test.available ? (
                            <button
                              onClick={() => handleTakeTest(test.itemId)}
                              disabled={processingId === test.itemId}
                              className="bg-[#2aa7ff] text-white px-5 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest hover:bg-blue-600 transition shadow-lg shadow-blue-100 disabled:opacity-50"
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

                {/* Pagination Controls */}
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
                                  ? 'bg-[#2aa7ff] text-white shadow-lg shadow-blue-100'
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabTests;