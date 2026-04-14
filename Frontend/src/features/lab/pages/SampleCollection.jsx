import React, { useState, useEffect } from 'react';
import { Search, Loader2, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getMyActiveTests, collectSample } from '../services/labService';

function SampleCollection() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTests, setActiveTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getMyActiveTests();
      setActiveTests(data);
    } catch (error) {
      console.error("Error fetching active tests:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleMarkCollected = async (itemId) => {
    setProcessingId(itemId);
    try {
      await collectSample(itemId);
      alert("Sample marked as collected successfully!");
      fetchData();
    } catch (error) {
      alert("Error collecting sample: " + (error.response?.data?.message || "Unknown error"));
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTests = activeTests.filter(test => {
    const matchesSearch = searchQuery === '' || 
      test.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.itemId.toString().includes(searchQuery);
    return matchesSearch;
  });

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black mb-6">Specimen Collection</h1>
          
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Search by Patient Name or Item ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff]"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              </div>
              <button onClick={fetchData} className="px-4 py-2 text-sm text-[#2aa7ff] hover:bg-blue-50 rounded-lg transition">
                Refresh List
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[100px_1fr_1fr_180px_140px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                  <div>Item ID</div>
                  <div>Patient</div>
                  <div>Test Name</div>
                  <div>Barcode / Status</div>
                  <div>Collection</div>
                  <div>Action</div>
                </div>
              </div>

              <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <div className="py-20 text-center text-gray-500 flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin text-[#2aa7ff]" />
                    <p>Fetching active work list...</p>
                  </div>
                ) : filteredTests.length > 0 ? (
                  filteredTests.map((test) => (
                    <div
                      key={test.itemId}
                      className="grid grid-cols-[100px_1fr_1fr_180px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div className="font-mono text-gray-500">#{test.itemId}</div>
                      <div className="font-bold">{test.patientName}</div>
                      <div>{test.testName}</div>
                      <div className="flex flex-col gap-1 items-center">
                        <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded font-bold text-gray-600">
                          {test.barcodeNumber || "NO BARCODE"}
                        </span>
                        <span className={`text-[9px] uppercase font-bold ${test.sampleCollected ? 'text-green-500' : 'text-orange-500'}`}>
                          {test.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      
                      <div className="flex justify-center">
                        {test.sampleCollected ? (
                          <div className="flex items-center gap-1 text-green-600 font-bold text-xs">
                             <CheckCircle2 size={14} /> Collected
                          </div>
                        ) : (
                          <div className="text-orange-500 font-bold text-xs animate-pulse">PENDING</div>
                        )}
                      </div>

                      <div className="flex justify-center">
                        {!test.sampleCollected ? (
                          <button 
                            onClick={() => handleMarkCollected(test.itemId)}
                            disabled={processingId === test.itemId}
                            className="bg-[#2aa7ff] text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 transition flex items-center justify-center min-w-[120px]"
                          >
                            {processingId === test.itemId ? <Loader2 size={14} className="animate-spin" /> : "Mark Collected"}
                          </button>
                        ) : (
                           <span className="text-gray-400 text-[10px] italic">Ready for Processing</span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-20 text-center text-gray-400">
                    No tests currently assigned to you require collection.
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

export default SampleCollection;