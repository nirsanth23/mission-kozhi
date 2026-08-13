import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  Calendar, 
  Clock,
  History, 
  Search, 
  RefreshCcw, 
  Eye, 
  Printer, 
  ChevronLeft, 
  ChevronRight, 
  TruckElectric,
  FileStack
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Link } from 'react-router-dom';
import { getMyReports } from '../services/labService';

const LabReports = () => {
  const [reports, setReports] = useState([]);
  const [allTests, setAllTests] = useState([]); // Keep unique tests stable
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search and filter criteria state
  const [filters, setFilters] = useState({
    patientCode: '',
    testName: '',
    fromDate: '',
    toDate: ''
  });

  // Pagination control state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const fetchReports = async (searchParams = {}, isInitial = false) => {
    try {
      setLoading(true);
      setError(null);
      const response = await getMyReports(searchParams);
      const data = response.data;
      setReports(data);
      
      if (isInitial) {
        const names = [...new Set(data.map(r => r.testName))].filter(Boolean).sort();
        setAllTests(names);
      }
      
      setCurrentPage(1); // Reset to page 1 on new search
    } catch (err) {
      console.error("Error fetching reports:", err);
      setError("Failed to load reports. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports({}, true);
  }, []);

  const handleSearch = () => {
    fetchReports(filters);
  };

  const handleReset = () => {
    const clearedFilters = {
      patientCode: '',
      testName: '',
      fromDate: '',
      toDate: ''
    };
    setFilters(clearedFilters);
    fetchReports(clearedFilters);
  };

  // Calculate summary statistics
  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);

    return {
      total: reports.length,
      thisWeek: reports.filter(r => new Date(r.generatedAt) >= lastWeek).length,
      today: reports.filter(r => r.generatedAt.startsWith(today)).length
    };
  }, [reports]);

  // Calculate pagination bounds
  const totalPages = Math.ceil(reports.length / itemsPerPage);
  const paginatedReports = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return reports.slice(start, start + itemsPerPage);
  }, [reports, currentPage]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ', ' + date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewPrint = (pdfUrl) => {
    const fullUrl = `/api/lab/reports/file/${pdfUrl.replace('/lab-reports/', '')}`;
    window.open(fullUrl, '_blank');
  };

  // Calculate pagination page numbers
  const getPaginationGroup =() =>{
    let start = Math.max(currentPage-2,1);
    let end = Math.min(start + 4, totalPages);

    if(end==totalPages){
      start = Math.max(end-4,1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
    
  };

  return (
    <div className="flex flex-col h-screen font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto bg-[#F8F9FB] p-6">
          
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
            <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
            <span>›</span>
            <span className="text-gray-600 font-semibold">Reports Archive</span>
          </div>

          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                <FileStack className="text-[#061E8A]" size={26} />
                Reports Archive
              </h1>
              <p className="text-sm text-gray-400 font-medium mt-0.5">
                Browse and download all completed lab test reports
              </p>
            </div>
          </div>

          {/* Summary statistics cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Total reports summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-blue-300 p-5 flex items-center gap-4">
              <div className="p-3 bg-blue-50 rounded-xl text-[#061E8A]">
                <FileText size={24} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Reports</p>
                <h3 className="text-2xl font-black text-gray-900">{stats.total}</h3>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-green-300 p-5 flex items-center gap-4">
              <div className="p-3 bg-green-50 rounded-xl text-[#16a34a]">
                <History size={24} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">This Week</p>
                <h3 className="text-2xl font-black text-gray-900">{stats.thisWeek}</h3>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-orange-300 p-5 flex items-center gap-4">
              <div className="p-3 bg-orange-50 rounded-xl text-[#f59e0b]">
                <Calendar size={24} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Today</p>
                <h3 className="text-2xl font-black text-gray-900">{stats.today}</h3>
              </div>
            </div>
          </div>

          <div className="flex flex-nowrap items-center gap-3 mb-6 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm overflow-x-auto whitespace-nowrap scrollbar-hide">
            <div className="relative flex-shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Patient code..."
                value={filters.patientCode}
                onChange={(e) => setFilters({ ...filters, patientCode: e.target.value })}
                className="pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A] transition w-60"
              />
            </div>

            <select
              value={filters.testName}
              onChange={(e) => setFilters({ ...filters, testName: e.target.value })}
              className="px-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#061E8A] transition w-55 flex-shrink-0 cursor-pointer"
            >
              <option value="">All Tests</option>
              {allTests.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <div className="h-6 w-[1px] bg-gray-200 mx-1 flex-shrink-0" />

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[11px] font-black text-gray-400 uppercase">From</span>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
                className="px-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A] transition"
              />
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[11px] font-black text-gray-400 uppercase">To</span>
              <input
                type="date"
                value={filters.toDate}
                onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
                className="px-4 py-2.5 bg-gray-50/50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#061E8A] transition"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto flex-shrink-0">
              <button
                onClick={handleSearch}
                className="bg-[#061E8A] text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-[#041357] transition flex items-center gap-2 shadow-md shadow-blue-100 active:scale-95"
              >
                <Search size={16} /> Search
              </button>

              <button
                onClick={handleReset}
                className="bg-gray-100 text-gray-600 px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-200 transition flex items-center gap-2 active:scale-95"
              >
                <RefreshCcw size={16} /> Reset
              </button>
            </div>
          </div>

          {/* Display generated reports table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-center border-collapse">
              <thead className="bg-[#061E8A] text-white text-xs font-semibold uppercase tracking-wide">
                <tr>
                  <th className="px-6 py-4">Report No</th>
                  <th className="px-6 py-4">Patient Name</th>
                  <th className="px-6 py-4">Patient Code</th>
                  <th className="px-6 py-4">Test Name</th>
                  <th className="px-6 py-4">Lab</th>
                  <th className="px-6 py-4">Generated At</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  Array(5).fill(0).map((_, idx) => (
                    <tr key={idx}>
                      <td colSpan="7" className="px-6 py-4">
                        <div className="h-10 bg-gray-50 rounded animate-pulse"></div>
                      </td>
                    </tr>
                  ))
                ) : reports.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center">
                        <FileText size={48} className="text-gray-200" />
                        <p className="text-gray-500 font-medium mt-3">No reports found</p>
                        <p className="text-gray-400 text-sm mt-1">Reports appear here after test results are submitted.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedReports.map((report, idx) => (
                    <tr 
                      key={report.id} 
                      className={`hover:bg-gray-50 transition ${idx % 2 === 1 ? 'bg-[#fafafa]' : 'bg-white'}`}
                    >
                      <td className="px-6 py-4 font-mono text-sm font-bold text-[#061E8A]">LAB-{report.id}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{report.patientName}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 font-medium">{report.patientCode}</td>
                      <td className="px-6 py-4 font-medium text-gray-800">{report.testName}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-gray-100 text-gray-500 font-bold text-[10px] font-black rounded uppercase tracking-tighter">
                          {report.labCategory}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{formatDate(report.generatedAt)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleViewPrint(report.pdfUrl)}
                            className="bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg p-2 transition shadow-sm active:scale-95"
                            title="View Report"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleViewPrint(report.pdfUrl)}
                            className="bg-gray-50 text-gray-600 hover:bg-gray-100 rounded-lg p-2 transition shadow-sm active:scale-95"
                            title="Print Report"
                          >
                            <Printer size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table pagination controls */}
          {totalPages > 1 && (
            <div className="mt-8 py-6 border-t border-gray-100 flex flex-col items-center">
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
                    currentPage === 1 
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
                      className={`w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-all ${
                        currentPage === page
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
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
                    currentPage === totalPages 
                      ? 'text-gray-300 cursor-not-allowed opacity-40' 
                      : 'text-gray-600 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  Next →
                </button>
              </div>

              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                Showing {(currentPage - 1) * itemsPerPage + 1} – {Math.min(currentPage * itemsPerPage, reports.length)} of {reports.length} reports
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LabReports;
