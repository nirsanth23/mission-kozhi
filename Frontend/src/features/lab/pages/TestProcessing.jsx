import React, { useState } from 'react';
import { Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

function TestProcessing() {
  const [statusFilter, setStatusFilter] = useState('Collected');
  const [searchQuery, setSearchQuery] = useState('');

  // Test processing data
  const allTests = [
    { id: 'HMS01', test: 'Bio Chemistry', sampleType: 'Blood', machine: 'Glucometer', status: 'completed' },
    { id: 'HMS02', test: 'Urine Test', sampleType: 'Urine', machine: 'Glucometer', status: 'processing' },
    { id: 'HMS03', test: 'Bio Chemistry', sampleType: 'Blood', machine: 'Analyzer X200', status: 'processing' },
    { id: 'HMS04', test: 'Hormone Test', sampleType: 'Urine', machine: '--', status: 'pending' },
    { id: 'HMS05', test: 'Hormone Test', sampleType: 'Davidson', machine: '--', status: 'completed' },
    { id: 'HMS06', test: 'Urine Test', sampleType: 'Ezhil', machine: '--', status: 'pending' },
    { id: 'HMS07', test: 'Hematology', sampleType: 'Praveen', machine: '--', status: 'completed' },
    { id: 'HMS08', test: 'Bio Chemistry', sampleType: 'Balu', machine: '--', status: 'completed' },
    { id: 'HMS02', test: 'Hematology', sampleType: 'Jegan', machine: '--', status: 'completed' },
    { id: 'HMS03', test: 'Urine Test', sampleType: 'Blood', machine: '--', status: 'completed' },
  ];

  // Filter tests
  const filteredTests = allTests.filter(test => {
    const matchesStatus = statusFilter === 'All' || 
      (statusFilter === 'Collected' && (test.status === 'completed' || test.status === 'processing' || test.status === 'pending')) ||
      (statusFilter === 'Processing' && test.status === 'processing') ||
      (statusFilter === 'Completed' && test.status === 'completed') ||
      (statusFilter === 'Pending' && test.status === 'pending');
    const matchesSearch = searchQuery === '' || 
      test.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesStatus && matchesSearch;
  });

  const getStatusIndicator = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'processing':
        return 'bg-blue-500';
      case 'pending':
        return 'bg-yellow-400';
      default:
        return 'bg-gray-300';
    }
  };

  const handleStartTest = (testId) => {
    console.log(`Starting test for ${testId}`);
    // Add your logic here to start the test processing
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
            <h1 className="text-[22px] font-bold text-black mb-6">Test Processing</h1>
          {/* Filters Section */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="grid grid-cols-2 gap-4">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent bg-white"
                >
                  <option value="All">All</option>
                  <option value="Collected">Collected</option>
                  <option value="Processing">Processing</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search Patient ID</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search Patient ID"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent"
                  />
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* Test Processing Table */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              {/* Header */}
              <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[140px_1fr_1fr_140px_100px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                  <div>Patient ID</div>
                  <div>Test</div>
                  <div>Sample Type</div>
                  <div>Machine</div>
                  <div>Status</div>
                  <div>Action</div>
                </div>
              </div>

              {/* Rows */}
              <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                {filteredTests.length > 0 ? (
                  filteredTests.map((test, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[140px_1fr_1fr_140px_100px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div>{test.id}</div>
                      <div>{test.test}</div>
                      <div>{test.sampleType}</div>
                      <div>{test.machine}</div>
                      <div className="flex items-center justify-center">
                        <div className={`w-3 h-3 rounded-full ${getStatusIndicator(test.status)}`}></div>
                      </div>
                      <div className="flex justify-center">
                        {test.status === 'processing' ? (
                          <button 
                            onClick={() => handleStartTest(test.id)}
                            className="px-4 py-2 bg-[#2aa7ff] text-white rounded-lg text-sm font-medium hover:bg-[#0a84ff] transition-colors"
                          >
                            Start Test
                          </button>
                        ) : (
                          <button className="text-[#2aa7ff] text-sm hover:underline inline-flex items-center justify-center">
                            View »
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-gray-500">
                    No tests found matching your filters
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