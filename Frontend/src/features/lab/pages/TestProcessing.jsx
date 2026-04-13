import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, PlayCircle, MonitorStop } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getMyActiveTests, sendToMachine } from '../services/labService';

function TestProcessing() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTests, setActiveTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getMyActiveTests();
      // Show tests that are COLLECTED (ready for machine) or PROCESSING (already in machine)
      setActiveTests(data.filter(t => t.sampleCollected));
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
      alert("Sample sent to laboratory machine successfully!");
      fetchData();
    } catch (error) {
      alert("Error: " + (error.response?.data?.message || "Unknown error"));
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTests = activeTests.filter(test => {
    const matchesSearch = searchQuery === '' || 
      test.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.barcodeNumber?.includes(searchQuery);
    return matchesSearch;
  });

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black mb-6">Laboratory Analyzer Management</h1>
          
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Search by Barcode or Patient Name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff]"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              </div>
              <button onClick={fetchData} className="px-4 py-2 text-sm text-[#2aa7ff] hover:bg-blue-50 rounded-lg transition">
                Sync Machine List
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              <div className="bg-[#212121] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[160px_1fr_1fr_120px_140px] items-center text-sm font-semibold text-gray-300 text-center">
                  <div>Barcode Number</div>
                  <div>Specimen Type / Test</div>
                  <div>Patient Name</div>
                  <div>Status</div>
                  <div>Machine Action</div>
                </div>
              </div>

              <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <div className="py-20 text-center text-gray-500">Communicating with Analyzers...</div>
                ) : filteredTests.length > 0 ? (
                  filteredTests.map((test) => (
                    <div
                      key={test.itemId}
                      className="grid grid-cols-[160px_1fr_1fr_120px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div className="font-mono bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs font-bold border border-yellow-200">
                        {test.barcodeNumber}
                      </div>
                      <div className="text-center px-4">
                        <Link to={`/lab/requests/${test.itemId}`} className="hover:text-[#2aa7ff] transition">
                           <p className="font-bold text-gray-800">{test.testName}</p>
                           <p className="text-[10px] text-gray-500">Item ID: #{test.itemId}</p>
                        </Link>
                        <p className="font-bold text-gray-800">{test.testName}</p>
                        <p className="text-[10px] text-gray-500">Item ID: #{test.itemId}</p>
                      </div>
                      <div>{test.patientName}</div>
                      
                      <div className="flex justify-center">
                        {test.sentToMachine ? (
                          <span className="flex items-center gap-1 text-blue-600 font-bold text-[10px] bg-blue-50 px-2 py-0.5 rounded-full uppercase">
                            <MonitorStop size={12} /> Processing
                          </span>
                        ) : (
                          <span className="text-gray-400 font-semibold text-[10px] uppercase">Awaiting Machine</span>
                        )}
                      </div>

                      <div className="flex justify-center">
                        {!test.sentToMachine ? (
                          <button 
                            onClick={() => handleSendToMachine(test.itemId)}
                            disabled={processingId === test.itemId}
                            className="bg-[#2aa7ff] text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 transition flex items-center justify-center gap-2"
                          >
                            {processingId === test.itemId ? <Loader2 size={14} className="animate-spin" /> : <><PlayCircle size={14} /> Send to Machine</>}
                          </button>
                        ) : (
                           <Link 
                             to={`/lab/upload/${test.itemId}`}
                             className="text-blue-500 border border-blue-500 px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-50 inline-flex items-center"
                           >
                             Enter Results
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
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestProcessing;