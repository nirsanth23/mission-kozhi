import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, Calendar as CalendarIcon, MoreVertical, XCircle, RotateCcw, ChevronLeft, ChevronRight, Clock, CheckCircle } from 'lucide-react';
import { getAppointmentsForDate, getDoctorAppointments, getTodaysRemainingAppointments, getTodaysAppointments, updateDoctorAppointment, updateOpdAppointmentStatus } from '../api/appointmentsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { createConsultationVisit } from '../api/patientVisitsApi';
import Swal from '../utils/DoctorSwal';

// Displays the daily schedule and allows the doctor to start, complete, or cancel patient sessions.

// ==========================================
// SIDEBAR CALENDAR WIDGET
// ==========================================
const CalendarWidget = ({ selectedDate, setSelectedDate }) => {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState(
    new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const isViewingCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();

  const changeMonth = (offset) => {
    const next = new Date(year, month + offset, 1);
    setCurrentDate(next);
  };

  const handlePrevMonth = () => changeMonth(-1);
  const handleNextMonth = () => changeMonth(1);

  const handleToday = () => {
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today);
  };

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => (
    <div key={`blank-${i}`} className="w-8 h-8"></div>
  ));

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const isSelected = 
      day === selectedDate.getDate() &&
      month === selectedDate.getMonth() &&
      year === selectedDate.getFullYear();
    const isToday =
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear();

    return (
      <button
        key={day}
        type="button"
        onClick={() => setSelectedDate(new Date(year, month, day))}
        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-200 outline-none
          ${isSelected ? 'bg-[#061E8A] text-white font-bold' : 
            isToday ? 'text-[#4DA3D4] font-bold border border-[#4DA3D4]' : 
            'text-gray-800 hover:bg-gray-100'}`}
      >
        {day}
      </button>
    );
  });

  return (
    <div className="bg-white rounded-[1.5rem] p-5 shadow flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 px-1">
        <button type="button" className="flex items-center gap-1 hover:opacity-80 transition-opacity outline-none bg-transparent">
          <h3 className="text-[14px] font-bold text-gray-900">{monthNames[month]} {year}</h3>
          <ChevronRight size={14} className="text-[#4DA3D4]" strokeWidth={3} />
        </button>
        <div className="flex gap-3">
          <button
            onClick={handleToday}
            type="button"
            className="text-[11px] font-semibold text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none bg-transparent"
            disabled={isViewingCurrentMonth && selectedDate.getDate() === today.getDate()}
          >
            Today
          </button>
          <button onClick={handlePrevMonth} type="button" className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none bg-transparent">
            <ChevronLeft size={18} strokeWidth={3} />
          </button>
          <button onClick={handleNextMonth} type="button" className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none bg-transparent">
            <ChevronRight size={18} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="w-full flex-1">
        <div className="grid grid-cols-7 mb-2 text-center">
          {daysOfWeek.map((day) => (
            <div key={day} className="text-[9px] font-bold text-gray-400 tracking-wider">{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 place-items-center">
          {blanks}
          {days}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// WALK-IN MAIN COMPONENT
// ==========================================
const WalkIn = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const getInitialSelectedDate = () => {
    try {
      const params = new URLSearchParams(location.search);
      const dateParam = params.get('date');
      if (dateParam) {
        const parsed = new Date(`${dateParam}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) return parsed;
      }
    } catch (e) {
      // ignore
    }
    return new Date();
  };

  const [today, setToday] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(getInitialSelectedDate);

  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [doctorCode, setDoctorCode] = useState('');
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [currentDuty, setCurrentDuty] = useState('');

  // Time slot form states
  const [consultationDuration, setConsultationDuration] = useState('30 Minutes');
  const [gapBetweenSlots, setGapBetweenSlots] = useState('5 Minutes');
  const [maxDailyLimit, setMaxDailyLimit] = useState(24);
  const [showFormAlert, setShowFormAlert] = useState(false);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1
    );
    const timeoutMs = nextMidnight.getTime() - now.getTime();
    const timer = setTimeout(() => setToday(new Date()), timeoutMs);
    return () => clearTimeout(timer);
  }, [today]);

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        setLoadingDoctor(true);
        const data = await getDoctorProfile();
        const id = data?.doctorId || data?.doctorCode || `D${String(data?.id || '001').padStart(3, '0')}`;
        setDoctorCode(id);
      } catch (loadError) {
        setDoctorCode('');
      } finally {
        setLoadingDoctor(false);
      }
    };

    loadDoctor();
  }, []);

  useEffect(() => {
    if (!doctorCode) return;
    const fetchDuty = async () => {
      try {
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        const response = await fetch(`/api/doctor/current-duty?doctorId=${doctorCode}`, { headers });
        if (response.ok) {
          const data = await response.json();
          setCurrentDuty(data.currentDuty);
        }
      } catch (err) {}
    };
    fetchDuty();
  }, [doctorCode]);

  useEffect(() => {
    if (loadingDoctor) return;

    const loadAppointments = async () => {
      try {
        setLoadingAppointments(true);
        setAppointmentsError('');
        const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
        const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
        
        const response = await fetch('/api/receptionist/opd-appointments', { headers });
        if (response.ok) {
          const data = await response.json();
          const today = new Date().toISOString().split('T')[0];
          const roomStr = currentDuty && currentDuty.includes(': ') ? currentDuty.split(': ')[1].trim().toLowerCase() : (currentDuty || '').trim().toLowerCase();
          const filteredData = data.filter(app => {
            const appRoom = (app.roomNo || '').trim().toLowerCase();
            return (appRoom.includes(roomStr) || roomStr.includes(appRoom)) && app.date === today;
          });
          
          const mapped = filteredData.map(app => ({
            id: app.id,
            patientId: app.patientId,
            name: app.patientName,
            patientName: app.patientName,
            appointmentDate: app.date,
            appointmentTime: app.roomNo,
            time: `Queue No: ${app.appointmentNo}`,
            queueNo: parseInt(app.appointmentNo, 10) || 0,
            status: app.status || (app.paymentStatus === 'Paid' ? 'Scheduled' : 'Pending'),
            type: 'Walk-in'
          }));
          setAppointments(mapped);
        } else {
          setAppointments([]);
        }
      } catch (loadError) {
        setAppointments([]);
        setAppointmentsError('Failed to load outpatients.');
      } finally {
        setLoadingAppointments(false);
      }
    };

    loadAppointments();
  }, [doctorCode, loadingDoctor, currentDuty]);

  // keep selected date in URL query param
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const dateString = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
      if (params.get('date') !== dateString) {
        params.set('date', dateString);
        navigate(`${location.pathname}?${params.toString()}`, { replace: true });
      }
    } catch (e) {
      // ignore
    }
  }, [selectedDate, location.pathname, navigate]);

  // listen to URL parameters changes
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const dateParam = params.get('date');
      if (dateParam) {
        const parsed = new Date(`${dateParam}T00:00:00`);
        if (!Number.isNaN(parsed.getTime()) && parsed.getTime() !== selectedDate.getTime()) {
          setSelectedDate(parsed);
        }
      }
    } catch (e) {
      // ignore
    }
  }, [location.search]);

  const isSelectedDateToday =
    selectedDate.getFullYear() === today.getFullYear() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getDate() === today.getDate();

  const selectedDateAppointments = useMemo(
    () => getAppointmentsForDate(appointments, selectedDate),
    [appointments, selectedDate]
  );

  const sortedAppointments = useMemo(
    () => [...selectedDateAppointments].sort((left, right) => {
      return (left?.queueNo || 0) - (right?.queueNo || 0);
    }),
    [selectedDateAppointments]
  );

  const resolvePatientRouteId = (appointment) => {
    if (appointment?.patientId !== null && appointment?.patientId !== undefined) {
      return String(appointment.patientId);
    }
    if (appointment?.patientCode) {
      return String(appointment.patientCode);
    }
    const codeDigits = String(appointment?.patientCode || '').replace(/\D/g, '');
    if (codeDigits) {
      return codeDigits;
    }
    return '';
  };

  const handleStartSession = async (appointment) => {
    const patientRouteId = resolvePatientRouteId(appointment);
    if (!patientRouteId) return;

    setAppointments((prev) => prev.map((item) => (
      item.id === appointment.id
        ? { ...item, status: 'ongoing', type: 'ongoing', statusLabel: 'ongoing' }
        : item
    )));

    try {
      await updateOpdAppointmentStatus(appointment.id, 'ongoing');
    } catch (err) {
      console.error('Failed to update OPD status:', err);
    }

    let visitId = null;
    try {
      const visitRes = await createConsultationVisit({
        patientCode: patientRouteId,
        doctorCode: doctorCode || 'D001',
        visitType: 'consultation'
      });
      visitId = visitRes.visitId || visitRes.id;
    } catch (e) {
      console.error('Failed to create visit:', e);
    }

    navigate(`/doctor/patients/${patientRouteId}`, {
      state: {
        fromLabel: 'Walk-in',
        fromPath: '/doctor/walk-in',
        appointmentId: appointment.id,
        visitId: visitId,
        isOpd: true
      }
    });
  };

  const handleCompleteSession = async (appointment) => {
    Swal.fire({
      title: 'Complete Session?',
      text: 'Are you sure you want to mark this walk-in session as completed?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, Complete',
    }).then(async (result) => {
      if (result.isConfirmed) {
        setAppointments((prev) => prev.map((item) => (
          item.id === appointment.id
            ? { ...item, status: 'completed', type: 'completed', statusLabel: 'completed' }
            : item
        )));
        try {
          await updateOpdAppointmentStatus(appointment.id, 'Completed');
          localStorage.removeItem('ongoingConsultation');
          window.dispatchEvent(new Event('consultationStatusChanged'));
          Swal.fire('Completed', 'The session has been marked as completed.', 'success');
        } catch (err) {
          console.error('Failed to update OPD status:', err);
          Swal.fire('Error', 'Failed to complete session.', 'error');
        }
      }
    });
  };

  const handleCancel = (id) => {
    setAppointments(prev => prev.filter(app => app.id !== id));
  };

  const changeSelectedDateBy = (days) => {
    try {
      const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + days);
      setSelectedDate(next);
    } catch (e) {
      // ignore
    }
  };

  const handlePrevDate = () => changeSelectedDateBy(-1);
  const handleNextDate = () => changeSelectedDateBy(1);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const normalizeStatus = (value) => String(value || '').trim().toLowerCase();

  const getBadgeStyle = (status) => {
    const s = normalizeStatus(status);
    if (s === 'completed' || s === 'complete') {
      return 'bg-gray-100 text-gray-500';
    } else if (s.includes('confirm') || s.includes('scheduled')) {
      return 'bg-[#ECFDF5] text-[#059669]';
    } else if (s.includes('wait') || s.includes('pend') || s.includes('ongoing')) {
      return 'bg-gray-100 text-gray-600';
    } else {
      return 'bg-[#FEF2F2] text-[#DC2626]';
    }
  };

  const getStatusLabel = (status) => {
    const s = normalizeStatus(status);
    if (s === 'completed' || s === 'complete') {
      return 'COMPLETED';
    } else if (s.includes('confirm') || s.includes('scheduled')) {
      return 'CONFIRMED';
    } else if (s.includes('wait') || s.includes('pend') || s.includes('ongoing')) {
      return 'WAITING';
    } else {
      return 'CRITICAL';
    }
  };

  const hasOngoingSession = useMemo(() => {
    return getTodaysAppointments(appointments).some(app => normalizeStatus(app.type) === 'ongoing' || normalizeStatus(app.status) === 'ongoing');
  }, [appointments]);

  const handleApplyChanges = (e) => {
    e.preventDefault();
    setShowFormAlert(true);
    setTimeout(() => setShowFormAlert(false), 3000);
  };

  return (
    <>
      {/* ================= MAIN GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ================= LEFT COLUMN ================= */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div>
            <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Walk-in Queue</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage outpatient consultations for {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.
            </p>
          </div>

          {/* ================= DATE SWITCHER ================= */}
          <div className="relative flex items-center justify-center bg-white rounded-[1.25rem] p-3 shadow-sm border border-gray-100 gap-4">
            
            <div className="flex items-center justify-center gap-1 mx-auto">
              <button 
                onClick={handlePrevDate} 
                className="text-gray-400 hover:text-gray-600 outline-none bg-transparent p-1 shrink-0"
                aria-label="Previous day"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
              <span className="font-bold text-gray-800 text-[14px] w-64 text-center select-none truncate">
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <button 
                onClick={handleNextDate} 
                className="text-gray-400 hover:text-gray-600 outline-none bg-transparent p-1 shrink-0 z-10"
                aria-label="Next day"
              >
                <ChevronRight size={20} strokeWidth={2.5} />
              </button>
            </div>

            <div className="absolute right-4">
              <button
                onClick={() => setSelectedDate(today)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all outline-none ${
                  isSelectedDateToday 
                    ? 'text-gray-400 bg-gray-50 cursor-default' 
                    : 'text-[#061E8A] bg-[#EAF6FF] hover:bg-[#D4EFFF] shadow-sm cursor-pointer'
                }`}
                disabled={isSelectedDateToday}
              >
                Today
              </button>
            </div>
          </div>

          {/* ================= SCHEDULE LIST CARD ================= */}
          <div className="bg-white rounded-[1.5rem] p-5 shadow border border-gray-100 flex flex-col gap-4">
            {loadingAppointments || loadingDoctor ? (
              <div className="text-center py-12 text-gray-400 italic">Loading walk-in patients...</div>
            ) : appointmentsError ? (
              <div className="text-center py-12 text-[#D84B4B] italic">{appointmentsError}</div>
            ) : sortedAppointments.length === 0 ? (
              <div className="text-center py-12 text-gray-400 italic flex flex-col items-center gap-2">
                <span className="text-[14px] font-semibold text-gray-500">
                  No walk-in patients found for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}.
                </span>
                <span className="text-[12px] text-gray-400">Select another date from the calendar to view walk-ins.</span>
              </div>
            ) : (
              sortedAppointments.map((app) => {
                const patientRouteId = resolvePatientRouteId(app);
                const isEmergency = app.isEmergency || normalizeStatus(app.notes || app.type || '').includes('emergency') || normalizeStatus(app.name || '').includes('emergency');

                // Resolve display time: prefer formatted time, fallback to raw appointmentTime
                const displayTime = (app.time && app.time !== '--:--')
                  ? app.time
                  : (app.appointmentTime || '--:--');

                const isPast = !isSelectedDateToday && selectedDate < today;
                const isFuture = !isSelectedDateToday && selectedDate > today;

                const priorityStyles = {
                  Critical: 'bg-[#FEF2F2] text-[#DC2626]',
                  Urgent: 'bg-[#FFF4E5] text-[#D97706]',
                  Routine: 'bg-[#ECFDF5] text-[#059669]',
                  Normal: 'bg-[#ECFDF5] text-[#059669]',
                };
                const priorityStyle = priorityStyles[app.priority] || priorityStyles.Normal;

                return (
                  <div key={app.id} className={`flex items-center justify-between py-4 px-6 border rounded-2xl bg-white hover:shadow-sm transition-all ${
                    isPast ? 'border-gray-100 opacity-80' : 'border-gray-100'
                  }`}>
                    <div className="flex items-center gap-6 flex-1 min-w-0">
                      {/* Time */}
                      <div className="w-20 text-center shrink-0">
                        <div className="text-sm font-extrabold text-[#061E8A]">{displayTime}</div>
                        {isPast && <div className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Past</div>}
                        {isFuture && <div className="text-[9px] font-bold text-[#4DA3D4] uppercase tracking-wider mt-0.5">Upcoming</div>}
                      </div>

                      {/* Avatar */}
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center border border-gray-200 shrink-0">
                        {isEmergency ? (
                          <div className="w-full h-full bg-[#FEF2F2] flex items-center justify-center text-lg font-bold">
                            🚨
                          </div>
                        ) : (
                          <div className="w-full h-full bg-[#EAF6FF] text-[#4DA3D4] font-bold flex items-center justify-center text-sm">
                            {getInitials(app.name || app.patientName)}
                          </div>
                        )}
                      </div>

                      {/* Patient info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-800 text-[14px] truncate">{app.name || app.patientName}</h4>
                        <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mt-0.5 truncate">
                          {app.department || app.consultationType || 'Consultation'}
                          {app.patientCode && <span className="text-gray-300"> • ID: {app.patientCode}</span>}
                        </p>
                      </div>

                      {/* Priority */}
                      {app.priority && app.priority !== 'Routine' && app.priority !== 'Normal' && (
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider shrink-0 ${priorityStyle}`}>
                          {app.priority}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 ml-4">
                      <div className="w-28 flex items-center justify-end shrink-0">
                        {isSelectedDateToday ? (
                          normalizeStatus(app.type) === 'ongoing' || normalizeStatus(app.status) === 'ongoing' ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCompleteSession(app);
                              }}
                              className="w-full flex items-center justify-center gap-2 px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all shadow-sm outline-none bg-[#FF9800] hover:bg-[#F57C00] text-white cursor-pointer"
                            >
                              <CheckCircle size={10} className="shrink-0" />
                              Complete
                            </button>
                          ) : normalizeStatus(app.status) === 'completed' || normalizeStatus(app.type) === 'completed' ? (
                            <span className="w-full text-center px-3 py-1.5 rounded-lg bg-gray-50 text-gray-500 font-bold text-[11px] uppercase tracking-wide">
                              Completed
                            </span>
                          ) : (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (hasOngoingSession && normalizeStatus(app.type) !== 'ongoing' && normalizeStatus(app.status) !== 'ongoing') {
                                  Swal.fire({
                                    icon: 'warning',
                                    title: 'Action Blocked',
                                    text: 'You cannot start a new consultation until the ongoing consultation is completed.',
                                    confirmButtonColor: '#061E8A'
                                  });
                                } else {
                                  handleStartSession(app);
                                }
                              }}
                              className={`w-full flex items-center justify-center gap-2 px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all shadow-sm outline-none ${hasOngoingSession ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-[#061E8A] hover:opacity-90 text-white cursor-pointer'}`}
                            >
                              <Play size={10} fill="currentColor" className="shrink-0" />
                              Start
                            </button>
                          )
                        ) : isPast ? (
                          <span className="w-full text-center px-3 py-1.5 rounded-lg bg-gray-50 text-gray-400 font-bold text-[11px] uppercase tracking-wide">
                            Past
                          </span>
                        ) : (
                          <span className="w-full text-center px-3 py-1.5 rounded-lg bg-[#EAF6FF] text-[#4DA3D4] font-bold text-[11px] uppercase tracking-wide">
                            Upcoming
                          </span>
                        )}
                      </div>

                      </div>
                    </div>
                  );
                })
            )}
          </div>

        </div>
 
        {/* ================= RIGHT COLUMN (SIDEBAR) ================= */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          {/* Calendar */}
          <div className="h-[320px]">
            <CalendarWidget selectedDate={selectedDate} setSelectedDate={setSelectedDate} />
          </div>
 
        </div>
      </div>
    </>
  );
};

export default WalkIn;
