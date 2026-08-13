import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, Calendar as CalendarIcon, MoreVertical, XCircle, RotateCcw, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { getAppointmentsForDate, getDoctorAppointments, getTodaysRemainingAppointments, updateDoctorAppointment } from '../api/appointmentsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';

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
// APPOINTMENTS MAIN COMPONENT
// ==========================================
const Appointments = () => {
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

  const [activeMenu, setActiveMenu] = useState(null);
  const [scheduleTab, setScheduleTab] = useState('Day');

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
        setDoctorCode(data?.doctorCode || '');
      } catch (loadError) {
        setDoctorCode('');
      } finally {
        setLoadingDoctor(false);
      }
    };

    loadDoctor();
  }, []);

  useEffect(() => {
    if (loadingDoctor) return;

    const loadAppointments = async () => {
      try {
        setLoadingAppointments(true);
        setAppointmentsError('');
        const data = await getDoctorAppointments(doctorCode);
        setAppointments(data);
      } catch (loadError) {
        setAppointments([]);
        setAppointmentsError('Failed to load appointments.');
      } finally {
        setLoadingAppointments(false);
      }
    };

    loadAppointments();
  }, [doctorCode, loadingDoctor]);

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
      // Sort by time string within the selected date
      const leftTime = left?.appointmentDateTime
        ? new Date(left.appointmentDateTime).getTime()
        : 0;
      const rightTime = right?.appointmentDateTime
        ? new Date(right.appointmentDateTime).getTime()
        : 0;
      // If times are available, sort by them; otherwise sort by raw appointmentTime string
      if (leftTime !== 0 || rightTime !== 0) return leftTime - rightTime;
      return (left?.appointmentTime || '').localeCompare(right?.appointmentTime || '');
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

  const handleStartSession = (appointment) => {
    const patientRouteId = resolvePatientRouteId(appointment);
    if (!patientRouteId) return;

    setAppointments((prev) => prev.map((item) => (
      item.id === appointment.id
        ? { ...item, status: 'ongoing', type: 'ongoing', statusLabel: 'ongoing' }
        : item
    )));

    updateDoctorAppointment(appointment.id, { status: 'ongoing' }).catch((error) => {
      console.error('Failed to update status:', error);
    });

    localStorage.setItem('ongoingConsultation', JSON.stringify({
      appointmentId: appointment.id,
      patientId: patientRouteId,
      patientName: appointment.patientName || appointment.name || 'Patient'
    }));
    window.dispatchEvent(new Event('consultationStatusChanged'));

    navigate(`/doctor/patients/${patientRouteId}/consultation`, {
      state: {
        fromLabel: 'Appointments',
        fromPath: '/doctor/appointments',
        appointmentId: appointment.id
      }
    });
  };

  const handleCancel = (id) => {
    setAppointments(prev => prev.filter(app => app.id !== id));
    setActiveMenu(null);
  };

  const changeSelectedDateBy = (days) => {
    try {
      const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + days);
      setSelectedDate(next);
      setActiveMenu(null);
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
            <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Appointment & Scheduling</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage hospital consultations and specialist availability for {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}.
            </p>
          </div>

          {/* ================= TAB BAR & DATE SWITCHER ================= */}
          <div className="flex items-center justify-between bg-white rounded-[1.25rem] p-3 shadow-sm border border-gray-100">
            <div className="flex bg-gray-100 p-1 rounded-xl">
              {['Day', 'Week', 'Month'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setScheduleTab(tab)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all outline-none bg-transparent
                    ${scheduleTab === tab ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={handlePrevDate} 
                className="text-gray-400 hover:text-gray-600 outline-none bg-transparent p-1"
                aria-label="Previous day"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
              <span className="font-bold text-gray-800 text-[14px]">
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <button 
                onClick={handleNextDate} 
                className="text-gray-400 hover:text-gray-600 outline-none bg-transparent p-1"
                aria-label="Next day"
              >
                <ChevronRight size={20} strokeWidth={2.5} />
              </button>
            </div>

            <button className="bg-[#061E8A] hover:opacity-95 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm outline-none transition-all">
              <span>+</span> New Appointment
            </button>
          </div>

          {/* ================= SCHEDULE LIST CARD ================= */}
          <div className="bg-white rounded-[1.5rem] p-5 shadow border border-gray-100 flex flex-col gap-4">
            {loadingAppointments || loadingDoctor ? (
              <div className="text-center py-12 text-gray-400 italic">Loading appointments...</div>
            ) : appointmentsError ? (
              <div className="text-center py-12 text-[#D84B4B] italic">{appointmentsError}</div>
            ) : sortedAppointments.length === 0 ? (
              <div className="text-center py-12 text-gray-400 italic flex flex-col items-center gap-2">
                <span className="text-[14px] font-semibold text-gray-500">
                  No appointments scheduled for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}.
                </span>
                <span className="text-[12px] text-gray-400">Select another date from the calendar to view appointments.</span>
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
                      {/* Status badge */}
                      <div className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider shrink-0 ${getBadgeStyle(app.status || app.type)}`}>
                        {getStatusLabel(app.status || app.type)}
                      </div>

                      <div className="flex items-center gap-2">
                        {isSelectedDateToday ? (
                          normalizeStatus(app.type) === 'ongoing' || normalizeStatus(app.status) === 'ongoing' ? (
                            <span className="px-3 py-1.5 rounded-lg bg-[#FFF4E5] text-[#FF9800] font-bold text-[11px] uppercase tracking-wide">
                              Ongoing
                            </span>
                          ) : normalizeStatus(app.status) === 'completed' || normalizeStatus(app.type) === 'completed' ? (
                            <span className="px-3 py-1.5 rounded-lg bg-gray-50 text-gray-500 font-bold text-[11px] uppercase tracking-wide">
                              Completed
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleStartSession(app)}
                              className="flex items-center gap-2 bg-[#061E8A] hover:opacity-90 text-white px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all shadow-sm outline-none"
                            >
                              <Play size={10} fill="currentColor" />
                              Start
                            </button>
                          )
                        ) : isPast ? (
                          <span className="px-3 py-1.5 rounded-lg bg-gray-50 text-gray-400 font-bold text-[11px] uppercase tracking-wide">
                            Past
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 rounded-lg bg-[#EAF6FF] text-[#4DA3D4] font-bold text-[11px] uppercase tracking-wide">
                            Upcoming
                          </span>
                        )}

                        <div className="relative">
                          <button 
                            onClick={() => setActiveMenu(activeMenu === app.id ? null : app.id)}
                            className="text-gray-400 hover:text-gray-600 p-1 outline-none bg-transparent"
                            aria-label="Appointment Actions"
                          >
                            <MoreVertical size={18} />
                          </button>

                          {activeMenu === app.id && (
                            <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-150 z-50 py-2">
                              <button 
                                onClick={() => setActiveMenu(null)}
                                className="w-full text-left px-4 py-2 text-[12px] font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2 outline-none bg-transparent"
                              >
                                <RotateCcw size={14} className="text-[#4DA3D4]" /> Reschedule
                              </button>
                              <button 
                                onClick={() => handleCancel(app.id)}
                                className="w-full text-left px-4 py-2 text-[12px] font-bold text-[#D84B4B] hover:bg-red-50 flex items-center gap-2 outline-none bg-transparent"
                              >
                                <XCircle size={14} /> Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* ================= TIME SLOT MANAGEMENT ================= */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow border border-gray-100">
            <div className="flex items-center justify-between mb-5 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="text-[#061E8A] w-5 h-5" />
                <h4 className="text-[15px] font-bold text-gray-800">Time Slot Management</h4>
              </div>
              <button 
                type="button" 
                onClick={() => {
                  setConsultationDuration('30 Minutes');
                  setGapBetweenSlots('5 Minutes');
                  setMaxDailyLimit(24);
                }}
                className="text-xs text-[#061E8A] font-bold hover:underline bg-transparent outline-none border-none cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>

            <form onSubmit={handleApplyChanges} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="duration-select" className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Consultation Duration</label>
                  <select 
                    id="duration-select"
                    value={consultationDuration}
                    onChange={(e) => setConsultationDuration(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-[13px] text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  >
                    <option>15 Minutes</option>
                    <option>30 Minutes</option>
                    <option>45 Minutes</option>
                    <option>60 Minutes</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="gap-select" className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Gap Between slots</label>
                  <select 
                    id="gap-select"
                    value={gapBetweenSlots}
                    onChange={(e) => setGapBetweenSlots(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-[13px] text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  >
                    <option>5 Minutes</option>
                    <option>10 Minutes</option>
                    <option>15 Minutes</option>
                    <option>20 Minutes</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="limit-input" className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Max Daily Limit</label>
                  <input 
                    id="limit-input"
                    type="number"
                    value={maxDailyLimit}
                    onChange={(e) => setMaxDailyLimit(Number(e.target.value))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-[13px] text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-[#061E8A]"
                  />
                </div>
              </div>

              {showFormAlert && (
                <div className="text-xs bg-[#ECFDF5] text-[#059669] font-bold p-3 rounded-lg">
                  Settings updated successfully!
                </div>
              )}

              <div className="flex justify-end mt-2">
                <button 
                  type="submit"
                  className="bg-[#061E8A] hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm outline-none"
                >
                  Apply Changes
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ================= RIGHT COLUMN (SIDEBAR) ================= */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          {/* Calendar */}
          <div className="h-[320px]">
            <CalendarWidget selectedDate={selectedDate} setSelectedDate={setSelectedDate} />
          </div>

          {/* Availability */}
          <div className="bg-[#061E8A] text-white rounded-[1.5rem] p-6 shadow flex flex-col gap-4">
            <div>
              <h4 className="font-bold text-[16px]">Doctor Availability</h4>
              <p className="text-[12px] text-gray-300 mt-1 leading-relaxed">
                Adjust your personal consultation windows and recurring breaks.
              </p>
            </div>
            
            <button 
              type="button"
              className="w-full bg-white hover:bg-gray-50 text-[#061E8A] py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-sm border-none outline-none"
            >
              <CalendarIcon size={16} />
              <span>Manage Schedule</span>
            </button>

            <div className="border-t border-white/10 pt-3 flex items-center justify-center">
              <span className="text-[10px] uppercase font-bold tracking-widest text-gray-300 flex items-center gap-1.5">
                Status: <span className="text-white">ON DUTY</span>
                <span className="w-2 h-2 rounded-full bg-[#10B981] inline-block animate-pulse"></span>
              </span>
            </div>
          </div>

          {/* Upcoming Next */}
          <div className="bg-white rounded-[1.5rem] p-5 shadow border border-gray-100 flex flex-col gap-3">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-2">Upcoming Next</h4>
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-[#061E8A] mt-1.5 shrink-0"></div>
                <div>
                  <h5 className="font-semibold text-gray-800 text-[13px]">Maternity Ward Meeting</h5>
                  <p className="text-[10px] text-gray-400 mt-0.5">02:30 PM • Conference Room B</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-gray-300 mt-1.5 shrink-0"></div>
                <div>
                  <h5 className="font-semibold text-gray-800 text-[13px]">System Maintenance</h5>
                  <p className="text-[10px] text-gray-400 mt-0.5">05:00 PM • Cloud Infrastructure</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default Appointments;