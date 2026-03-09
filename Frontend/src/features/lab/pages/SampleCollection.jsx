import React, { useState } from 'react';
import { Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

function SampleCollection() {
  const [sampleTypeFilter, setSampleTypeFilter] = useState('Blood');
  const [statusFilter, setStatusFilter] = useState('Collected');
  const [searchQuery, setSearchQuery] = useState('');

  // Sample collection data
  const allSamples = [
    { id: 'HMS01', test: 'Bio Chemistry', sampleType: 'Blood', collectionTime: '10.30 am', status: 'collected' },
    { id: 'HMS02', test: 'Urine Test', sampleType: 'Urine', collectionTime: '01.00 pm', status: 'pending' },
    { id: 'HMS03', test: 'Bio Chemistry', sampleType: 'Blood', collectionTime: '--', status: 'not-collected' },
    { id: 'HMS04', test: 'Hormone Test', sampleType: 'Urine', collectionTime: '09.00 am', status: 'pending' },
    { id: 'HMS05', test: 'Hormone Test', sampleType: 'Davidson', collectionTime: '09.30 am', status: 'collected' },
    { id: 'HMS06', test: 'Urine Test', sampleType: 'Ezhil', collectionTime: '--', status: 'not-collected' },
    { id: 'HMS07', test: 'Hematology', sampleType: 'Praveen', collectionTime: '--', status: 'not-collected' },
    { id: 'HMS08', test: 'Bio Chemistry', sampleType: 'Balu', collectionTime: '--', status: 'not-collected' },
    { id: 'HMS02', test: 'Hematology', sampleType: 'Jegan', collectionTime: '--', status: 'not-collected' },
    { id: 'HMS03', test: 'Urine Test', sampleType: 'Blood', collectionTime: '--', status: 'not-collected' },
  ];

  // Filter samples
  const filteredSamples = allSamples.filter(sample => {
    const matchesSampleType = sampleTypeFilter === 'All' || sample.sampleType === sampleTypeFilter;
    const matchesStatus = statusFilter === 'All' || 
      (statusFilter === 'Collected' && sample.status === 'collected') ||
      (statusFilter === 'Pending' && sample.status === 'pending') ||
      (statusFilter === 'Not Collected' && sample.status === 'not-collected');
    const matchesSearch = searchQuery === '' || 
      sample.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSampleType && matchesStatus && matchesSearch;
  });

  const getStatusIndicator = (status) => {
    switch (status) {
      case 'collected':
        return 'bg-green-500';
      case 'pending':
        return 'bg-red-500';
      case 'not-collected':
        return 'bg-gray-300';
      default:
        return 'bg-gray-300';
    }
  };

  const handleMarkCollected = (sampleId) => {
    console.log(`Marking sample ${sampleId} as collected`);
    // Add your logic here to update the sample status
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
            <h1 className="text-[22px] font-bold text-black mb-6">Sample Collection</h1>
          {/* Filters Section */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="grid grid-cols-3 gap-4">
              {/* Sample Type Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sample Type</label>
                <select
                  value={sampleTypeFilter}
                  onChange={(e) => setSampleTypeFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent bg-white"
                >
                  <option value="All">All</option>
                  <option value="Blood">Blood</option>
                  <option value="Urine">Urine</option>
                  <option value="Saliva">Saliva</option>
                  <option value="Tissue">Tissue</option>
                </select>
              </div>

              {/* Collection Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Collection Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent bg-white"
                >
                  <option value="All">All</option>
                  <option value="Collected">Collected</option>
                  <option value="Pending">Pending</option>
                  <option value="Not Collected">Not Collected</option>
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

          {/* Sample Collection Table */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              {/* Header */}
              <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[140px_1fr_1fr_140px_100px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                  <div>Patient ID</div>
                  <div>Test</div>
                  <div>Sample Type</div>
                  <div>Collection Time</div>
                  <div>Status</div>
                  <div>Action</div>
                </div>
              </div>

              {/* Rows */}
              <div className="px-6 py-2 max-h-[500px] overflow-y-auto">
                {filteredSamples.length > 0 ? (
                  filteredSamples.map((sample, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[140px_1fr_1fr_140px_100px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div>{sample.id}</div>
                      <div>{sample.test}</div>
                      <div>{sample.sampleType}</div>
                      <div>{sample.collectionTime}</div>
                      <div className="flex items-center justify-center">
                        <div className={`w-3 h-3 rounded-full ${getStatusIndicator(sample.status)}`}></div>
                      </div>
                      <div className="flex justify-center">
                        {sample.status === 'not-collected' ? (
                          <button 
                            onClick={() => handleMarkCollected(sample.id)}
                            className="px-4 py-2 bg-[#2aa7ff] text-white rounded-lg text-sm font-medium hover:bg-[#0a84ff] transition-colors"
                          >
                            Mark Collected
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
                    No samples found matching your filters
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