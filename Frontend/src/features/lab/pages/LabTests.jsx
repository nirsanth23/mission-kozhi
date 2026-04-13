import React, { useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getLabRequests, takeTest, getLabProfile } from '../services/labService';

function LabTests() {
  const navigate = useNavigate();
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { getLabRequests, takeTest } from '../services/labService';

function LabTests() {
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [allTests, setAllTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [myProfile, setMyProfile] = useState(null);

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

  const fetchTests = async () => {
    setLoading(true);
    try {
      const apiStatus = statusFilter === 'All' ? null : statusFilter;
      const data = await getLabRequests(apiStatus);
      setAllTests(data);
    } catch (error) {
      console.error("Error fetching test orders:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    fetchTests();
  }, [statusFilter]);

  const handleTakeTest = async (itemId) => {
    setProcessingId(itemId);
    try {
      await takeTest(itemId);
      alert("Test successfully assigned to you!");
      fetchTests(); // Refresh list
    } catch (error) {
      const msg = error.response?.data?.message || "Already taken by someone else.";
      alert("Error: " + msg);
      fetchTests();
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTests = allTests.filter(test => {
    const matchesSearch = searchQuery === '' ||
    const matchesSearch = searchQuery === '' || 
      (test.patientId && test.patientId.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (test.testName && test.testName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (test.doctorName && test.doctorName.toLowerCase().includes(searchQuery.toLowerCase()));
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
      default:
        return 'bg-gray-200 text-gray-700';
    }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F9F9F9]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="px-8 py-6">
            <h1 className="text-[22px] font-bold text-black mb-6">Laboratory Work Queue</h1>

            <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] bg-white"
                  >
                    <option value="All">All Requests</option>
                    <option value="SENT_TO_LAB">Available (Pending)</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="SAMPLE_COLLECTED">Sample Collected</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Search Patient or Test</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by ID, name or test..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff]"
                    />
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
              <div className="px-4 py-3">
                <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                  <div className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                    <div>Patient ID</div>
                    <div>Test Details</div>
                    <div>Requesting Doctor</div>
                    <div>Availability</div>
                    <div>Status</div>
                    <div>Action</div>
                  </div>
                </div>

                <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                  {loading ? (
                    <div className="py-10 text-center text-gray-500">Syncing with Lab...</div>
                  ) : filteredTests.length > 0 ? (
                    filteredTests.map((test) => (
                      <div
                        key={test.itemId}
                        className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                      >
                        <div className="font-bold text-gray-900">{test.patientId}</div>
                        <div className="text-center px-4">
                          <p className="font-semibold text-gray-800">{test.testName}</p>
                          <p className="text-[10px] text-gray-500 uppercase">{test.testCode} | {test.sampleType}</p>
                        </div>
                        <div>Dr. {test.doctorName}</div>

                        <div className="text-xs">
                          {test.available ? (
                            <span className="text-green-600 font-bold px-2 py-1 bg-green-50 rounded italic">AVAILABLE</span>
                          ) : (
                            <span className="text-blue-500">
                              Locked: {test.assignedToName?.split(' ')[0] || "Self"}
                            </span>
                          )}
                        </div>

                        <div className="flex justify-center">
                          <span
                            className={`inline-flex items-center justify-center min-w-[110px] h-7 rounded-full text-[10px] font-bold ${getStatusStyle(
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
                              className="bg-[#2aa7ff] text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 transition flex items-center gap-1 shadow-sm"
                            >
                              {processingId === test.itemId ? <Loader2 size={14} className="animate-spin" /> : "Take Test"}
                            </button>
                          ) : test.assignedToName === myProfile?.name ? (
                            <button
                              onClick={() => navigate(`/lab/requests/${test.itemId}`)}
                              className="text-[#2aa7ff] text-[11px] font-bold border border-[#2aa7ff] px-3 py-1 rounded-lg hover:bg-blue-50 transition"
                            >
                              View Details
                            </button>
                          ) : (
                            <button className="text-gray-400 text-[11px] font-semibold border border-gray-200 px-3 py-1 rounded-lg cursor-not-allowed">
                              View Details
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center">
                      <p className="text-gray-400 text-lg italic">No tests found in your department's queue.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] bg-white"
                >
                  <option value="All">All Requests</option>
                  <option value="SENT_TO_LAB">Available (Pending)</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="SAMPLE_COLLECTED">Sample Collected</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search Patient or Test</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search by ID, name or test..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff]"
                  />
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                  <div>Patient ID</div>
                  <div>Test Details</div>
                  <div>Requesting Doctor</div>
                  <div>Availability</div>
                  <div>Status</div>
                  <div>Action</div>
                </div>
              </div>

              <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                {loading ? (
                  <div className="py-10 text-center text-gray-500">Syncing with Lab...</div>
                ) : filteredTests.length > 0 ? (
                  filteredTests.map((test) => (
                    <div
                      key={test.itemId}
                      className="grid grid-cols-[120px_1fr_1fr_140px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div className="font-bold text-gray-900">{test.patientId}</div>
                      <div className="text-center px-4">
                        <p className="font-semibold text-gray-800">{test.testName}</p>
                        <p className="text-[10px] text-gray-500 uppercase">{test.testCode} | {test.sampleType}</p>
                      </div>
                      <div>Dr. {test.doctorName}</div>
                      
                      <div className="text-xs">
                        {test.available ? (
                          <span className="text-green-600 font-bold px-2 py-1 bg-green-50 rounded italic">AVAILABLE</span>
                        ) : (
                          <span className="text-blue-500">
                            Locked: {test.assignedToName?.split(' ')[0] || "Self"}
                          </span>
                        )}
                      </div>

                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-[110px] h-7 rounded-full text-[10px] font-bold ${getStatusStyle(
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
                            className="bg-[#2aa7ff] text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 transition flex items-center gap-1 shadow-sm"
                          >
                            {processingId === test.itemId ? <Loader2 size={14} className="animate-spin" /> : "Take Test"}
                          </button>
                        ) : (
                          <button className="text-gray-400 text-[11px] font-semibold border border-gray-200 px-3 py-1 rounded-lg cursor-not-allowed">
                            View Details
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-20 text-center">
                    <p className="text-gray-400 text-lg italic">No tests found in your department's queue.</p>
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

export default LabTests;