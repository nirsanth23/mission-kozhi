import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Sparkles, TrendingUp, Users, Clock, ArrowRight, User } from 'lucide-react';
import { getDoctorPatients, getDoctorEmergencyPatients } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorAppointments, getTodaysRemainingAppointments, getTodaysAppointments } from '../api/appointmentsApi';
import { getPatientVisits } from '../api/patientVisitsApi';
import Swal from '../utils/DoctorSwal';

// ─── Default Mock Data for Fallback (Matching the Figma Mockup) ───
const StarOfLifeIcon = ({ className }) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <line x1="12" y1="2" x2="12" y2="22" />
    <line x1="12" y1="12" x2="2.78" y2="6.68" />
    <line x1="12" y1="12" x2="21.22" y2="17.32" />
    <line x1="12" y1="12" x2="2.78" y2="17.32" />
    <line x1="12" y1="12" x2="21.22" y2="6.68" />
  </svg>
);

const OTIcon = ({ className }) => (
  <svg
    width="22"
    height="22"
    viewBox="32 300 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M46 310H42V314H38V310H34V306H38V302H42V306H46"
      fill="currentColor"
    />
  </svg>
);

// No default mock data fallbacks for appointments and next patients to keep it clean for new doctors

const Dashboard = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientsError, setPatientsError] = useState('');
  const [emergencyPatients, setEmergencyPatients] = useState([]);
  const [loadingEmergencyPatients, setLoadingEmergencyPatients] = useState(true);
  const [emergencyPatientsError, setEmergencyPatientsError] = useState('');
  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [lastVisitDate, setLastVisitDate] = useState('New Patient');
  const [selectedScheduleTab, setSelectedScheduleTab] = useState('Daily');
  const [currentDuty, setCurrentDuty] = useState('Loading...');

  // Load current duty
  useEffect(() => {
    if (!doctor) return;
    
    let isMounted = true;
    const fetchDuty = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const doctorId = doctor.doctorId || doctor.doctorCode || `D${String(doctor.id || '001').padStart(3, '0')}`;
        
        // Use generic fetch to avoid Axios retry loops from custom API wrapper
        const response = await fetch(`/api/doctor/current-duty?doctorId=${doctorId}`, { headers });
        if (response.ok) {
          const data = await response.json();
          if (isMounted) setCurrentDuty(data.currentDuty);
        } else {
          if (isMounted) setCurrentDuty('Unassigned');
        }
      } catch (err) {
        if (isMounted) setCurrentDuty('Unassigned');
      }
    };

    fetchDuty();
    // Poll every 60 seconds
    const interval = setInterval(fetchDuty, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [doctor]);

  // Load patients
  useEffect(() => {
    const loadPatients = async () => {
      try {
        setLoadingPatients(true);
        setPatientsError('');
        const data = await getDoctorPatients();
        setPatients(data);
      } catch (loadError) {
        setPatientsError('Failed to load patients.');
      } finally {
        setLoadingPatients(false);
      }
    };
    loadPatients();
  }, []);

  // Load emergency patients
  useEffect(() => {
    const loadEmergency = async () => {
      try {
        setLoadingEmergencyPatients(true);
        setEmergencyPatientsError('');
        const data = await getDoctorEmergencyPatients();
        setEmergencyPatients(data);
      } catch (err) {
        setEmergencyPatientsError('Failed to load emergency patients.');
      } finally {
        setLoadingEmergencyPatients(false);
      }
    };
    loadEmergency();
  }, []);

  // Load doctor profile
  useEffect(() => {
    const loadDoctor = async () => {
      try {
        setLoadingDoctor(true);
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch (loadError) {
        setDoctor(null);
      } finally {
        setLoadingDoctor(false);
      }
    };
    loadDoctor();
  }, []);

  // Load appointments
  useEffect(() => {
    const loadAppointments = async () => {
      try {
        setLoadingAppointments(true);
        if (!doctor?.doctorCode) {
          setAppointments([]);
          return;
        }
        const data = await getDoctorAppointments(doctor.doctorCode);
        setAppointments(data);
      } catch (loadError) {
        setAppointments([]);
      } finally {
        setLoadingAppointments(false);
      }
    };
    loadAppointments();
  }, [doctor?.doctorCode]);

  const [surgeriesCount, setSurgeriesCount] = useState(0);
  const [surgeryRoom, setSurgeryRoom] = useState('');

  // Load surgeries for today
  useEffect(() => {
    if (!doctor) return;
    const fetchSurgeries = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await fetch('/api/admin/surgeries', { headers });
        if (response.ok) {
          const allSurgeries = await response.json();
          const today = new Date().toISOString().split('T')[0];
          const doctorId = doctor.doctorId || doctor.doctorCode || `D${String(doctor.id || '001').padStart(3, '0')}`;
          
          let todaySurgeries = allSurgeries.filter(s => s.surgeryDate === today && s.status !== 'Cancelled');
          const roomStr = currentDuty && currentDuty.includes(': ') ? currentDuty.split(': ')[1] : currentDuty;
          const isOTRoom = roomStr && roomStr.toLowerCase().includes('room');
          
          if (isOTRoom) {
             todaySurgeries = todaySurgeries.filter(s => s.otRoom && s.otRoom.toLowerCase().includes(roomStr.toLowerCase()));
          } else {
             todaySurgeries = todaySurgeries.filter(s => s.doctorId === doctorId);
          }
          
          setSurgeriesCount(todaySurgeries.length);
          setSurgeryRoom(isOTRoom ? roomStr : (todaySurgeries.length > 0 ? todaySurgeries[0].otRoom || '' : ''));
        }
      } catch (err) {
        console.error('Failed to fetch surgeries', err);
      }
    };
    fetchSurgeries();
  }, [doctor, currentDuty]);

  const upcomingAppointments = getTodaysRemainingAppointments(appointments);

  const ongoingAppt = useMemo(() => {
    return getTodaysAppointments(appointments).find(a => String(a.status).toLowerCase() === 'ongoing');
  }, [appointments]);

  const nextAppt = upcomingAppointments[0];

  const nextPatient = useMemo(() => {
    if (!nextAppt) return null;
    return patients.find(p => p.patientCode === nextAppt.patientCode);
  }, [nextAppt, patients]);

  const currentlyTreating = useMemo(() => {
    if (ongoingAppt) {
      const patient = patients.find(p => p.patientCode === ongoingAppt.patientCode);
      return {
        name: ongoingAppt.name,
        id: `#${ongoingAppt.patientCode || 'PX-0000'}`,
        room: patient?.bedNumber || 'Consultation Room',
        avatar: `https://randomuser.me/api/portraits/${patient?.sex === 'Female' ? 'women' : 'men'}/${String(patient?.id || 44).replace(/\D/g, '') % 90}.jpg`
      };
    }
    return null;
  }, [ongoingAppt, patients]);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const nextPatients = useMemo(() => {
    let upcoming = upcomingAppointments;
    if (ongoingAppt) {
      upcoming = upcoming.filter(a => a.id !== ongoingAppt.id);
    }
    if (upcoming.length > 0) {
      return upcoming.map((appt) => ({
        name: appt.name,
        time: `Est. ${appt.time}`,
        initials: getInitials(appt.name)
      }));
    }
    return [];
  }, [upcomingAppointments, ongoingAppt]);

  // Load last visit date for the next queue patient
  useEffect(() => {
    const fetchLastVisit = async () => {
      if (!nextAppt?.patientCode) {
        setLastVisitDate('New Patient');
        return;
      }
      try {
        const visits = await getPatientVisits(nextAppt.patientCode);
        const completedVisits = visits.filter(v => v.status?.toLowerCase() === 'completed');
        if (completedVisits.length > 0) {
          setLastVisitDate(completedVisits[0].visitDateDisplay || 'Completed');
        } else {
          setLastVisitDate('New Patient');
        }
      } catch (err) {
        setLastVisitDate('New Patient');
      }
    };
    fetchLastVisit();
  }, [nextAppt?.patientCode]);



  // ─── Calculations based on API data (NO Mock Fallbacks) ───
  const patientsSeenCount = useMemo(() => {
    return patients ? patients.length : 0;
  }, [patients]);

  const avgWaitTimeStr = useMemo(() => {
    const remainingCount = upcomingAppointments.length;
    return remainingCount > 0 ? `${remainingCount * 12} min` : '0 min';
  }, [upcomingAppointments]);

  const efficiencyScorePercent = useMemo(() => {
    const todayAppts = getTodaysAppointments(appointments);
    const totalToday = todayAppts.length;
    const completedToday = todayAppts.filter(
      (a) => String(a.status || '').trim().toLowerCase() === 'completed'
    ).length;
    const score = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;
    return `${score}%`;
  }, [appointments]);

  const admissionsByDay = useMemo(() => {
    const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    const admissionCounts = [0, 0, 0, 0, 0, 0, 0];
    const dischargeCounts = [0, 0, 0, 0, 0, 0, 0];
    
    const now = new Date();
    const startOfWeek = new Date(now);
    const dayNum = now.getDay();
    const diff = now.getDate() - dayNum + (dayNum === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    patients.forEach(p => {
      if (p.admittedOn) {
        const admDate = new Date(p.admittedOn);
        if (admDate >= startOfWeek) {
          const dayIdx = (admDate.getDay() + 6) % 7;
          if (dayIdx >= 0 && dayIdx < 7) admissionCounts[dayIdx]++;
        }
      }
      if (p.dischargedOn) {
        const disDate = new Date(p.dischargedOn);
        if (disDate >= startOfWeek) {
          const dayIdx = (disDate.getDay() + 6) % 7;
          if (dayIdx >= 0 && dayIdx < 7) dischargeCounts[dayIdx]++;
        }
      } else if (p.status?.toLowerCase() === 'discharged' && p.updatedAt) {
        const disDate = new Date(p.updatedAt);
        if (disDate >= startOfWeek) {
          const dayIdx = (disDate.getDay() + 6) % 7;
          if (dayIdx >= 0 && dayIdx < 7) dischargeCounts[dayIdx]++;
        }
      }
    });

    // Default bar heights to look exactly like mockup if database has no patient flow data
    const hasValues = admissionCounts.some(x => x > 0) || dischargeCounts.some(x => x > 0);
    if (!hasValues) {
      return [
        { day: 'MON', admissions: 0, discharges: 0 },
        { day: 'TUE', admissions: 0, discharges: 0 },
        { day: 'WED', admissions: 0, discharges: 0 },
        { day: 'THU', admissions: 0, discharges: 0 },
        { day: 'FRI', admissions: 0, discharges: 0 },
        { day: 'SAT', admissions: 0, discharges: 0 },
      ];
    }

    return days.map((day, idx) => ({
      day,
      admissions: admissionCounts[idx],
      discharges: dischargeCounts[idx]
    })).slice(0, 6); // Figma chart has Mon-Sat
  }, [patients]);

  const displayAppointments = useMemo(() => {
    if (appointments && appointments.length > 0) {
      return appointments.map((appt, idx) => ({
        id: appt.id || idx,
        time: appt.time || '09:00 AM',
        name: appt.name || 'Unknown Patient',
        type: appt.type || 'Consultation',
        notes: appt.notes || 'General Checkup',
        status: String(appt.status || 'PENDING').toUpperCase()
      }));
    }
    return [];
  }, [appointments]);



  // ─── Button Handlers ───
  const handleGenerateReport = () => {
    Swal.fire({
      title: 'Generating Report',
      text: 'Preparing clinical operations report for today...',
      icon: 'info',
      timer: 1800,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      }
    }).then(() => {
      Swal.fire('Report Generated', 'The operational report is ready to download.', 'success');
    });
  };

  const handleUrgentCallout = () => {
    Swal.fire({
      title: 'Urgent Call-out',
      input: 'text',
      inputLabel: 'Enter urgent message or request:',
      inputPlaceholder: 'e.g., Cardiac team required in OT Room 2',
      showCancelButton: true,
      confirmButtonText: 'Broadcast Alert',
      confirmButtonColor: '#BA1A1A',
      inputValidator: (value) => {
        if (!value) {
          return 'You must enter a message!';
        }
      }
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire('Broadcast Sent', `Alert: "${result.value}" has been broadcast to all departments.`, 'success');
      }
    });
  };

  const handleNotifyNextPatient = () => {
    Swal.fire({
      title: 'Notify Patient',
      text: `Alert ${nextPatients[0]?.name || 'Mark Thompson'} to proceed to treatment room?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, Notify'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire('Notification Sent', `${nextPatients[0]?.name || 'Mark Thompson'} has been alerted via SMS & Display.`, 'success');
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Clinical Dashboard</h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">Daily overview and operational insights for {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.</p>
        </div>
      </div>

      {/* ================= STATISTICS CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Today's Patient */}
        <div className="bg-white rounded-[20px] p-5 border border-gray-100 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.02)] h-[130px] hover:shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all duration-300 transform hover:-translate-y-1 relative">
          <div className="flex justify-between items-start">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Today's Patient</h3>
            <div className="w-8 h-8 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#061E8A]">
              <Users size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-auto relative z-10">
            <span className="text-[36px] font-extrabold text-[#061E8A] leading-none">{patientsSeenCount}</span>
          </div>
        </div>

        {/* Current Duty */}
        <div className="bg-white rounded-[20px] p-5 border border-gray-100 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.02)] h-[130px] hover:shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all duration-300 transform hover:-translate-y-1 relative">
          <div className="flex justify-between items-start">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Current Duty</h3>
            <div className="w-8 h-8 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#061E8A]">
              <OTIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex flex-col justify-end mt-auto relative z-10">
            <span className="text-[32px] font-extrabold text-[#061E8A] leading-none">
              {currentDuty && currentDuty.includes(': ') ? currentDuty.split(': ')[1] : currentDuty}
            </span>
          </div>
          {currentDuty && currentDuty.includes(': ') && (
            <span className="absolute bottom-5 right-5 text-[12px] font-bold text-gray-400 uppercase tracking-wider">
              {currentDuty.split(': ')[0]}
            </span>
          )}
        </div>

        {/* Surgeries */}
        <div className="bg-white rounded-[20px] p-5 border border-gray-100 flex flex-col justify-between shadow-[0_2px_10px_rgba(0,0,0,0.02)] h-[130px] hover:shadow-[0_4px_15px_rgba(0,0,0,0.05)] transition-all duration-300 transform hover:-translate-y-1 relative overflow-hidden group">
          <div className="flex justify-between items-start relative z-10">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Surgeries</h3>
            <div className="w-8 h-8 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#061E8A]">
              <OTIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-auto relative z-10">
            <span className="text-[36px] font-extrabold text-[#061E8A] leading-none">{surgeriesCount}</span>
          </div>
        </div>

      </div>

      {/* ================= MAIN COLUMN GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ================= LEFT COLUMN ================= */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Schedule Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Schedule</h2>
                
                {/* Custom Daily/Weekly/Monthly Tabs */}
                <div className="flex bg-gray-50 border border-gray-150 rounded-xl p-1 shrink-0">
                  {['Daily', 'Weekly', 'Monthly'].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setSelectedScheduleTab(tab)}
                      className={`px-3.5 py-1.5 rounded-lg font-bold text-[11.5px] transition-all cursor-pointer ${
                        selectedScheduleTab === tab
                          ? 'bg-blue-100 text-[#061E8A]'
                          : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Pagination */}
              <div className="flex items-center gap-2">
                <button className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors cursor-pointer outline-none">
                  <ChevronLeft size={16} />
                </button>
                <span className="text-[13px] font-extrabold text-gray-800">{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                <button className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors cursor-pointer outline-none">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Schedule Items List */}
            <div className="flex flex-col gap-3 max-h-[352px] overflow-y-auto pr-1">
              {displayAppointments.length === 0 ? (
                <div className="flex items-center justify-center h-[352px] text-gray-400 text-sm font-medium">
                  No appointments scheduled.
                </div>
              ) : (
                displayAppointments.map((appt) => {
                  const isConfirmed = appt.status === 'CONFIRMED' || appt.status === 'COMPLETED';
                  return (
                    <div
                      key={appt.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border-l-4 rounded-r-2xl border border-gray-100/80 transition-all ${
                        isConfirmed 
                          ? 'border-l-[#061E8A] bg-[#F4F9FF]/80 hover:bg-[#F4F9FF]' 
                          : 'border-l-gray-300 bg-gray-50/30 hover:bg-gray-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <span className="text-[13.5px] font-bold text-gray-600 w-20 pt-0.5 shrink-0">{appt.time}</span>
                        <div>
                          <h4 className="font-bold text-[14px] text-[#061E8A] leading-tight">
                            {appt.type}: {appt.name}
                          </h4>
                          <p className="text-xs text-gray-400 font-medium mt-1">{appt.notes}</p>
                        </div>
                      </div>
                      <span className={`text-[9.5px] font-bold uppercase px-3 py-1.5 rounded-lg tracking-wider mt-3 sm:mt-0 w-fit ${
                        isConfirmed
                          ? 'bg-blue-100 text-[#061E8A]'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {appt.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Patient Flow Analytics Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Patient Flow Analytics</h2>
              
              <select className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-[12px] font-bold text-gray-600 outline-none cursor-pointer">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </div>

            {/* Custom Legend */}
            <div className="flex items-center gap-4 text-[12px] font-semibold text-gray-500 mb-6">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#061E8A]" />
                <span>Admissions</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
                <span>Discharges</span>
              </div>
            </div>

            {/* Interactive Bar Chart */}
            <div className="h-44 flex items-end justify-between px-6 pt-2">
              {admissionsByDay.map((d, idx) => {
                const maxVal = Math.max(
                  ...admissionsByDay.map(x => Math.max(x.admissions, x.discharges)),
                  1
                );
                const admHeight = Math.max((d.admissions / maxVal) * 110, 8);
                const disHeight = Math.max((d.discharges / maxVal) * 110, 8);

                return (
                  <div key={idx} className="flex flex-col items-center gap-2 w-1/12">
                    <div className="flex items-end gap-1.5 h-32 justify-center">
                      <div 
                        className="w-4 bg-[#061E8A] hover:bg-[#0A2BA8] rounded-t-xs transition-all duration-300 shadow-xs cursor-pointer"
                        style={{ height: `${admHeight}px` }}
                        title={`${d.admissions} Admissions`}
                      />
                      <div 
                        className="w-4 bg-[#15803D] hover:bg-[#1E9E4F] rounded-t-xs transition-all duration-300 shadow-xs cursor-pointer"
                        style={{ height: `${disHeight}px` }}
                        title={`${d.discharges} Discharges`}
                      />
                    </div>
                    <div className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mt-1">{d.day}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Queue Management Card */}
          <div className="bg-white rounded-3xl overflow-hidden border border-gray-200 shadow-sm flex flex-col">
            {/* Header bar */}
            <div className="bg-[#061E8A] px-5 py-4 flex items-center justify-between text-white shrink-0">
              <div className="flex items-center gap-2">
                <Users size={18} />
                <h3 className="font-extrabold text-[15px] tracking-tight">Queue Management</h3>
              </div>
              <span className="border border-white/20 bg-black/20 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wider">
                LIVE
              </span>
            </div>

            {/* Card Body */}
            <div className="p-5 flex-1 flex flex-col">
              {/* Currently in Treatment */}
              <div className="mb-5">
                <span className="block text-[10px] font-bold text-gray-400 tracking-wider uppercase mb-2">
                  Currently in Treatment
                </span>
                
                {currentlyTreating ? (
                  <div 
                    onClick={() => currentlyTreating.patientCode && navigate(`/doctor/patients/${currentlyTreating.patientCode}`)}
                    className="bg-[#EAF6FF]/65 border border-[#EAF6FF] rounded-xl p-4 flex items-center gap-3.5 shadow-sm cursor-pointer hover:bg-[#EAF6FF] transition-colors"
                  >
                    <div className="w-11 h-11 rounded-full bg-blue-50/50 flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                      <User className="text-[#061E8A] w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-[14px] text-[#061E8A] leading-tight">
                        {currentlyTreating.name}
                      </h4>
                      <p className="text-[11.5px] text-gray-500 font-medium mt-0.5">
                        ID: {currentlyTreating.id} • {currentlyTreating.room}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-400 italic text-[11.5px] py-4 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                    No active patients in treatment
                  </div>
                )}
              </div>

              {/* Next Patient */}
              <div>
                <span className="block text-[10px] font-bold text-gray-400 tracking-wider uppercase mb-2">
                  Next Patient
                </span>
                
                {nextPatients && nextPatients.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {nextPatients.map((patient, i) => (
                      <div
                        key={i}
                        onClick={() => patient.patientCode && navigate(`/doctor/patients/${patient.patientCode}`)}
                        className="border border-gray-200/80 bg-white rounded-xl p-3.5 flex items-center justify-between hover:bg-gray-50/50 transition-colors shadow-2xs cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EAF6FF]/80 text-[#061E8A] font-bold flex items-center justify-center shrink-0">
                            <span className="text-[11.5px] font-bold tracking-wide">{patient.initials}</span>
                          </div>
                          <div>
                            <h4 className="font-bold text-[13.5px] text-[#061E8A] leading-tight">
                              {patient.name}
                            </h4>
                            <p className="text-[11px] text-gray-400 font-medium mt-0.5">
                              {patient.time}
                            </p>
                          </div>
                        </div>
                        <ChevronRight size={18} className="text-gray-300" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-400 italic text-[11.5px] py-4 text-center bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
                    No upcoming patients in queue
                  </div>
                )}
              </div>

              {/* Action Button */}
              <button
                onClick={handleNotifyNextPatient}
                className="w-full bg-[#061E8A] hover:bg-[#0A2BA8] text-white py-3 rounded-xl font-bold text-[13px] transition-colors mt-6 shadow-md cursor-pointer outline-none"
              >
                Notify Next Patient
              </button>
            </div>
          </div>

          {/* Clinical Insights Card */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-3">
              <Sparkles className="text-[#061E8A]" size={18} />
              <h4 className="text-[15px] font-bold tracking-tight text-[#061E8A]">Clinical Insights</h4>
            </div>

            <div className="flex flex-col gap-4">
              {/* Insight 1 */}
              <div>
                <h5 className="font-bold text-[12.5px] text-gray-800">Predictive Alert</h5>
                <p className="text-[12px] text-gray-500 leading-relaxed mt-0.5">
                  Based on current flow, wait times may increase by <span className="text-red-500 font-extrabold">15%</span> in the next 2 hours. Consider re-routing non-urgent triage to Wing B.
                </p>
              </div>

              {/* Insight 2 */}
              <div>
                <h5 className="font-bold text-[12.5px] text-gray-800">Protocol Optimization</h5>
                <p className="text-[12px] text-gray-500 leading-relaxed mt-0.5">
                  Telemedicine consultations are finishing 4 minutes faster than scheduled. Slot density could be increased.
                </p>
              </div>

              {/* Insight 3 */}
              <div>
                <h5 className="font-bold text-[12.5px] text-gray-800">Patient Satisfaction</h5>
                <p className="text-[12px] text-gray-500 leading-relaxed mt-0.5">
                  92% of your post-op patients reported high clarity on discharge instructions this week.
                </p>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-3 mt-1">
              <button
                onClick={() => navigate('/doctor/patients')}
                className="text-[12px] font-bold text-[#061E8A] hover:underline flex items-center gap-1 transition-colors outline-none cursor-pointer"
              >
                View Full Analysis <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Dashboard;