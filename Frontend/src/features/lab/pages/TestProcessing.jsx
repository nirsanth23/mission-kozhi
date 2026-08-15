import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, PlayCircle, MonitorStop, RefreshCcw, Cpu, FileText } from 'lucide-react';
import Swal from 'sweetalert2';
import { getLabRequests, sendToMachine } from '../services/labService';

function TestProcessing() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTests, setActiveTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 15;

  const fetchData = async () => {
    setLoading(true);
    try {
      const [collected, processing] = await Promise.all([
        getLabRequests('SAMPLE_COLLECTED'),
        getLabRequests('PROCESSING')
      ]);
      setActiveTests([...collected, ...processing]);
    } catch (error) {
      console.error("Error fetching processing tests:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSendToMachine = async (itemId) => {
    setProcessingId(itemId);
    try {
      await sendToMachine(itemId);
      Swal.fire({
        icon: 'success',
        title: 'Success',
        text: 'Sample sent to laboratory machine successfully!',
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
      });
      fetchData();
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Error: ' + (error.response?.data?.message || "Unknown error"),
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTests = activeTests.filter(test => {
    const matchesSearch = searchQuery === '' ||
      test.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.barcodeNumber?.includes(searchQuery);
    return matchesSearch;
  }).sort((a, b) => {
    // 1. Put tests awaiting machine (status !== 'PROCESSING') first
    const aSent = a.status === 'PROCESSING';
    const bSent = b.status === 'PROCESSING';
    if (!aSent && bSent) return -1;
    if (aSent && !bSent) return 1;

    // 2. Secondary sort: newer tests first (by itemId descending)
    return b.itemId - a.itemId;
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

  return (
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
              <span>›</span>
              <span className="text-gray-600 font-semibold">Test Processing</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                  <Cpu className="text-[#061E8A]" size={26} />
                  Test Processing
                </h1>
                <p className="text-sm text-gray-400 font-medium mt-0.5">
                  Manage samples sent to laboratory machines for analysis
                </p>
              </div>
            </div>

            {/* Search and filter bar for processing tests */}
            <div className="flex flex-nowrap items-center gap-3 mb-6 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm overflow-x-auto whitespace-nowrap scrollbar-hide">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Search by Barcode or Patient Name..."
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A] transition"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <button
                onClick={fetchData}
                className="bg-gray-100 text-gray-600 px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-200 transition flex items-center gap-2 active:scale-95"
              >
                <RefreshCcw size={16} /> Refresh
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden flex flex-col">
              <div className="overflow-x-auto flex-1">
                <div className="min-w-[800px]">
                  <div className="bg-[#061E8A] px-6 py-4 rounded-t-xl">
                    <div className="grid grid-cols-[160px_1.4fr_1fr_130px_160px] items-center text-sm font-semibold text-white text-center">
                      <div>Barcode Number</div>
                      <div>Test / Category</div>
                      <div>Patient Name</div>
                      <div>Status</div>
                      <div>Machine Action</div>
                    </div>
                  </div>

                  <div className="py-2 max-h-[500px] overflow-y-auto">
                    {loading ? (
                      <div className="py-20 text-center text-gray-500">Communicating with Analyzers...</div>
                    ) : visibleRows.length > 0 ? (
                      visibleRows.map((test) => (
                        <div
                          key={test.itemId}
                          className="grid grid-cols-[160px_1.4fr_1fr_130px_160px] items-center px-6 py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                        >
                        <div className="font-mono bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs font-bold border border-yellow-200">
                          {test.barcodeNumber}
                        </div>
                        <div className="text-center px-4">
                          <Link to={`/lab/requests/${test.itemId}`} className="hover:text-[#061E8A] transition">
                            <div className="flex flex-col items-center justify-center gap-0.5">
                              <span className="font-bold text-gray-800">{test.testName}</span>
                              {test.priority === 'high' && (
                                <span className="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1 w-fit mt-0.5">
                                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> Emergency
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-center gap-1.5 mt-1">
                              <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full uppercase tracking-wide">
                                {test.testName?.toLowerCase().includes('cbc') || test.testName?.toLowerCase().includes('blood count') ? 'HEMATOLOGY' :
                                 test.testName?.toLowerCase().includes('urine') ? 'URINALYSIS' :
                                 test.testName?.toLowerCase().includes('culture') ? 'MICROBIOLOGY' :
                                 test.testName?.toLowerCase().includes('glucose') || test.testName?.toLowerCase().includes('lipid') ? 'BIOCHEMISTRY' :
                                 'LABORATORY'}
                              </span>
                              <span className="text-[10px] text-gray-400">#{test.itemId}</span>
                            </div>
                          </Link>
                        </div>
                        <div>{test.patientName}</div>

                        <div className="flex justify-center">
                          {test.status === 'PROCESSING' ? (
                            test.resultStatus === 'DRAFT' ? (
                              <span className="flex items-center gap-1 text-teal-700 font-bold text-xs bg-teal-100 px-2 py-0.5 rounded-full uppercase">
                                <FileText size={12} /> Draft Saved
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-orange-700 font-bold text-xs bg-orange-100 px-2 py-0.5 rounded-full uppercase">
                                <MonitorStop size={12} /> Processing
                              </span>
                            )
                          ) : (
                            <span className="text-purple-700 font-bold text-xs bg-purple-100 px-2 py-0.5 rounded-full uppercase">Awaiting Machine</span>
                          )}
                        </div>

                        <div className="flex justify-center">
                          {test.status !== 'PROCESSING' ? (
                            <button
                              onClick={() => handleSendToMachine(test.itemId)}
                              disabled={processingId === test.itemId}
                              className="bg-[#061E8A] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold hover:bg-[#041357] transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              {processingId === test.itemId ? <Loader2 size={13} className="animate-spin" /> : <><PlayCircle size={13} /> Send to Machine</>}
                            </button>
                          ) : test.resultStatus === 'PENDING_VALIDATION' ? (
                            <span className="text-amber-700 font-bold text-[11px] bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg inline-flex items-center justify-center whitespace-nowrap uppercase tracking-wider">
                              Validation
                            </span>
                          ) : (
                            <Link
                              to={`/lab/upload/${test.itemId}`}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center whitespace-nowrap ${
                                test.resultStatus === 'DRAFT'
                                  ? 'text-teal-600 border border-teal-500 hover:bg-teal-50'
                                  : 'text-[#061E8A] border border-[#061E8A] hover:bg-blue-50'
                              }`}
                            >
                              {test.resultStatus === 'DRAFT' ? 'Continue Draft' : 'Enter Results'}
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center text-gray-400">
                      No collected samples are ready for processing.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Controls for page navigation */}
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
                                ? 'bg-[#061E8A] text-white shadow-lg shadow-blue-100'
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

                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center mt-2">
                        Showing {pageStart + 1} – {Math.min(pageStart + PAGE_SIZE, filteredTests.length)} of {filteredTests.length} tests
                      </p>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>
  );
}

export default TestProcessing;