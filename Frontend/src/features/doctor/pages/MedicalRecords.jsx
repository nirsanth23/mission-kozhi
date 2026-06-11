import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  Lock, 
  Clock, 
  Search, 
  ChevronDown, 
  SlidersHorizontal, 
  Plus, 
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ShieldAlert,
  Globe,
  ShieldCheck,
  Bell
} from 'lucide-react';
import Swal from 'sweetalert2';

// ─── Patient Medical Records Dataset ───
const MOCK_RECORDS = [
  {
    id: 1,
    patientId: 'MED-90432-EV',
    name: 'Eleanor Vance',
    avatar: 'https://randomuser.me/api/portraits/women/68.jpg',
    dept: 'Neurology',
    date: 'Oct 24, 2023',
    time: '09:42 AM',
    securityStatus: 'Confidential',
    securityClass: 'bg-red-50 text-red-600 border-red-100',
    dischargeStatus: 'Active',
    dischargeClass: 'bg-blue-50 text-blue-600 border-blue-100'
  },
  {
    id: 2,
    patientId: 'MED-77210-MS',
    name: 'Marcus Sterling',
    avatar: 'https://randomuser.me/api/portraits/men/45.jpg',
    dept: 'Cardiology',
    date: 'Oct 23, 2023',
    time: '02:15 PM',
    securityStatus: 'Restricted',
    securityClass: 'bg-amber-50 text-amber-600 border-amber-100',
    dischargeStatus: 'Discharged',
    dischargeClass: 'bg-gray-100 text-gray-500 border-gray-250/60'
  },
  {
    id: 3,
    patientId: 'MED-55319-JR',
    name: 'Juliana Reyes',
    avatar: 'https://randomuser.me/api/portraits/women/12.jpg',
    dept: 'Emergency Room',
    date: 'Oct 23, 2023',
    time: '11:05 AM',
    securityStatus: 'Standard',
    securityClass: 'bg-blue-50 text-blue-600 border-blue-100',
    dischargeStatus: 'Active',
    dischargeClass: 'bg-blue-50 text-blue-600 border-blue-100'
  },
  {
    id: 4,
    patientId: 'MED-11409-AK',
    name: 'Arthur Kensington',
    initials: 'AK',
    avatarBg: 'bg-gray-100 text-[#061E8A]',
    dept: 'Pathology',
    date: 'Oct 22, 2023',
    time: '05:30 PM',
    securityStatus: 'Confidential',
    securityClass: 'bg-red-50 text-red-600 border-red-100',
    dischargeStatus: 'Pending',
    dischargeClass: 'bg-[#FFFBEB] text-[#D97706] border-amber-100'
  }
];

const MedicalRecords = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [selectedPrivacy, setSelectedPrivacy] = useState('Privacy Level');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;
  const mockTotalRecords = 12842;
  const totalPages = 1285;

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState({ hours: 4, minutes: 22, seconds: 59 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else {
          // Restart timer fallback
          return { hours: 4, minutes: 22, seconds: 59 };
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleCreateRecord = () => {
    Swal.fire({
      title: 'Create New Medical Record',
      html: `
        <div class="text-left space-y-3 mt-2">
          <div>
            <label class="block text-xs font-bold text-gray-500 uppercase">Patient Name</label>
            <input id="rec-name" type="text" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" placeholder="e.g. John Doe" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-500 uppercase">Department</label>
              <select id="rec-dept" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm bg-white">
                <option>Neurology</option>
                <option>Cardiology</option>
                <option>Emergency Room</option>
                <option>Pathology</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-500 uppercase">Privacy Level</label>
              <select id="rec-privacy" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm bg-white">
                <option>Standard</option>
                <option>Restricted</option>
                <option>Confidential</option>
              </select>
            </div>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Create Record',
      cancelButtonText: 'Cancel',
      preConfirm: () => {
        const name = document.getElementById('rec-name').value;
        const dept = document.getElementById('rec-dept').value;
        const privacy = document.getElementById('rec-privacy').value;
        if (!name) {
          Swal.showValidationMessage('Patient name is required');
        }
        return { name, dept, privacy };
      }
    }).then((res) => {
      if (res.isConfirmed) {
        Swal.fire({
          title: 'Success',
          text: `Medical record for ${res.value.name} created successfully.`,
          icon: 'success',
          confirmButtonColor: '#061E8A'
        });
      }
    });
  };

  const handleViewDetails = (patient) => {
    Swal.fire({
      title: `Medical Record Summary`,
      html: `
        <div class="text-left text-sm space-y-2.5 border-t border-b border-gray-100 py-3 my-2">
          <p><strong>Patient Name:</strong> ${patient.name}</p>
          <p><strong>Record ID:</strong> ${patient.patientId}</p>
          <p><strong>Department:</strong> ${patient.dept}</p>
          <p><strong>Last Updated:</strong> ${patient.date} at ${patient.time}</p>
          <p><strong>Security Level:</strong> <span class="uppercase font-bold">${patient.securityStatus}</span></p>
          <p><strong>Discharge Status:</strong> <span class="uppercase font-bold">${patient.dischargeStatus}</span></p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Access Full Records',
      cancelButtonText: 'Close'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire('Access Granted', 'Opening full record view...', 'success');
      }
    });
  };

  // Filter dynamic results
  const filteredRecords = useMemo(() => {
    return MOCK_RECORDS.filter(rec => {
      const matchSearch = rec.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          rec.patientId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchDept = selectedDept === 'All Departments' || rec.dept === selectedDept;
      const matchPrivacy = selectedPrivacy === 'Privacy Level' || rec.securityStatus === selectedPrivacy;
      return matchSearch && matchDept && matchPrivacy;
    });
  }, [searchQuery, selectedDept, selectedPrivacy]);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Status icons
  const renderSecurityStatusBadge = (status) => {
    const s = status.toLowerCase();
    if (s === 'confidential') {
      return (
        <span className="bg-red-50 text-red-600 border border-red-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <Lock size={11} className="text-red-500" />
          Confidential
        </span>
      );
    } else if (s === 'restricted') {
      return (
        <span className="bg-amber-50 text-amber-600 border border-amber-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <Globe size={11} className="text-amber-500" />
          Restricted
        </span>
      );
    } else {
      return (
        <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <ShieldCheck size={11} className="text-blue-500" />
          Standard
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
            Medical Record Management
          </h1>
          <p className="text-gray-400 mt-1 text-[13.5px] font-semibold">
            Review, organize, and manage secure patient health records across all departments.
          </p>
        </div>
        
        <button 
          onClick={handleCreateRecord}
          className="flex items-center gap-1.5 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none shrink-0"
        >
          <Plus size={15} />
          Create New Record
        </button>
      </div>

      {/* ================= METRICS ROW ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Total Patient Records */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-gray-400">Total Patient Records</span>
            <span className="text-[28px] font-extrabold text-gray-900 mt-1 leading-none">12,842</span>
          </div>
          <div className="w-10 h-10 bg-[#EAF6FF] text-[#061E8A] rounded-lg flex items-center justify-center shrink-0 border border-blue-100">
            <FileText size={18} />
          </div>
        </div>

        {/* Confidential/Restricted */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-gray-400">Confidential/Restricted</span>
            <span className="text-[28px] font-extrabold text-gray-900 mt-1 leading-none">438</span>
          </div>
          <div className="w-10 h-10 bg-red-50 text-red-500 rounded-lg flex items-center justify-center shrink-0 border border-red-100">
            <Lock size={18} />
          </div>
        </div>

        {/* Updates (Last 24h) */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-gray-400">Updates (Last 24h)</span>
            <span className="text-[28px] font-extrabold text-gray-900 mt-1 leading-none">156</span>
          </div>
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0 border border-blue-150">
            <Clock size={18} />
          </div>
        </div>

      </div>

      {/* ================= FILTER & SEARCH BAR ================= */}
      <div className="bg-white rounded-2xl border border-gray-200 p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Search input */}
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by Name, ID, or Phone..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-[13px] font-medium placeholder-gray-400 outline-none focus:border-[#061E8A] focus:bg-white transition-all"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
          <div className="relative">
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="appearance-none bg-white border border-gray-200 rounded-lg pl-3.5 pr-8 py-2 text-[12.5px] font-bold text-gray-700 outline-none cursor-pointer hover:bg-gray-50"
            >
              <option>All Departments</option>
              <option>Neurology</option>
              <option>Cardiology</option>
              <option>Emergency Room</option>
              <option>Pathology</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
          </div>

          <div className="relative">
            <select
              value={selectedPrivacy}
              onChange={(e) => setSelectedPrivacy(e.target.value)}
              className="appearance-none bg-white border border-gray-200 rounded-lg pl-3.5 pr-8 py-2 text-[12.5px] font-bold text-gray-700 outline-none cursor-pointer hover:bg-gray-50"
            >
              <option>Privacy Level</option>
              <option>Standard</option>
              <option>Restricted</option>
              <option>Confidential</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
          </div>

          <button 
            onClick={() => Swal.fire('More Filters', 'Advanced search parameters panel opening...', 'info')}
            className="h-[36px] w-[36px] flex items-center justify-center border border-gray-200 rounded-lg text-gray-400 bg-white hover:bg-gray-50 transition-colors shadow-xs cursor-pointer outline-none shrink-0"
          >
            <SlidersHorizontal size={15} />
          </button>
        </div>

      </div>

      {/* ================= RECORDS TABLE ================= */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6 font-semibold">Patient Identity</th>
                <th className="py-4 px-6 font-semibold">Department</th>
                <th className="py-4 px-6 font-semibold">Last Updated</th>
                <th className="py-4 px-6 font-semibold">Security Status</th>
                <th className="py-4 px-6 font-semibold">Discharge</th>
                <th className="py-4 px-6 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRecords.length > 0 ? (
                filteredRecords.map((rec) => (
                  <tr 
                    key={rec.id}
                    onClick={() => handleViewDetails(rec)}
                    className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors cursor-pointer"
                  >
                    
                    {/* Patient identity */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {rec.avatar ? (
                          <img 
                            src={rec.avatar} 
                            alt={rec.name} 
                            className="w-9 h-9 rounded-full object-cover shrink-0 border border-gray-100" 
                          />
                        ) : (
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 ${rec.avatarBg || 'bg-gray-100 text-gray-650'}`}>
                            {rec.initials}
                          </div>
                        )}
                        <div>
                          <div className="font-extrabold text-gray-905 text-[13.5px] leading-tight">{rec.name}</div>
                          <div className="text-[11px] text-gray-400 font-medium mt-0.5">ID: {rec.patientId}</div>
                        </div>
                      </div>
                    </td>

                    {/* Department */}
                    <td className="py-4 px-6">
                      <span className="font-bold text-[#061E8A] text-[13px]">
                        {rec.dept}
                      </span>
                    </td>

                    {/* Last updated */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-gray-900 text-[13px] leading-tight">{rec.date}</div>
                      <div className="text-[11px] text-gray-400 font-medium mt-0.5">{rec.time}</div>
                    </td>

                    {/* Security Status */}
                    <td className="py-4 px-6">
                      {renderSecurityStatusBadge(rec.securityStatus)}
                    </td>

                    {/* Discharge Status */}
                    <td className="py-4 px-6">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded border uppercase tracking-wider inline-flex items-center justify-center ${rec.dischargeClass}`}>
                        {rec.dischargeStatus}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(rec);
                        }}
                        className="text-[#061E8A] hover:underline font-bold text-xs cursor-pointer outline-none bg-transparent border-0"
                      >
                        View Details
                      </button>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400 italic font-medium">
                    No medical records matching your filter parameters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 px-6 border-t border-gray-150 bg-[#FCFCFD] flex items-center justify-between">
          <div className="text-[12.5px] text-gray-400 font-bold">
            Showing 1 - {filteredRecords.length} of {mockTotalRecords.toLocaleString()} patient records
          </div>

          <div className="flex items-center gap-1.5">
            <button 
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>

            {[1, 2, 3, '...', totalPages].map((page, idx) => {
              if (page === '...') {
                return (
                  <span key={`dots-${idx}`} className="w-7 h-7 flex items-center justify-center text-gray-400 text-[12px] font-bold">
                    ...
                  </span>
                );
              }
              return (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-lg text-[12px] font-bold transition-colors outline-none cursor-pointer
                    ${currentPage === page 
                      ? 'bg-white border-2 border-[#061E8A] text-[#061E8A] shadow-sm' 
                      : 'border border-gray-200 text-gray-600 hover:bg-gray-55 bg-white'}`}
                >
                  {page}
                </button>
              );
            })}

            <button 
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-55 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

      </div>

      {/* ================= BOTTOM SECTION: PRIORITY & AUDIT (lg:col-span-12 GRID) ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* High-Priority Cases (col-span-8) */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between min-h-[220px] relative overflow-hidden">
          {/* Bell Icon Watermark */}
          <Bell className="absolute -bottom-6 -right-6 w-36 h-36 text-gray-100 pointer-events-none opacity-[0.4]" />
          
          <div className="flex flex-col gap-2 relative z-10 max-w-lg">
            <h3 className="text-[17px] font-extrabold text-gray-950 tracking-tight leading-tight flex items-center gap-2">
              <ShieldAlert className="text-[#061E8A]" size={20} />
              High-Priority Cases
            </h3>
            <p className="text-gray-500 text-[13.5px] font-semibold leading-relaxed mt-2.5">
              There are 12 records flagged for immediate review by the lead specialist. These include trauma intakes and post-op complications.
            </p>
          </div>

          <button 
            onClick={() => Swal.fire('Priority Queue', 'Opening flagged medical records sweep panel...', 'info')}
            className="mt-6 border-2 border-[#061E8A] text-[#061E8A] hover:bg-blue-50/50 px-5 py-2 rounded-lg text-[13px] font-bold transition-all shadow-xs outline-none cursor-pointer w-fit relative z-10"
          >
            View Priority Queue
          </button>
        </div>

        {/* System Audit (col-span-4) */}
        <div className="lg:col-span-4 bg-[#061E8A] text-white rounded-2xl p-6 shadow-sm flex flex-col justify-between min-h-[220px] relative overflow-hidden">
          <div className="flex flex-col gap-1 z-10">
            <h3 className="text-[17px] font-extrabold text-white tracking-tight leading-none">
              System Audit
            </h3>
            <p className="text-white/70 text-[12.5px] font-semibold mt-2">
              Next security protocol sweep scheduled in:
            </p>
          </div>

          {/* Countdown timer ticker */}
          <div className="flex items-center gap-4 my-4 z-10">
            <div className="flex flex-col items-center">
              <span className="text-[36px] font-black text-white leading-none">
                {String(timeLeft.hours).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase mt-1">Hours</span>
            </div>
            <span className="text-[28px] font-black text-white/50 -mt-3">:</span>
            <div className="flex flex-col items-center">
              <span className="text-[36px] font-black text-white leading-none">
                {String(timeLeft.minutes).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase mt-1">Mins</span>
            </div>
            <span className="text-[28px] font-black text-white/50 -mt-3">:</span>
            <div className="flex flex-col items-center">
              <span className="text-[36px] font-black text-white leading-none">
                {String(timeLeft.seconds).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold text-white/50 tracking-widest uppercase mt-1">Secs</span>
            </div>
          </div>

          <button 
            onClick={() => Swal.fire('Security Logs', 'Redirecting to HIPAA transaction audit vault logs...', 'info')}
            className="text-white hover:underline font-bold text-[12.5px] text-left cursor-pointer outline-none flex items-center gap-1.5 mt-2 z-10 w-fit"
          >
            Access Security Logs
            <ArrowRight size={15} />
          </button>
        </div>

      </div>

    </div>
  );
};

export default MedicalRecords;
