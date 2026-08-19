import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Activity,
  Clock,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Download,
  TrendingUp
} from 'lucide-react';
import { formatDoctorDisplayName } from '../utils/doctorName';
import Swal from '../utils/DoctorSwal';
import { generatePagination } from '../../../utils/pagination.jsx';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorRoster } from '../api/inpatientApi';

// 9 Patients Mock Dataset to match Page 1, Page 2 and Page 3 pagination
const MOCK_ROSTER_PATIENTS = [
  {
    id: 1,
    patientCode: '882-192',
    name: 'John Doe',
    avatarInitials: 'JD',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    triageStatus: 'Critical',
    primaryCondition: 'Acute Myocardial Infarction',
    primaryConditionSub: 'Post-Angioplasty Monitoring',
    lastInteraction: '12 mins ago',
    lastInteractionSub: 'Vital Signs Logged',
    doctorName: 'Dr. Sarah Jenkins',
    doctorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Male',
    age: 45,
    stability: 92.8,
    stabilityClass: 'Critical'
  },
  {
    id: 2,
    patientCode: '441-209',
    name: 'Elena Martinez',
    avatarInitials: 'EM',
    avatarBg: 'bg-gray-100 text-gray-650',
    triageStatus: 'Observation',
    primaryCondition: 'Type 1 Diabetes Mellitus',
    primaryConditionSub: 'Hypoglycemic Stabilization',
    lastInteraction: '1 hour ago',
    lastInteractionSub: 'Lab Results Pending',
    doctorName: 'Dr. Michael Chen',
    doctorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Female',
    age: 32,
    stability: 64,
    stabilityClass: 'Observation'
  },
  {
    id: 3,
    patientCode: '312-998',
    name: 'Robert Brown',
    avatarInitials: 'RB',
    avatarBg: 'bg-green-50 text-green-700',
    triageStatus: 'Stable',
    primaryCondition: 'Post-Op Hip Replacement',
    primaryConditionSub: 'Physiotherapy Phase 2',
    lastInteraction: '3 hours ago',
    lastInteractionSub: 'Medication Administered',
    doctorName: 'Dr. Emily Smith',
    doctorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Male',
    age: 68,
    stability: 85,
    stabilityClass: 'Stable'
  },
  {
    id: 4,
    patientCode: '741-213',
    name: 'Priya Sharma',
    avatarInitials: 'PS',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    triageStatus: 'Observation',
    primaryCondition: 'Hypertension Treatment',
    primaryConditionSub: 'Post-Op Monitoring',
    lastInteraction: '4 hours ago',
    lastInteractionSub: 'Vitals Logged',
    doctorName: 'Dr. Sarah Jenkins',
    doctorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Female',
    age: 42,
    stability: 78,
    stabilityClass: 'Observation'
  },
  {
    id: 5,
    patientCode: '915-442',
    name: 'Ramesh Patel',
    avatarInitials: 'RP',
    avatarBg: 'bg-gray-100 text-gray-650',
    triageStatus: 'Stable',
    primaryCondition: 'Appendectomy recovery',
    primaryConditionSub: 'Post-Op Follow-up',
    lastInteraction: '5 hours ago',
    lastInteractionSub: 'Consultation Complete',
    doctorName: 'Dr. Michael Chen',
    doctorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Male',
    age: 55,
    stability: 95,
    stabilityClass: 'Stable'
  },
  {
    id: 6,
    patientCode: '115-882',
    name: 'Anita Verma',
    avatarInitials: 'AV',
    avatarBg: 'bg-green-50 text-green-700',
    triageStatus: 'Stable',
    primaryCondition: 'Asthma Inhalation',
    primaryConditionSub: 'Routine Checkup',
    lastInteraction: '6 hours ago',
    lastInteractionSub: 'Meds Prescribed',
    doctorName: 'Dr. Emily Smith',
    doctorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Female',
    age: 29,
    stability: 88,
    stabilityClass: 'Stable'
  },
  {
    id: 7,
    patientCode: '142-205',
    name: 'Suresh Nair',
    avatarInitials: 'SN',
    avatarBg: 'bg-[#EAF6FF] text-[#061E8A]',
    triageStatus: 'Observation',
    primaryCondition: 'COPD Management',
    primaryConditionSub: 'Oxygen Saturation Check',
    lastInteraction: '7 hours ago',
    lastInteractionSub: 'Home Care Set',
    doctorName: 'Dr. Sarah Jenkins',
    doctorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Male',
    age: 61,
    stability: 68,
    stabilityClass: 'Observation'
  },
  {
    id: 8,
    patientCode: '185-992',
    name: 'Sunita Rao',
    avatarInitials: 'SR',
    avatarBg: 'bg-gray-100 text-gray-650',
    triageStatus: 'Critical',
    primaryCondition: 'Unstable Angina Check',
    primaryConditionSub: 'Cardiac Triage ICU',
    lastInteraction: '8 hours ago',
    lastInteractionSub: 'ECG Logged',
    doctorName: 'Dr. Michael Chen',
    doctorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Female',
    age: 53,
    stability: 91,
    stabilityClass: 'Critical'
  },
  {
    id: 9,
    patientCode: '228-554',
    name: 'Kabir Singh',
    avatarInitials: 'KS',
    avatarBg: 'bg-green-50 text-green-700',
    triageStatus: 'Stable',
    primaryCondition: 'Acute Bronchitis Recovery',
    primaryConditionSub: 'General Follow-up',
    lastInteraction: '9 hours ago',
    lastInteractionSub: 'Symptom Review',
    doctorName: 'Dr. Emily Smith',
    doctorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    gender: 'Male',
    age: 30,
    stability: 94,
    stabilityClass: 'Stable'
  }
];

const ActivePatientRoster = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All Patients');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const [patients, setPatients] = useState([]);
  const [dischargedPatients, setDischargedPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profile = await getDoctorProfile();
        setDoctor(profile);
        const doctorCode = profile?.doctorCode || `D${String(profile?.id || '001').padStart(3, '0')}`;
        const data = await getDoctorRoster(doctorCode);
        setPatients(data?.active || []);
        setDischargedPatients(data?.discharged || []);
      } catch (err) {
        console.error('Failed to load roster:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Filter datasets based on active tab
  const filteredPatients = useMemo(() => {
    if (activeTab === 'Discharged') {
      return dischargedPatients.map(p => ({
        ...p,
        isDischarged: true,
        triageStatus: 'Discharged',
        primaryCondition: p.diagnosis || 'General Observation',
        primaryConditionSub: `Discharged on ${p.dischargeDate || ''}`,
        lastInteraction: p.lastConsultationTime && p.lastConsultationTime !== 'N/A' ? p.lastConsultationTime : (p.dischargeDate || 'Recently'),
        lastInteractionSub: p.lastConsultationDesc || 'Discharge Completed'
      }));
    }
    
    const active = patients.map(p => {
      // Determine triage category based on ward
      let triage = 'Stable';
      if (p.ward?.toLowerCase().includes('icu') || p.ward?.toLowerCase().includes('critical')) {
        triage = 'Critical';
      } else if (p.ward?.toLowerCase().includes('emergency') || p.ward?.toLowerCase().includes('hdu')) {
        triage = 'Observation';
      }
      return {
        ...p,
        triageStatus: triage,
        primaryCondition: p.diagnosis || 'General Observation',
        primaryConditionSub: '',
        lastInteraction: p.lastConsultationTime && p.lastConsultationTime !== 'N/A' ? p.lastConsultationTime : (p.admissionDate || 'Recently'),
        lastInteractionSub: p.lastConsultationDesc || 'Admitted to Ward'
      };
    });

    if (activeTab === 'Critical Care') {
      return active.filter(p => p.triageStatus === 'Critical');
    }
    if (activeTab === 'Post-Op') {
      return active.filter(p => 
        p.diagnosis?.toLowerCase().includes('post-op') || 
        p.diagnosis?.toLowerCase().includes('surgery') ||
        p.diagnosis?.toLowerCase().includes('postoperative')
      );
    }
    return active;
  }, [activeTab, patients, dischargedPatients]);

  // Paginate filtered patients
  const paginatedPatients = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPatients.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPatients, currentPage]);

  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage) || 1;

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  // Triage badge rendering helper
  const renderTriageBadge = (status) => {
    const s = status.toLowerCase();
    if (s === 'critical') {
      return (
        <span className="bg-red-50 text-red-600 border border-red-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          Critical
        </span>
      );
    } else if (s === 'observation') {
      return (
        <span className="bg-[#FFFBEB] text-[#D97706] border border-amber-100 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
          Observation
        </span>
      );
    } else if (s === 'discharged') {
      return (
        <span className="bg-gray-100 text-gray-600 border border-gray-200 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
          Discharged
        </span>
      );
    } else {
      return (
        <span className="bg-green-50 text-green-600 border border-green-150 text-[10px] font-black px-2.5 py-1 rounded-full tracking-wide inline-flex items-center gap-1.5 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
          Stable
        </span>
      );
    }
  };

  const renderLastInteraction = (lastInteraction) => {
    if (!lastInteraction) return { date: 'Recently', time: '' };
    const parts = lastInteraction.split(' ');
    if (parts.length >= 2) {
      return { date: parts[0], time: parts[1] };
    }
    return { date: lastInteraction, time: '' };
  };

  // PDF Export Trigger
  const handleExportPDF = () => {
    Swal.fire({
      title: 'Exporting PDF...',
      text: 'Preparing active patient roster report.',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => { Swal.showLoading(); }
    }).then(() => {
      Swal.fire({
        title: 'Roster Exported',
        text: 'The roster PDF report has been downloaded successfully.',
        icon: 'success',
        confirmButtonColor: '#061E8A'
      });
    });
  };

  // View Analytics Trigger
  const handleViewAnalytics = () => {
    Swal.fire({
      title: 'Active Patient Analytics',
      text: 'Opening live demographics and ward occupancy metrics panel...',
      icon: 'info',
      confirmButtonColor: '#061E8A'
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER BLOCK ================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Active Patients
          </h1>
        </div>
      </div>

      {/* ================= SUMMARY CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Average Stability Card */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Total Active</span>
              <span className="text-[28px] font-extrabold text-gray-900 mt-1 leading-none">{patients.length}</span>
            </div>
            <div className="w-10 h-10 bg-[#EAF6FF] text-[#061E8A] rounded-lg flex items-center justify-center shrink-0 border border-blue-100">
              <Activity size={18} />
            </div>
          </div>
          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-4">
            <div className="bg-[#061E8A] h-full" style={{ width: patients.length > 0 ? '100%' : '0%' }} />
          </div>
        </div>

        {/* Action Items Card */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Discharged Patients</span>
              <span className="text-[28px] font-extrabold text-gray-900 mt-1 leading-none">{dischargedPatients.length}</span>
            </div>
            <div className="w-10 h-10 bg-green-50 text-green-500 rounded-lg flex items-center justify-center shrink-0 border border-green-100 text-lg font-bold">
              ✓
            </div>
          </div>
          <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden mt-4">
            <div className="bg-green-500 h-full" style={{ width: dischargedPatients.length > 0 ? '100%' : '0%' }} />
          </div>
        </div>

        {/* Upcoming Rounds Card */}
        <div className="bg-[#061E8A] rounded-2xl p-5 text-white shadow-md hover:shadow-lg transition-shadow duration-300">
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Responsibility</span>
              <span className="text-[18px] font-extrabold text-white mt-1.5 leading-tight">{doctor?.name || doctor?.fullName || 'Admitting Doctor'}</span>
            </div>
            <div className="w-10 h-10 bg-white/10 text-white rounded-lg flex items-center justify-center shrink-0">
              <Clock size={18} />
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-white/80 text-[11px] font-medium mt-3.5">
            <span>Specialization: {doctor?.specialization || 'General'}</span>
          </div>
        </div>
      </div>

      {/* ================= FILTER & TABS BAR ================= */}
      <div className="bg-white rounded-2xl border border-gray-200 p-3 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 bg-gray-50 border border-gray-150 rounded-xl p-1 shrink-0">
          {['All Patients', 'Critical Care', 'Post-Op', 'Discharged'].map((tab) => {
            const isActive = activeTab === tab;
            let count = 0;
            if (tab === 'All Patients') count = patients.length;
            else if (tab === 'Critical Care') count = patients.filter(p => p.ward?.toLowerCase().includes('icu') || p.ward?.toLowerCase().includes('critical')).length;
            else if (tab === 'Post-Op') count = patients.filter(p => p.diagnosis?.toLowerCase().includes('post-op') || p.diagnosis?.toLowerCase().includes('surgery')).length;
            else if (tab === 'Discharged') count = dischargedPatients.length;

            return (
              <button
                key={tab}
                onClick={() => handleTabClick(tab)}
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
        <button className="h-[36px] w-[36px] flex items-center justify-center border border-gray-200 rounded-lg text-gray-400 bg-white hover:bg-gray-50 transition-colors shadow-xs shrink-0 cursor-pointer outline-none">
          <SlidersHorizontal size={15} />
        </button>
      </div>

      {/* ================= ROSTER TABLE ================= */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-12 text-gray-400 italic">
              Loading active patients list...
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 font-semibold">Patient Identity</th>
                  <th className="py-4 px-6 font-semibold">Status</th>
                  <th className="py-4 px-6 font-semibold">Primary Condition</th>
                  <th className="py-4 px-6 font-semibold">Location</th>
                  <th className="py-4 px-6 font-semibold">Doctor Incharge</th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-gray-100">
                {paginatedPatients.length > 0 ? (
                  paginatedPatients.map((patient) => (
                    <tr 
                      key={patient.id} 
                      onClick={() => navigate(`/doctor/patients/${patient.patientId}`)}
                      className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors cursor-pointer"
                    >
                      {/* Patient Details */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 bg-[#EAF6FF] text-[#061E8A]">
                            {getInitials(patient.patientName)}
                          </div>
                          <div>
                            <div className="font-extrabold text-gray-900 text-[13.5px] leading-tight">{patient.patientName}</div>
                            <div className="text-[11px] text-gray-400 font-medium mt-0.5">ID: #{patient.patientId}</div>
                          </div>
                        </div>
                      </td>

                      {/* Triage Badge */}
                      <td className="py-4 px-6">
                        {renderTriageBadge(patient.triageStatus)}
                      </td>

                      {/* Primary Condition */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-gray-900 text-[13.5px] leading-tight">{patient.primaryCondition}</div>
                        <div className="text-[11px] text-gray-400 font-medium mt-0.5">{patient.primaryConditionSub}</div>
                      </td>

                      {/* Location */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-gray-900 text-[13.5px] leading-tight">
                          {patient.ward || 'General Ward'}
                        </div>
                        <div className="text-gray-500 text-[11.5px] mt-0.5 font-semibold">
                          Room: {patient.bed || 'Unassigned'}
                        </div>
                      </td>

                      {/* Assigned Team / Doctor */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium text-gray-700 text-[13px]">{formatDoctorDisplayName(patient.doctorName || doctor?.fullName || 'Admitting Doctor')}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-12 text-gray-400 italic">
                      No patients match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* ================= TABLE FOOTER & PAGINATION ================= */}
        <div className="p-4 border-t border-gray-150 bg-[#FCFCFD] flex items-center justify-between">
          <div className="text-[12.5px] text-gray-400 font-bold">
            Showing {filteredPatients.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredPatients.length)} of {filteredPatients.length} patients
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
  );
};

export default ActivePatientRoster;

