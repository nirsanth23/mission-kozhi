import React, { useState } from 'react';
import { Search } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';

function LabTests() {
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Sample test data
  const allTests = [
    { id: 'HMS01', test: 'Bio Chemistry', doctor: 'Sundar', priority: 'high', status: 'In Progress' },
    { id: 'HMS02', test: 'Urine Test', doctor: 'Jegan', priority: 'medium', status: 'Pending' },
    { id: 'HMS03', test: 'Bio Chemistry', doctor: 'Francis', priority: 'medium', status: 'Completed' },
    { id: 'HMS04', test: 'Hormone Test', doctor: 'George', priority: 'medium', status: 'Pending' },
    { id: 'HMS05', test: 'Hormone Test', doctor: 'Davidson', priority: 'high', status: 'Pending' },
    { id: 'HMS06', test: 'Urine Test', doctor: 'Ezhil', priority: 'medium', status: 'Pending' },
    { id: 'HMS07', test: 'Hematology', doctor: 'Praveen', priority: 'high', status: 'Pending' },
    { id: 'HMS08', test: 'Bio Chemistry', doctor: 'Balu', priority: 'medium', status: 'In Progress' },
    { id: 'HMS02', test: 'Hematology', doctor: 'Jegan', priority: 'medium', status: 'Pending' },
    { id: 'HMS03', test: 'Urine Test', doctor: 'Francis', priority: 'medium', status: 'In Progress' },
  ];

  // Filter tests based on status, priority, and search
  const filteredTests = allTests.filter(test => {
    const matchesStatus = statusFilter === 'All' || test.status === statusFilter;
    const matchesPriority = priorityFilter === 'All' || 
      (priorityFilter === 'High' && test.priority === 'high') ||
      (priorityFilter === 'Medium' && test.priority === 'medium');
    const matchesSearch = searchQuery === '' || 
      test.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.test.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.doctor.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesStatus && matchesPriority && matchesSearch;
  });

  const getPriorityColor = (priority) => {
    return priority === 'high' ? 'bg-red-500' : 'bg-blue-500';
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'In Progress':
        return 'bg-orange-500 text-white';
      case 'Completed':
        return 'bg-green-500 text-white';
      case 'Pending':
        return 'bg-gray-300 text-gray-700';
      default:
        return 'bg-gray-200 text-gray-700';
    }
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
            <h1 className="text-[22px] font-bold text-black mb-6">Test Orders</h1>
          {/* Filters Section */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] p-6 mb-6">
            <div className="grid grid-cols-3 gap-4">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent bg-white"
                >
                  <option value="All">All</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              {/* Priority Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2aa7ff] focus:border-transparent bg-white"
                >
                  <option value="All">All</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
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

          {/* Test Orders Table */}
          <div className="bg-white rounded-xl shadow-[0_8px_20px_rgba(0,0,0,0.08)] overflow-hidden">
            <div className="px-4 py-3">
              {/* Header */}
              <div className="bg-[#F1F1F1] px-6 py-4 rounded-2xl">
                <div className="grid grid-cols-[140px_1fr_1.2fr_100px_140px_140px] items-center text-sm font-semibold text-gray-800 text-center">
                  <div>Patient ID</div>
                  <div>Test</div>
                  <div>Doctor</div>
                  <div>Priority</div>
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
                      className="grid grid-cols-[140px_1fr_1.2fr_100px_140px_140px] items-center py-4 text-sm text-gray-700 border-b border-gray-100 last:border-b-0 text-center"
                    >
                      <div>{test.id}</div>
                      <div>{test.test}</div>
                      <div>{test.doctor}</div>
                      <div className="flex items-center justify-center">
                        <div className={`w-3 h-3 rounded-full ${getPriorityColor(test.priority)}`}></div>
                      </div>
                      <div className="flex justify-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-[120px] h-8 rounded-full text-xs font-medium ${getStatusStyle(
                            test.status
                          )}`}
                        >
                          {test.status}
                        </span>
                      </div>
                      <div className="flex justify-center">
                        <button className="text-[#2aa7ff] text-sm hover:underline inline-flex items-center justify-center">
                          View Full Detail »
                        </button>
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

export default LabTests;