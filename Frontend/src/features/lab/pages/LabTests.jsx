import React, { useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import '../styles/LabPrint.css';
import { getLabRequests, takeTest, getLabProfile } from '../services/labService';

function LabTests() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [allTests, setAllTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  
  // Barcode Modal State
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [activeBarcode, setActiveBarcode] = useState('');
  const [activeTestInfo, setActiveTestInfo] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const apiStatus = statusFilter === 'All' ? null : statusFilter;
      const [testsData, profileData] = await Promise.all([
        getLabRequests(apiStatus),
        getLabProfile()
      ]);
      setAllTests(testsData);
      setMyProfile(profileData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleTakeTest = async (itemId) => {
    setProcessingId(itemId);
    try {
      const result = await takeTest(itemId);
      
      // Setup and show the barcode modal
      setActiveBarcode(result.barcode);
      setActiveTestInfo({
        patientName: result.patientName,
        testName: result.testName,
        patientId: result.patientId
      });
      setShowBarcodeModal(true);
      
      fetchData(); // Refresh list
    } catch (error) {
      const msg = error.response?.data?.message || "Already taken by someone else.";
      alert("Error: " + msg);
      fetchData();
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTests = allTests.filter(test => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = query === '' || 
      (test.patientId && test.patientId.toLowerCase().includes(query)) ||
      (test.patientName && test.patientName.toLowerCase().includes(query)) ||
      (test.testName && test.testName.toLowerCase().includes(query)) ||
      (test.doctorName && test.doctorName.toLowerCase().includes(query));
    return matchesSearch;
  });

  const getStatusStyle = (status) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'bg-orange-500 text-white';
      case 'COMPLETED':
        return 'bg-green-500 text-white';
      case 'SENT_TO_LAB':
        return 'bg-blue-100 text-blue-700';
      case 'SAMPLE_COLLECTED':
        return 'bg-blue-600 text-white';
      case 'PROCESSING':
        return 'bg-purple-500 text-white';
      default:
        return 'bg-gray-200 text-gray-700';
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black mb-6">Laboratory Work Queue</h1>

            {/* Filters Section */}
            <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.05)] p-6 mb-8 border border-gray-100">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Filter by Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2aa7ff] bg-[#f8f9fa] text-sm font-medium outline-none transition"
                  >
                    <option value="All">All Requests</option>
                    <option value="SENT_TO_LAB">Available (Pending)</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="SAMPLE_COLLECTED">Sample Collected</option>
                    <option value="PROCESSING">Analyzing (Machine)</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Search Patient or Test</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by ID, name or test..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full px-4 py-2.5 pr-10 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#2aa7ff] bg-[#f8f9fa] text-sm outline-none transition"
                    />
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  </div>
                </div>
              </div>
            </div>

            {/* Data Table */}
            <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100 overflow-hidden">
              <div className="bg-gray-50/50 px-8 py-4 border-b border-gray-100">
                <div className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center text-[11px] font-black text-gray-400 uppercase tracking-wider text-center">
                  <div>Patient ID</div>
                  <div>Test Details</div>
                  <div>Requesting Doctor</div>
                  <div>Availability</div>
                  <div>Status</div>
                  <div>Action</div>
                </div>
              </div>

              <div className="divide-y divide-gray-50 min-h-[400px]">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <Loader2 className="animate-spin text-[#2aa7ff]" size={32} />
                    <p className="text-sm font-medium text-gray-400 italic">Syncing with Laboratory Information System...</p>
                  </div>
                ) : filteredTests.length > 0 ? (
                  filteredTests.map((test) => (
                    <div
                      key={test.itemId}
                      className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center px-8 py-5 text-sm transition hover:bg-gray-50/30 group text-center"
                    >
                      <div className="font-bold text-gray-900 tabular-nums">{test.patientId}</div>
                      
                      <div className="px-4">
                        <p className="font-bold text-gray-900 group-hover:text-[#2aa7ff] transition">{test.testName}</p>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter mt-0.5">{test.testCode} • {test.sampleType}</p>
                      </div>

                      <div className="font-semibold text-gray-600">Dr. {test.doctorName}</div>

                      <div className="text-[11px]">
                        {test.available ? (
                          <span className="text-emerald-600 font-black px-2 py-0.5 bg-emerald-50 rounded italic text-[10px]">AVAILABLE</span>
                        ) : (
                          <span className="text-[#2aa7ff] font-bold">
                            Locked by {test.assignedToName?.split(' ')[0] || "Self"}
                          </span>
                        )}
                      </div>

                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-[100px] h-6 rounded-full text-[9px] font-black uppercase tracking-tight ${getStatusStyle(
                            test.status
                          )}`}
                        >
                          {test.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      <div className="flex justify-center">
                        {test.available ? (
                          <button
                            onClick={() => handleTakeTest(test.itemId)}
                            disabled={processingId === test.itemId}
                            className="bg-[#2aa7ff] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-600 transition flex items-center gap-2 shadow-lg shadow-blue-100 disabled:opacity-50"
                          >
                            {processingId === test.itemId ? <Loader2 size={12} className="animate-spin" /> : "Take Test"}
                          </button>
                        ) : test.assignedToName === myProfile?.name ? (
                          <button
                            onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                            className="text-[#2aa7ff] text-xs font-black border-2 border-blue-50 px-4 py-1.5 rounded-xl hover:bg-blue-50 hover:border-blue-100 transition"
                          >
                            View Details
                          </button>
                        ) : (
                          <button className="text-gray-300 text-xs font-bold border border-gray-100 px-4 py-1.5 rounded-xl cursor-not-allowed">
                            View Details
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-24 text-center">
                    <p className="text-gray-300 text-lg font-medium italic">No laboratory requests found matching your filters.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Barcode Modal */}
      {showBarcodeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] shadow-2xl w-[450px] p-8 transform animate-in zoom-in duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-blue-50 text-[#2aa7ff] rounded-full flex items-center justify-center mb-6">
                <Search size={32} />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Test Assigned!</h2>
              <p className="text-gray-500 text-sm mb-8">Test has been assigned to you. Please print and attach the barcode to the sample container.</p>
              
              <div className="w-full bg-gray-50 rounded-2xl p-6 mb-8 border border-gray-100 lab-barcode-printable">
                <div className="flex justify-between text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">
                   <span>Patient: {activeTestInfo?.patientName}</span>
                   <span>ID: {activeTestInfo?.patientId}</span>
                </div>
                
                <div className="flex flex-col items-center gap-4">
                  <div className="bg-white px-6 py-4 rounded-xl border-2 border-dashed border-gray-200 w-full">
                     <p className="text-[10px] font-bold text-gray-400 uppercase text-center mb-2">Unique Barcode ID</p>
                     <p className="text-2xl font-black text-[#2aa7ff] font-mono tracking-[0.2em] text-center">{activeBarcode}</p>
                  </div>
                  <p className="text-[11px] font-bold text-gray-600 uppercase italic">Test: {activeTestInfo?.testName}</p>
                </div>
              </div>

              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => {
                    document.body.classList.add('lab-print-active');
                    window.print();
                    document.body.classList.remove('lab-print-active');
                  }}
                  className="flex-1 bg-gray-900 text-white py-4 rounded-2xl font-bold text-sm shadow-xl shadow-gray-200 hover:bg-black transition-all active:scale-95"
                >
                  Print Barcode
                </button>
                <button 
                  onClick={() => setShowBarcodeModal(false)}
                  className="flex-1 bg-[#2aa7ff] text-white py-4 rounded-2xl font-bold text-sm shadow-xl shadow-blue-100 hover:bg-blue-600 transition-all active:scale-95"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LabTests;