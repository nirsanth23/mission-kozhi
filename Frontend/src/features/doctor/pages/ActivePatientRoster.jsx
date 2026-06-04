import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, 
  TrendingUp, 
  SlidersHorizontal, 
  Plus, 
  Briefcase, 
  Users, 
  ChevronLeft, 
  ChevronRight,
  CheckCircle,
  BarChart2
} from 'lucide-react';
import Swal from 'sweetalert2';

// 28 Patients Mock Dataset for pagination & filter verification
const MOCK_ROSTER_PATIENTS = [
  {
    id: 1,
    patientCode: 'HN12345',
    name: 'Priya Sharma',
    avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
    triageStatus: 'High Risk',
    primaryCondition: 'Hypertension',
    lastInteraction: '15 May 2025 09:45 AM',
    assignedTeam: 'Cardiology Team',
    stability: 78,
    stabilityClass: 'Critical',
    gender: 'Female',
    age: 45
  },
  {
    id: 2,
    patientCode: 'HN12521',
    name: 'Ramesh Patel',
    avatar: 'https://randomuser.me/api/portraits/men/32.jpg',
    triageStatus: 'Medium',
    primaryCondition: 'Type 2 Diabetes',
    lastInteraction: '15 May 2025 08:30 AM',
    assignedTeam: 'Endocrinology',
    stability: 64,
    stabilityClass: 'Monitoring',
    gender: 'Male',
    age: 52
  },
  {
    id: 3,
    patientCode: 'HN12477',
    name: 'Anita Verma',
    avatar: 'https://randomuser.me/api/portraits/women/68.jpg',
    triageStatus: 'Low',
    primaryCondition: 'Asthma',
    lastInteraction: '14 May 2025 04:20 PM',
    assignedTeam: 'Pulmonology',
    stability: 85,
    stabilityClass: 'Stable',
    gender: 'Female',
    age: 29
  },
  {
    id: 4,
    patientCode: 'HN12413',
    name: 'Suresh Nair',
    avatar: 'https://randomuser.me/api/portraits/men/45.jpg',
    triageStatus: 'Medium',
    primaryCondition: 'COPD',
    lastInteraction: '15 May 2025 07:15 AM',
    assignedTeam: 'Pulmonology',
    stability: 62,
    stabilityClass: 'Observation',
    gender: 'Male',
    age: 61
  },
  {
    id: 5,
    patientCode: 'HN12101',
    name: 'Arjun Mehta',
    avatar: 'https://randomuser.me/api/portraits/men/13.jpg',
    triageStatus: 'Medium',
    primaryCondition: 'Type 2 Diabetes',
    lastInteraction: '15 May 2025 11:20 AM',
    assignedTeam: 'Endocrinology',
    stability: 68,
    stabilityClass: 'Monitoring',
    gender: 'Male',
    age: 48
  },
  {
    id: 6,
    patientCode: 'HN12102',
    name: 'Sunita Rao',
    avatar: 'https://randomuser.me/api/portraits/women/24.jpg',
    triageStatus: 'High Risk',
    primaryCondition: 'Hypertension',
    lastInteraction: '15 May 2025 10:45 AM',
    assignedTeam: 'Cardiology Team',
    stability: 76,
    stabilityClass: 'Critical',
    gender: 'Female',
    age: 55
  },
  {
    id: 7,
    patientCode: 'HN12103',
    name: 'Kabir Singh',
    avatar: 'https://randomuser.me/api/portraits/men/25.jpg',
    triageStatus: 'Low',
    primaryCondition: 'Asthma',
    lastInteraction: '15 May 2025 09:15 AM',
    assignedTeam: 'Pulmonology',
    stability: 92,
    stabilityClass: 'Stable',
    gender: 'Male',
    age: 30
  },
  {
    id: 8,
    patientCode: 'HN12104',
    name: 'Neha Gupta',
    avatar: 'https://randomuser.me/api/portraits/women/26.jpg',
    triageStatus: 'Medium',
    primaryCondition: 'COPD',
    lastInteraction: '14 May 2025 05:40 PM',
    assignedTeam: 'Pulmonology',
    stability: 65,
    stabilityClass: 'Observation',
    gender: 'Female',
    age: 63
  }
];

const triageOptions = ['All', 'High Risk', 'Medium', 'Low'];
const conditionOptions = ['All', 'Hypertension', 'Type 2 Diabetes', 'Asthma', 'COPD'];
const teamOptions = ['All', 'Cardiology Team', 'Endocrinology', 'Pulmonology'];

const ActivePatientRoster = () => {
  const navigate = useNavigate();
  
  // State variables for search, filter & pagination
  const [triageFilter, setTriageFilter] = useState('All');
  const [conditionFilter, setConditionFilter] = useState('All');
  const [teamFilter, setTeamFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [showAnalytics, setShowAnalytics] = useState(false);
  
  const itemsPerPage = 4;

  // Filter lists
  const filteredPatients = useMemo(() => {
    return MOCK_ROSTER_PATIENTS.filter(patient => {
      const matchesTriage = triageFilter === 'All' || patient.triageStatus === triageFilter;
      const matchesCondition = conditionFilter === 'All' || patient.primaryCondition === conditionFilter;
      const matchesTeam = teamFilter === 'All' || patient.assignedTeam === teamFilter;
      return matchesTriage && matchesCondition && matchesTeam;
    });
  }, [triageFilter, conditionFilter, teamFilter]);

  // Paginated list
  const paginatedPatients = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPatients.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPatients, currentPage]);

  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage) || 1;

  const handleFilterChange = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Stability progress bar styles - making them thin & compact to match the screenshot
  const getStabilityStyles = (percentage, classification) => {
    const c = classification.toLowerCase();
    if (c === 'critical') {
      return {
        barColor: 'bg-red-500',
        textColor: 'text-red-500',
        label: `${percentage}% - Critical`
      };
    } else if (c === 'monitoring') {
      return {
        barColor: 'bg-[#FFB74D]',
        textColor: 'text-[#D97706]',
        label: `${percentage}% - Monitoring`
      };
    } else if (c === 'observation') {
      return {
        barColor: 'bg-amber-400',
        textColor: 'text-amber-600',
        label: `${percentage}% - Observation`
      };
    } else {
      return {
        barColor: 'bg-green-600',
        textColor: 'text-green-600',
        label: `${percentage}% - Stable`
      };
    }
  };

  // Triage badge styles
  const getTriageBadgeStyle = (status) => {
    const s = status.toLowerCase();
    if (s === 'high risk') {
      return 'bg-red-50 text-red-500 border border-red-100 text-[10.5px] font-bold px-2 py-0.5 rounded';
    } else if (s === 'medium') {
      return 'bg-[#FFFBEB] text-[#D97706] border border-amber-100 text-[10.5px] font-bold px-2 py-0.5 rounded';
    } else {
      return 'bg-green-50 text-green-600 border border-green-100 text-[10.5px] font-bold px-2 py-0.5 rounded';
    }
  };

  const handleActionClick = (patient) => {
    Swal.fire({
      title: patient.name,
      html: `
        <div class="text-left space-y-2 mt-2 text-sm text-gray-700">
          <p><strong>Patient ID:</strong> ${patient.patientCode}</p>
          <p><strong>Condition:</strong> ${patient.primaryCondition}</p>
          <p><strong>Team:</strong> ${patient.assignedTeam}</p>
          <p><strong>Stability:</strong> ${patient.stability}% (${patient.stabilityClass})</p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Start Consultation',
      confirmButtonColor: '#061E8A',
      cancelButtonText: 'Cancel'
    }).then(result => {
      if (result.isConfirmed) {
        navigate(`/doctor/patients`);
      }
    });
  };

  // PDF Export Trigger
  const handleExportPDF = () => {
    Swal.fire({
      title: 'Generating PDF...',
      text: 'Creating report of active patients.',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => { Swal.showLoading(); }
    }).then(() => {
      Swal.fire({
        title: 'Success',
        text: ' Roster list exported successfully.',
        icon: 'success',
        confirmButtonColor: '#061E8A'
      });
    });
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      
      {/* HEADER BLOCK - EXACT CORRESPONDING SIZES */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
            Active Patient Roster
          </h1>
          <p className="text-[13px] text-gray-500 mt-0.5 leading-tight">
            Manage and monitor your active patients across all departments.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[12px] font-bold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors cursor-pointer outline-none"
          >
            <FileText size={15} className="text-[#061E8A]" />
            Export PDF
          </button>
          
          <button 
            onClick={() => setShowAnalytics(!showAnalytics)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-colors shadow-sm cursor-pointer outline-none
              ${showAnalytics 
                ? 'bg-green-600 text-white' 
                : 'bg-[#061E8A] hover:bg-[#061E8A]/90 text-white'}`}
          >
            {showAnalytics ? <CheckCircle size={15} /> : <TrendingUp size={15} />}
            {showAnalytics ? 'Hide Analytics' : 'Analytics'}
          </button>
        </div>
      </div>

      {/* COLLAPSIBLE ANALYTICS PANEL */}
      {showAnalytics && (
        <div className="grid grid-cols-3 gap-4 bg-white border border-gray-200/80 rounded-xl p-4 shadow-sm animate-in slide-in-from-top-3 duration-200">
          <div className="bg-red-50/50 rounded-lg p-3 border border-red-100 flex flex-col justify-between">
            <span className="text-[10px] font-extrabold text-red-500 uppercase tracking-wider">Critical</span>
            <span className="text-2xl font-black text-red-600 mt-1">3 Patients</span>
          </div>
          <div className="bg-amber-50/50 rounded-lg p-3 border border-amber-100 flex flex-col justify-between">
            <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider">Monitoring</span>
            <span className="text-2xl font-black text-amber-600 mt-1">3 Patients</span>
          </div>
          <div className="bg-green-50/50 rounded-lg p-3 border border-green-100 flex flex-col justify-between">
            <span className="text-[10px] font-extrabold text-green-600 uppercase tracking-wider">Stable</span>
            <span className="text-2xl font-black text-green-600 mt-1">2 Patients</span>
          </div>
        </div>
      )}

      {/* FILTER BAR - EXACT PADDING AND COMPACT LAYOUT */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-3 w-full">
          {/* Triage Dropdown */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider pl-0.5">Triage Status</label>
            <select 
              value={triageFilter}
              onChange={(e) => handleFilterChange(setTriageFilter, e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12.5px] text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]/10 cursor-pointer"
            >
              {triageOptions.map(opt => (
                <option key={opt} value={opt}>{opt === 'All' ? 'All Triage Status' : opt}</option>
              ))}
            </select>
          </div>

          {/* Conditions Dropdown */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider pl-0.5">Conditions</label>
            <select 
              value={conditionFilter}
              onChange={(e) => handleFilterChange(setConditionFilter, e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12.5px] text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]/10 cursor-pointer"
            >
              {conditionOptions.map(opt => (
                <option key={opt} value={opt}>{opt === 'All' ? 'All Conditions' : opt}</option>
              ))}
            </select>
          </div>

          {/* Teams Dropdown */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider pl-0.5">Teams</label>
            <select 
              value={teamFilter}
              onChange={(e) => handleFilterChange(setTeamFilter, e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12.5px] text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]/10 cursor-pointer"
            >
              {teamOptions.map(opt => (
                <option key={opt} value={opt}>{opt === 'All' ? 'All Teams' : opt}</option>
              ))}
            </select>
          </div>
        </div>

        <button className="h-[36px] w-[36px] flex items-center justify-center border border-gray-200 rounded-lg text-gray-400 bg-white hover:bg-gray-50 transition-colors shadow-sm shrink-0 self-end cursor-pointer outline-none">
          <SlidersHorizontal size={15} />
        </button>
      </div>

      {/* ROSTER PATIENTS TABLE */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-gray-100 text-gray-500 text-[12px] font-bold tracking-wider">
                <th className="py-3.5 px-5 font-semibold">Patient</th>
                <th className="py-3.5 px-5 font-semibold">Triage Status</th>
                <th className="py-3.5 px-5 font-semibold">Primary Condition</th>
                <th className="py-3.5 px-5 font-semibold">Last Interaction</th>
                <th className="py-3.5 px-5 font-semibold">Assigned Team</th>
                <th className="py-3.5 px-5 font-semibold">Stability</th>
                <th className="py-3.5 px-5 text-center font-semibold">Action</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-50">
              {paginatedPatients.length > 0 ? (
                paginatedPatients.map((patient) => {
                  const stabilityStyles = getStabilityStyles(patient.stability, patient.stabilityClass);
                  return (
                    <tr 
                      key={patient.id} 
                      onClick={() => navigate(`/doctor/roster/${patient.id}`, { state: { patient } })}
                      className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors cursor-pointer"
                    >
                      {/* Patient Details */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <img 
                            src={patient.avatar} 
                            alt={patient.name} 
                            className="w-9 h-9 rounded-full object-cover border border-gray-100"
                          />
                          <div>
                            <div className="font-bold text-gray-900 text-[13.5px] leading-tight">{patient.name}</div>
                            <div className="text-[10.5px] text-gray-400 font-bold mt-0.5">MRN: {patient.patientCode}</div>
                          </div>
                        </div>
                      </td>

                      {/* Triage Badge */}
                      <td className="py-3.5 px-5">
                        <span className={getTriageBadgeStyle(patient.triageStatus)}>
                          {patient.triageStatus}
                        </span>
                      </td>

                      {/* Primary Condition */}
                      <td className="py-3.5 px-5 font-medium text-gray-800 text-[13px]">
                        {patient.primaryCondition}
                      </td>

                      {/* Last Interaction */}
                      <td className="py-3.5 px-5 text-gray-500 text-[12.5px]">
                        {patient.lastInteraction}
                      </td>

                      {/* Assigned Team */}
                      <td className="py-3.5 px-5 font-medium text-gray-700 text-[13px]">
                        {patient.assignedTeam}
                      </td>

                      {/* Stability Index with thin progress bar (h-[4px]) */}
                      <td className="py-3.5 px-5">
                        <div className="w-[110px]">
                          <div className="w-full bg-gray-100 h-1 rounded-full overflow-hidden mb-1">
                            <div 
                              className={`h-full ${stabilityStyles.barColor}`}
                              style={{ width: `${patient.stability}%` }}
                            />
                          </div>
                          <span className={`text-[10px] font-extrabold ${stabilityStyles.textColor}`}>
                            {stabilityStyles.label}
                          </span>
                        </div>
                      </td>

                      {/* Action Plus Button */}
                      <td className="py-3.5 px-5 text-center">
                        <button 
                          onClick={() => handleActionClick(patient)}
                          className="w-7 h-7 rounded-full border border-gray-200 text-gray-400 hover:text-[#061E8A] hover:border-[#061E8A] flex items-center justify-center mx-auto transition-colors outline-none cursor-pointer"
                        >
                          <Plus size={14} strokeWidth={2.5} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400 italic">
                    No active patients match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* COMPACT TABLE FOOTER & PAGINATION */}
        <div className="p-3 border-t border-gray-100 bg-[#FCFCFD] flex items-center justify-between">
          <div className="text-[12.5px] text-gray-400 font-bold">
            Showing {filteredPatients.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredPatients.length)} of {filteredPatients.length} active patients
          </div>

          <div className="flex items-center gap-1.5">
            <button 
              onClick={handlePrevPage}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 text-[12px] font-bold transition-colors outline-none cursor-pointer"
            >
              Previous
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => setCurrentPage(i + 1)}
                className={`w-7 h-7 rounded-lg text-[12px] font-bold transition-colors outline-none cursor-pointer
                  ${currentPage === i + 1 
                    ? 'bg-[#061E8A] text-white shadow-sm' 
                    : 'border border-gray-200 text-gray-600 hover:bg-gray-50 bg-white'}`}
              >
                {i + 1}
              </button>
            ))}

            <button 
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 text-[12px] font-bold transition-colors outline-none cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* COMPACT BOTTOM CARD SECTION (Side-by-side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* ACTION ITEMS CARD */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-1.5">
              <FileText size={16} className="text-[#061E8A]" />
              <h3 className="text-[15px] font-bold text-gray-900 tracking-tight">Action Items</h3>
            </div>
            <button 
              onClick={() => Swal.fire('Action Items', 'Displaying list of all open follow-ups.', 'info')}
              className="text-[11.5px] font-bold text-[#4DA3D4] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {/* Action Item 1: High */}
            <div 
              className="flex items-center justify-between border-l-[3px] border-red-500 bg-[#FBFBFC] rounded-r-xl p-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
              onClick={() => Swal.fire('Lab Follow-up', 'Priya Sharma and Sunita Rao require immediate blood report review.', 'info')}
            >
              <div>
                <h4 className="font-bold text-[13px] text-gray-800">2 patients need lab follow-up</h4>
                <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Priority: High • Due Today</p>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </div>

            {/* Action Item 2: Medium */}
            <div 
              className="flex items-center justify-between border-l-[3px] border-[#FFB74D] bg-[#FBFBFC] rounded-r-xl p-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
              onClick={() => Swal.fire('Imaging Review', '1 pending MRI review is assigned to you on Cardiology round.', 'info')}
            >
              <div>
                <h4 className="font-bold text-[13px] text-gray-800">1 pending imaging review</h4>
                <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Assigned to: Cardiology Ward Round</p>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </div>

            {/* Action Item 3: Low / Blue */}
            <div 
              className="flex items-center justify-between border-l-[3px] border-[#061E8A] bg-[#FBFBFC] rounded-r-xl p-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
              onClick={() => Swal.fire('Discharge Summaries', 'Check-offs required to complete the administrative discharges.', 'info')}
            >
              <div>
                <h4 className="font-bold text-[13px] text-gray-800">3 discharge summaries pending</h4>
                <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Expected completion by 5 PM</p>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </div>

            {/* Action Item 4: Green */}
            <div 
              className="flex items-center justify-between border-l-[3px] border-green-500 bg-[#FBFBFC] rounded-r-xl p-3 hover:bg-gray-50/70 transition-colors cursor-pointer"
              onClick={() => Swal.fire('Care Plan Update', 'Anita Verma has recovered and has stable vitals.', 'info')}
            >
              <div>
                <h4 className="font-bold text-[13px] text-gray-800">1 care plan update required</h4>
                <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Patient: Anita Verma • Stable status</p>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </div>
          </div>
        </div>

        {/* UPCOMING ROUNDS CARD */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-1.5">
              <Users size={16} className="text-[#061E8A]" />
              <h3 className="text-[15px] font-bold text-gray-900 tracking-tight">Upcoming Rounds</h3>
            </div>
            <button 
              onClick={() => Swal.fire('Timetable', 'Showing complete shift schedules.', 'info')}
              className="text-[11.5px] font-bold text-[#4DA3D4] hover:underline cursor-pointer"
            >
              View Schedule
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {/* Cardiology Round */}
            <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-[68px] h-[40px] bg-[#E8F3FA] rounded-xl flex flex-col items-center justify-center shadow-[0_2px_5px_rgba(0,0,0,0.02)] shrink-0">
                  <span className="text-[12px] font-black text-[#061E8A] leading-none">10:00</span>
                  <span className="text-[8px] font-bold text-[#061E8A]/75 uppercase tracking-wider mt-0.5">AM</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13.5px] text-gray-900 leading-tight">Cardiology Ward Round</h4>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Ward 4B • 12 Patients</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <div className="flex -space-x-2 overflow-hidden">
                  <img className="inline-block h-6 w-6 rounded-full ring-2 ring-white" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" alt="Lisa" />
                  <img className="inline-block h-6 w-6 rounded-full ring-2 ring-white" src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" alt="John" />
                  <img className="inline-block h-6 w-6 rounded-full ring-2 ring-white" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" alt="Kelly" />
                </div>
                <span className="flex items-center justify-center text-[9px] font-black text-[#061E8A] bg-blue-50 border border-blue-100 w-6 h-6 rounded-full ml-1 shadow-sm">+2</span>
              </div>
            </div>

            {/* ICU Round */}
            <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-[68px] h-[40px] bg-slate-100 rounded-xl flex flex-col items-center justify-center shadow-[0_2px_5px_rgba(0,0,0,0.02)] shrink-0">
                  <span className="text-[12px] font-bold text-gray-500 leading-none">12:30</span>
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">PM</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13.5px] text-gray-800 leading-tight">ICU Round</h4>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Intensive Care Unit • 4 Patients</p>
                </div>
              </div>
              
              <button 
                onClick={() => Swal.fire('ICU Round Details', 'Staff allocation list is ready.', 'success')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-50 text-gray-400 border border-gray-100 hover:text-[#061E8A] hover:bg-gray-100 hover:border-gray-200 transition-colors shadow-sm outline-none cursor-pointer"
              >
                <Briefcase size={14} />
              </button>
            </div>

            {/* General Ward Round */}
            <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-[68px] h-[40px] bg-slate-100 rounded-xl flex flex-col items-center justify-center shadow-[0_2px_5px_rgba(0,0,0,0.02)] shrink-0">
                  <span className="text-[12px] font-bold text-gray-500 leading-none">03:00</span>
                  <span className="text-[8px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">PM</span>
                </div>
                <div>
                  <h4 className="font-bold text-[13.5px] text-gray-800 leading-tight">General Ward Round</h4>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Main Wing • 18 Patients</p>
                </div>
              </div>
              
              <button 
                onClick={() => Swal.fire('General Round Details', 'Timetable details for General ward.', 'info')}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-50 text-gray-400 border border-gray-100 hover:text-[#061E8A] hover:bg-gray-100 hover:border-gray-200 transition-colors shadow-sm outline-none cursor-pointer"
              >
                <Users size={14} />
              </button>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};

export default ActivePatientRoster;
