import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  SlidersHorizontal, 
  Download, 
  Cpu, 
  ChevronLeft, 
  ChevronRight, 
  ExternalLink,
  Check,
  MoreVertical
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { generatePagination } from '../../../utils/pagination';
import cellAnomalyImage from '../../../assets/cell_anomaly.png';
import facilityLoadBgImage from '../../../assets/facility_load_bg.png';

const MedicalReports = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState('All');
  const itemsPerPage = 5;

  const [labItems, setLabItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLabRequests = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await fetch('/api/doctor/lab-requests', { headers });
        if (response.ok) {
          const data = await response.json();
          // Transform items for the table
          const items = [];
          data.forEach(req => {
            if (req.items && req.items.length > 0) {
              req.items.forEach(item => {
                let initials = '??';
                const pName = req.patientName || 'Unknown Patient';
                const parts = pName.split(' ');
                if (parts.length > 1) {
                  initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
                } else if (parts[0].length > 1) {
                  initials = parts[0].substring(0, 2).toUpperCase();
                }
                items.push({
                  id: item.id,
                  name: pName,
                  initials: initials,
                  testName: item.testName || 'Lab Test',
                  dept: 'Laboratory',
                  ref: item.internalTestCode || 'HMS-00',
                  date: new Date(item.startedAt || req.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                  time: new Date(item.startedAt || req.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                  status: item.status,
                  emergency: item.emergency,
                  startedAt: item.startedAt || req.createdAt,
                  completedAt: item.completedAt,
                  rawDate: new Date(item.startedAt || req.createdAt).getTime()
                });
              });
            }
          });
          items.sort((a, b) => b.rawDate - a.rawDate);
          setLabItems(items);
        }
      } catch (err) {
        console.error('Failed to fetch lab requests', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLabRequests();
  }, []);

  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    if (!item.status) return false;
    return item.status.toLowerCase() === activeTab.toLowerCase();
  });

  const totalReports = filteredReports.length;
  const recentRequests = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(totalReports / itemsPerPage) || 1;

  const urgentReviewsCount = labItems.filter(item => item.emergency === true).length;
  const pendingRequestsCount = labItems.filter(item => item.status && item.status.toLowerCase() !== 'completed').length;
  
  let avgProcessTime = '0d:0h:0m';
  const completedItems = labItems.filter(item => item.status && item.status.toLowerCase() === 'completed' && item.completedAt && item.startedAt);
  if (completedItems.length > 0) {
    const totalMs = completedItems.reduce((acc, curr) => {
      return acc + (new Date(curr.completedAt).getTime() - new Date(curr.startedAt).getTime());
    }, 0);
    const avgMs = totalMs / completedItems.length;
    const days = Math.floor(avgMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((avgMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((avgMs % (1000 * 60 * 60)) / (1000 * 60));
    avgProcessTime = `${days}d:${hours}h:${minutes}m`;
  }


  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };


  const handleExportData = () => {
    Swal.fire({
      title: 'Exporting Data...',
      text: 'Compiling reports database to CSV file.',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => { Swal.showLoading(); }
    }).then(() => {
      Swal.fire('Export Successful', 'Reports database downloaded successfully.', 'success');
    });
  };

  const handleAdvancedFilters = () => {
    Swal.fire({
      title: 'Advanced Filters',
      text: 'Opening diagnostic filter panel...',
      icon: 'info',
      confirmButtonColor: '#061E8A'
    });
  };

  const handleViewAIAnalysis = () => {
    Swal.fire({
      title: 'AI Pathology Analysis',
      html: `
        <div class="text-left space-y-3 text-sm">
          <p class="font-bold text-[#061E8A]">Patient #PAT-9921:</p>
          <p class="text-gray-650">System detected abnormal WBC level (16.4 x10^9/L). Recommending manual blood smear and peripheral differential check.</p>
          <hr class="border-gray-200 my-2" />
          <p class="font-bold text-[#061E8A]">Region B4 Pattern:</p>
          <p class="text-gray-650">Vitamin D deficiency density is 42% higher than state average. Recommending public health advisory and dietary fortifications.</p>
        </div>
      `,
      icon: 'success',
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Acknowledge alerts'
    });
  };

  const handleReviewRequest = (req) => {
    Swal.fire({
      title: `Reviewing Test Request`,
      html: `
        <div class="text-left text-sm space-y-2 border-t border-b border-gray-100 py-3 my-2">
          <p><strong>Patient ID & Name:</strong> #${req.id} - ${req.name}</p>
          <p><strong>Test Specification:</strong> ${req.testName}</p>
          <p><strong>Department:</strong> ${req.dept} (Ref: ${req.ref})</p>
          <p><strong>Request Date/Time:</strong> ${req.date} at ${req.time}</p>
          <p><strong>Status:</strong> <span class="uppercase font-bold">${req.status}</span></p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Review Report',
      cancelButtonText: 'Close'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire('Initiated Review', `Opening report viewer for Patient #${req.id}`, 'success');
      }
    });
  };

  const renderStatusBadge = (status) => {
    const s = status ? status.toLowerCase() : "pending";
    const displayStatus = status || 'Pending';
    
    if (s === 'urgent') {
      return (
        <span className="bg-red-50 text-red-600 border border-red-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          {displayStatus}
        </span>
      );
    } else if (s === 'processing' || s.includes('process')) {
      return (
        <span className="bg-blue-50 text-blue-600 border border-blue-150 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          {displayStatus}
        </span>
      );
    } else if (s === 'completed' || s.includes('complete')) {
      return (
        <span className="bg-green-50 text-green-600 border border-green-150 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
          {displayStatus}
        </span>
      );
    } else {
      return (
        <span className="bg-gray-50 text-gray-600 border border-gray-200 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
          {displayStatus}
        </span>
      );
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER BLOCK ================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Medical Reports
          </h1>
          <p className="text-gray-400 mt-1 text-[13.5px] font-semibold">
            Diagnosis and lab test results
          </p>
        </div>
      </div>

            {/* ================= METRICS ROW ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Requests */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Total Requests</span>
            <div className="text-[#061E8A]">
              <FileText size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">{labItems.length}</span>
          </div>
        </div>

        {/* Urgent Review Count */}
        <div className="bg-[#FFF1F1] rounded-2xl p-5 border border-[#FECACA] flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-gray-700">Urgent Review Count</span>
            <div className="text-red-500">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-1">
            <span className="text-[28px] font-extrabold text-red-600 leading-none">{urgentReviewsCount}</span>
            <span className="text-[9.5px] font-black text-white bg-red-650 px-2 py-0.5 rounded-sm uppercase tracking-wide">
              High Priority
            </span>
          </div>
        </div>

        {/* Pending Requests */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Pending Requests</span>
            <div className="text-blue-500">
              <Clock size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2.5 mt-2">
            <span className="text-[28px] font-extrabold text-[#111827] leading-none">{pendingRequestsCount}</span>
          </div>
        </div>

        {/* Avg Process Time */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 flex flex-col justify-between h-[125px] hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[13.5px] font-bold text-[#4B5563]">Avg Process Time</span>
            <div className="text-green-500">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-[24px] font-extrabold text-[#111827] leading-none">{avgProcessTime}</span>
          </div>
        </div>
      </div>

      {/* ================= MIDDLE SECTION: RECENT TEST REQUESTS TABLE (FULL WIDTH) ================= */}
      <div className="w-full">
        
        <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          
                    {/* Header bar */}
          <div className="p-5 px-6 flex justify-between items-center border-b border-gray-150 bg-white">
            <h3 className="text-[16px] font-extrabold text-gray-950 tracking-tight">
              Recent Test Requests
            </h3>
            
            <div className="flex items-center gap-1 bg-gray-50 border border-gray-150 rounded-xl p-1 shrink-0">
              {['All', 'Emergency', 'Completed'].map((tab) => {
                const isActive = activeTab === tab;
                let count = 0;
                if (tab === 'All') count = labItems.length;
                else if (tab === 'Emergency') count = labItems.filter(item => item.emergency === true).length;
                else if (tab === 'Completed') count = labItems.filter(item => item.status && (item.status.toLowerCase() === 'completed' || item.status.toLowerCase().includes('complete'))).length;
                
                return (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
                    className={`px-4 py-2 rounded-lg font-bold text-[12px] transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-gray-900 border border-gray-150 shadow-xs'
                        : 'text-gray-400 hover:text-gray-600 border border-transparent'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table layout */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 font-semibold text-left">Patient Identity</th>
                  <th className="py-4 px-6 font-semibold text-left">Test Specifications</th>
                  <th className="py-4 px-6 font-semibold text-left">Request Date/Time</th>
                  <th className="py-4 px-6 font-semibold text-center">Status</th>
                  <th className="py-4 px-6 font-semibold text-center">Actions</th>
                </tr>
              </thead>
                            <tbody className="divide-y divide-gray-100">
                {recentRequests.length > 0 ? (
                  recentRequests.map((req) => (
                    <tr 
                      key={req.id} 
                      onClick={() => navigate(`/doctor/reports/${req.id}`)}
                      className="text-[13px] text-gray-600 hover:bg-gray-55/50 transition-colors cursor-pointer"
                    >
                      
                      {/* Patient Identity */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {req.image ? (
                            <img src={req.image} alt={req.name} className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-100" />
                          ) : (
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 ${req.avatarBg || 'bg-gray-100 text-gray-600'}`}>
                              {req.initials}
                            </div>
                          )}
                          <div>
                            <div className="font-extrabold text-gray-900 text-[13.5px] leading-tight">{req.name}</div>
                            <div className="text-[11px] text-gray-400 font-medium mt-0.5">ID: #{req.id}</div>
                          </div>
                        </div>
                      </td>

                      {/* Test Specs */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="font-bold text-gray-900 text-[13.5px] leading-tight">{req.testName}</div>
                        <div className="text-[11px] text-[#061E8A] font-bold mt-0.5">{req.dept}</div>
                      </td>

                      {/* Request Date/Time */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="font-bold text-gray-900 text-[13px] leading-tight">{req.date}</div>
                        <div className="text-[11px] text-gray-400 font-medium mt-0.5">{req.time}</div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        {renderStatusBadge(req.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 justify-center">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/doctor/reports/${req.id}`);
                            }}
                            className="bg-[#EFF6FF] text-[#061E8A] hover:bg-blue-100 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-xs outline-none cursor-pointer border border-[#DBEAFE]/50"
                          >
                            Review
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/doctor/reports/${req.id}`);
                            }}
                            className="text-gray-400 hover:text-gray-700 outline-none cursor-pointer p-1 rounded hover:bg-gray-100"
                          >
                            <MoreVertical size={16} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-gray-400 italic font-medium">
                      No test requests match the selected filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

                    {/* Pagination Footer */}
          <div className="p-4 px-6 border-t border-gray-150 bg-[#FCFCFD] flex items-center justify-between">
            <div className="text-[12.5px] text-gray-400 font-bold">
              Showing {totalReports > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, totalReports)} of {totalReports} results
            </div>

            <div className="flex items-center gap-1.5">
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {generatePagination(currentPage, totalPages).map((page, idx) => {
                if (page === '...') {
                  return (
                    <span key={`dots-${idx}`} className="w-7 h-7 flex items-center justify-center text-gray-400 text-[12px] font-bold">
                      ...
                    </span>
                  );
                }
                return (
                  <button
                    key={`page-${page}`}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-[12px] font-bold transition-colors outline-none cursor-pointer
                      ${currentPage === page 
                        ? 'bg-white border-2 border-[#061E8A] text-[#061E8A] shadow-sm' 
                        : 'border border-gray-200 text-gray-600 hover:bg-gray-50 bg-white'}`}
                  >
                    {page}
                  </button>
                );
              })}

              <button 
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* ================= BOTTOM SECTION: SCREENING & CAPACITY (lg:col-span-12 GRID) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* AI Pathology Screening (lg:col-span-8) */}
        <div className="lg:col-span-8 bg-[#061E8A] text-white rounded-2xl p-6 flex flex-col gap-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
              <Cpu size={18} className="text-white" />
            </div>
            <div>
              <h3 className="text-[17px] font-extrabold text-white tracking-tight leading-none">
                AI-Powered Pathology Screening
              </h3>
              <p className="text-white/70 text-[12.5px] font-semibold mt-1.5">
                Autonomous pattern recognition & anomaly detection
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mt-1.5">
            
            {/* Anomaly Alert card */}
            <div className="flex-[1.3] bg-white/10 border border-white/15 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-white tracking-widest uppercase">
                  Anomaly Alert
                </span>
                <span className="text-[9.5px] font-black bg-red-600 text-white px-2 py-0.5 rounded-sm uppercase tracking-wide">
                  Action Required
                </span>
              </div>
              
              <div className="flex gap-3.5 items-start">
                <img 
                  src={cellAnomalyImage} 
                  alt="Anomaly Microscopy" 
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/10" 
                />
                <div>
                  <h4 className="font-extrabold text-[13.5px] text-white">Patient #88219</h4>
                  <p className="text-[11.5px] text-white/80 font-medium leading-relaxed mt-1">
                    Hyper-segmentation pattern identified in neutrophil cluster. Potential early-stage infection marker.
                  </p>
                </div>
              </div>
            </div>

            {/* Checklist text */}
            <div className="flex-[0.7] flex flex-col justify-center gap-4 text-[13.5px] text-white/95 font-medium pl-2">
              <div className="flex gap-2.5 items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0" />
                <span>Identified 3 recurring cellular patterns in last 24h.</span>
              </div>
              <div className="flex gap-2.5 items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0" />
                <span>Screening accuracy maintained at 99.98%.</span>
              </div>
              <div className="flex gap-2.5 items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0" />
                <span>Average processing reduced to 0.8s for CT scans.</span>
              </div>
            </div>

          </div>
        </div>

        {/* Facility Load (lg:col-span-4) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between h-full min-h-[220px] relative overflow-hidden">
          <img 
            src={facilityLoadBgImage} 
            alt="Grid Line Background" 
            className="absolute bottom-0 right-0 w-full h-[60%] object-cover opacity-[0.08] pointer-events-none" 
          />
          
          <div className="flex flex-col gap-2.5 relative z-10">
            <h3 className="text-[16px] font-extrabold text-gray-955">Facility Load</h3>
            <p className="text-gray-500 text-[13.5px] font-semibold leading-relaxed">
              Current processing queue is at 65% capacity. Optimal throughput maintained.
            </p>
          </div>

          <button
            onClick={() => Swal.fire('Diagnostics', 'Opening system throughput telemetry dashboard...', 'info')}
            className="text-[#061E8A] hover:underline font-bold text-[12.5px] text-left cursor-pointer outline-none flex items-center gap-1.5 mt-6 relative z-10"
          >
            System Diagnostics &rarr;
          </button>
        </div>

      </div>

    </div>
  );
};

export default MedicalReports;
