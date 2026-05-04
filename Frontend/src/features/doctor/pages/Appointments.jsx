import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, Calendar as CalendarIcon, MoreVertical, XCircle, RotateCcw, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { getAppointmentsForDate, getDoctorAppointments, getTodaysRemainingAppointments, updateDoctorAppointment } from '../api/appointmentsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';

// Displays the daily schedule and allows the doctor to start, complete, or cancel patient sessions.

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
      // ignore and fallback to today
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
  const dateInputRef = useRef(null);

  const [activeMenu, setActiveMenu] = useState(null);
  const [activeView, setActiveView] = useState('remaining');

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
    if (loadingDoctor) {
      return;
    }

    const loadAppointments = async () => {
      try {
        setLoadingAppointments(true);
        setAppointmentsError('');
        const data = await getDoctorAppointments(doctorCode);
        setAppointments(data);
        setActiveView((currentView) => currentView === 'completed' ? 'completed' : 'remaining');
      } catch (loadError) {
        setAppointments([]);
        setAppointmentsError('Failed to load appointments.');
      } finally {
        setLoadingAppointments(false);
      }
    };

    loadAppointments();
  }, [doctorCode, loadingDoctor]);

  const todayLabel = today.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const toDateInputValue = (value) => {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // keep the selected date reflected in the URL so reloads preserve it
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

  // respond to external URL changes (back/forward) and update selectedDate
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

  const selectedDateInputValue = toDateInputValue(selectedDate);
  const selectedDateLabel = selectedDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  const selectedDatePickerValue = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  const isSelectedDateToday =
    selectedDate.getFullYear() === today.getFullYear() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getDate() === today.getDate();
  const selectedDateAppointments = useMemo(
    () => getAppointmentsForDate(appointments, selectedDate),
    [appointments, selectedDate]
  );

  const sortedSelectedDateAppointments = useMemo(
    () => [...selectedDateAppointments].sort((left, right) => {
      const leftTime = new Date(left?.appointmentDateTime || 0).getTime();
      const rightTime = new Date(right?.appointmentDateTime || 0).getTime();
      return leftTime - rightTime;
    }),
    [selectedDateAppointments]
  );

  const normalizeStatus = (value) => String(value || '').trim().toLowerCase();
  const isCompletedAppointment = (appointment) => normalizeStatus(appointment?.status || appointment?.type) === 'completed';

  const completedAppointments = useMemo(
    () => selectedDateAppointments.filter((appointment) => isCompletedAppointment(appointment)),
    [selectedDateAppointments]
  );

  const remainingAppointments = useMemo(
    () => getTodaysRemainingAppointments(selectedDateAppointments, selectedDate),
    [selectedDateAppointments, selectedDate]
  );

  const counts = useMemo(() => ({
    total: selectedDateAppointments.length,
    completed: completedAppointments.length,
    remaining: remainingAppointments.length
  }), [selectedDateAppointments.length, completedAppointments.length, remainingAppointments.length]);

  // ================= HANDLERS =================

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
    if (!patientRouteId) {
      return;
    }

    setAppointments((prev) => prev.map((item) => (
      item.id === appointment.id
        ? { ...item, status: 'ongoing', type: 'ongoing', statusLabel: 'ongoing' }
        : item
    )));

    updateDoctorAppointment(appointment.id, { status: 'ongoing' }).catch((error) => {
      console.error('Failed to update appointment status to ongoing:', error);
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
        appointmentId: appointment.id,
        consultationActivity: {
          prescriptionsHaveItems: false,
          testsHaveItems: false,
          notesHaveContent: false,
          referralHasBeenSent: false
        }
      }
    });
  };

  const handleCancel = (id) => {
    setAppointments(prev => prev.filter(app => app.id !== id));
    setActiveMenu(null);
  };

  // change the selected date by N days (used by prev/next buttons)
  const changeSelectedDateBy = (days) => {
    try {
      const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + days);
      setSelectedDate(next);
      setActiveMenu(null);
      setActiveView('remaining');
    } catch (e) {
      // ignore invalid date changes
    }
  };

  const handlePrevDate = () => changeSelectedDateBy(-1);
  const handleNextDate = () => changeSelectedDateBy(1);

  const renderStatusBadge = (status) => {
    const normalizedStatus = normalizeStatus(status);
    const isCompleted = normalizedStatus === 'completed';
    const isOngoing = normalizedStatus === 'ongoing';

    return (
      <span className={`px-3 py-1 rounded-md text-[11px] font-bold uppercase ${isCompleted ? 'bg-[#E6F7EA] text-[#3BB54A]' : isOngoing ? 'bg-[#FFF4E5] text-[#FF9800]' : 'bg-gray-100 text-gray-600'}`}>
        {status || 'Scheduled'}
      </span>
    );
  };

  const renderRemainingTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl">Time</th>
          <th className="py-4 px-6">Patient Name</th>
          <th className="py-4 px-6">Type</th>
          <th className="py-4 px-6 text-center rounded-r-xl">Action</th>
        </tr>
      </thead>
      <tbody>
        {loadingAppointments || loadingDoctor ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-gray-400 italic">Loading appointments...</td>
          </tr>
        ) : appointmentsError ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-[#D84B4B] italic">{appointmentsError}</td>
          </tr>
        ) : remainingAppointments.length === 0 ? (
          <tr>
            <td colSpan="4" className="text-center py-12 text-gray-400 italic">No remaining appointments yet.</td>
          </tr>
        ) : (
          remainingAppointments.map((app) => (
            <tr key={app.id} className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
              <td className="py-5 px-6 font-bold text-[#4DA3D4]">{app.time}</td>
              <td className="py-5 px-6 font-medium text-gray-800">{app.name}</td>
              <td className="py-5 px-6">
                {renderStatusBadge(app.type)}
              </td>
              <td className="py-5 px-6 relative">
                <div className="flex justify-center items-center gap-4">
                  {isSelectedDateToday ? (
                    normalizeStatus(app.type) === 'ongoing' || normalizeStatus(app.status) === 'ongoing' ? (
                      <span className="px-3 py-1.5 rounded-lg bg-[#FFF4E5] text-[#FF9800] font-bold text-[11px] uppercase tracking-wide">
                        Ongoing
                      </span>
                    ) : (
                      <button 
                        onClick={() => handleStartSession(app)}
                        className="flex items-center gap-2 bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all"
                      >
                        <Play size={12} fill="currentColor" />
                        Start
                      </button>
                    )
                  ) : (
                    <span className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-500 font-bold text-[11px] uppercase tracking-wide">
                      View only
                    </span>
                  )}
                  <div className="relative">
                    <button 
                      onClick={() => setActiveMenu(activeMenu === app.id ? null : app.id)}
                      className="text-gray-400 hover:text-gray-600 p-1"
                    >
                      <MoreVertical size={18} />
                    </button>

                    {activeMenu === app.id && (
                      <div className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-gray-100 z-50 py-2">
                        <button 
                          onClick={() => setActiveMenu(null)}
                          className="w-full text-left px-4 py-2 text-[12px] font-bold text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                        >
                          <RotateCcw size={14} className="text-[#4DA3D4]" /> Reschedule
                        </button>
                        <button 
                          onClick={() => handleCancel(app.id)}
                          className="w-full text-left px-4 py-2 text-[12px] font-bold text-[#D84B4B] hover:bg-red-50 flex items-center gap-2"
                        >
                          <XCircle size={14} /> Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );

  const renderCompletedTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
          <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
          <th className="py-4 px-6 whitespace-nowrap">Mobile Number</th>
          <th className="py-4 px-6 whitespace-nowrap">Time</th>
          <th className="py-4 px-6 whitespace-nowrap">Status</th>
          <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
        </tr>
      </thead>
      <tbody>
        {loadingAppointments || loadingDoctor ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">Loading completed appointments...</td>
          </tr>
        ) : appointmentsError ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-[#D84B4B] italic">{appointmentsError}</td>
          </tr>
        ) : completedAppointments.length === 0 ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">No completed appointments yet.</td>
          </tr>
        ) : (
          completedAppointments.map((app) => {
            const patientRouteId = resolvePatientRouteId(app);
            return (
              <tr 
                key={app.id} 
                className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
              >
                <td className="py-4 px-6 font-medium text-gray-800">{app.patientCode}</td>
                <td className="py-4 px-6">{app.patientName}</td>
                <td className="py-4 px-6">{app.patientMobileNumber}</td>
                <td className="py-4 px-6">{app.time}</td>
                <td className="py-4 px-6">{renderStatusBadge(app.statusLabel || app.status)}</td>
                <td className="py-4 px-6 flex justify-center items-center">
                  <button 
                    onClick={() => navigate(`/doctor/patients/${patientRouteId}`, {
                      state: {
                        fromLabel: 'Completed Appointments',
                        fromPath: '/doctor/appointments'
                      }
                    })}
                    className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1"
                    title="View Patient Details"
                    disabled={!patientRouteId}
                  >
                    <Eye size={20} strokeWidth={2.5} />
                  </button>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );

  const renderSelectedDateTable = () => (
    <table className="w-full text-left border-collapse">
      <thead className="sticky top-0 bg-white z-10">
        <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
          <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
          <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
          <th className="py-4 px-6 whitespace-nowrap">Mobile Number</th>
          <th className="py-4 px-6 whitespace-nowrap">Time</th>
          <th className="py-4 px-6 whitespace-nowrap">Status</th>
          <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
        </tr>
      </thead>
      <tbody>
        {loadingAppointments || loadingDoctor ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">Loading appointments...</td>
          </tr>
        ) : appointmentsError ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-[#D84B4B] italic">{appointmentsError}</td>
          </tr>
        ) : sortedSelectedDateAppointments.length === 0 ? (
          <tr>
            <td colSpan="6" className="text-center py-12 text-gray-400 italic">No appointments for this date.</td>
          </tr>
        ) : (
          sortedSelectedDateAppointments.map((app) => {
            const patientRouteId = resolvePatientRouteId(app);
            return (
              <tr
                key={app.id}
                className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
              >
                <td className="py-4 px-6 font-medium text-gray-800">{app.patientCode}</td>
                <td className="py-4 px-6">{app.patientName}</td>
                <td className="py-4 px-6">{app.patientMobileNumber}</td>
                <td className="py-4 px-6 font-bold text-[#4DA3D4] whitespace-nowrap">{app.time}</td>
                <td className="py-4 px-6">{renderStatusBadge(app.statusLabel || app.status)}</td>
                <td className="py-4 px-6 flex justify-center items-center">
                  <button
                    onClick={() => navigate(`/doctor/patients/${patientRouteId}`, {
                      state: {
                        fromLabel: 'Appointments',
                        fromPath: '/doctor/appointments'
                      }
                    })}
                    className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1"
                    title="View Patient Details"
                    disabled={!patientRouteId}
                  >
                    <Eye size={20} strokeWidth={2.5} />
                  </button>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-8 overflow-hidden">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
          Appointments
        </h1>
        <div className="flex items-center gap-4">

          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl shadow-sm border border-gray-100">
            <button
              type="button"
              onClick={handlePrevDate}
              aria-label="Previous day"
              className="text-gray-500 hover:text-gray-700 p-2 rounded-md"
            >
              <ChevronLeft size={18} />
            </button>

            <CalendarIcon size={18} className="text-[#4DA3D4]" />

            <button
              type="button"
              onClick={() => {
                if (dateInputRef.current?.showPicker) {
                  dateInputRef.current.showPicker();
                  return;
                }

                dateInputRef.current?.click();
              }}
              className="text-[13px] font-bold text-gray-700 outline-none bg-transparent whitespace-nowrap"
            >
              {selectedDateLabel}
            </button>

            <button
              type="button"
              onClick={handleNextDate}
              aria-label="Next day"
              className="text-gray-500 hover:text-gray-700 p-2 rounded-md"
            >
              <ChevronRight size={18} />
            </button>

            <input
              ref={dateInputRef}
              type="date"
              value={selectedDatePickerValue}
              onChange={(event) => {
                const nextDate = new Date(`${event.target.value}T00:00:00`);
                if (!Number.isNaN(nextDate.getTime())) {
                  setSelectedDate(nextDate);
                  setActiveMenu(null);
                  setActiveView('remaining');
                }
              }}
              aria-label="Select appointment date"
              className="sr-only"
            />
          </div>
        </div>
      </div>

      {isSelectedDateToday ? (
        <>
          {/* ================= SUMMARY CARDS ================= */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('remaining')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#4DA3D4] transition-all ${activeView === 'remaining' ? 'ring-2 ring-[#4DA3D4]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Total Appointments</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.total}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('completed')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#3BB54A] transition-all ${activeView === 'completed' ? 'ring-2 ring-[#3BB54A]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Completed</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.completed}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('remaining')}
              className={`text-left bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#DF8686] transition-all ${activeView === 'remaining' ? 'ring-2 ring-[#DF8686]/20' : ''}`}
            >
              <p className="text-gray-500 text-[13px] font-medium">Remaining</p>
              <p className="text-[28px] font-extrabold text-gray-900">{counts.remaining}</p>
            </button>
          </div>

          {/* ================= TABLE ================= */}
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
            <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">
              {activeView === 'completed' ? 'Completed Appointments' : "Today's Schedule"}
            </h2>
            <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
              <div className="flex-1 overflow-y-auto pr-2">
                {activeView === 'completed' ? renderCompletedTable() : renderRemainingTable()}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
          <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">
            Appointments for {selectedDateLabel}
          </h2>
          <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
            <div className="flex-1 overflow-y-auto pr-2">
              {renderSelectedDateTable()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;