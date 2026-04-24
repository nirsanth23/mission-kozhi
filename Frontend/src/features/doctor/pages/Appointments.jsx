import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Calendar as CalendarIcon, MoreVertical, XCircle, RotateCcw } from 'lucide-react';
import { getDoctorAppointments } from '../api/appointmentsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';

const Appointments = () => {
  const navigate = useNavigate();
  const [today, setToday] = useState(new Date());
  
  // ================= STATE =================
  const [counts, setCounts] = useState({
    total: 0,
    completed: 0,
    remaining: 0
  });

  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState('');
  const [doctorCode, setDoctorCode] = useState('');
  const [loadingDoctor, setLoadingDoctor] = useState(true);

  const [activeMenu, setActiveMenu] = useState(null);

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

        const completed = data.filter((item) => String(item.type).toLowerCase() === 'completed').length;
        setCounts({
          total: data.length,
          completed,
          remaining: Math.max(0, data.length - completed)
        });
      } catch (loadError) {
        setAppointments([]);
        setCounts({ total: 0, completed: 0, remaining: 0 });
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

  // ================= HANDLERS =================

  const resolvePatientRouteId = (appointment) => {
    if (appointment?.patientId !== null && appointment?.patientId !== undefined) {
      return String(appointment.patientId);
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

    // Mark the appointment as started and remove it from today's queue.
    setCounts(prev => ({
      ...prev,
      completed: prev.completed + 1,
      remaining: Math.max(0, prev.remaining - 1)
    }));

    setAppointments(prev => prev.filter(app => app.id !== appointment.id));

    navigate(`/doctor/patients/${patientRouteId}`, {
      state: {
        fromLabel: 'Appointments',
        fromPath: '/doctor/appointments'
      }
    });
  };

  const handleCancel = (id) => {
    setCounts(prev => ({
      ...prev,
      total: Math.max(0, prev.total - 1),
      remaining: Math.max(0, prev.remaining - 1)
    }));
    setAppointments(prev => prev.filter(app => app.id !== id));
    setActiveMenu(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-8 overflow-hidden">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
          Appointments
        </h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/doctor/surgeries')}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none">
            View Surgery Schedule
          </button>
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
            <CalendarIcon size={18} className="text-[#4DA3D4]" />
            <span className="text-[13px] font-bold text-gray-700">{todayLabel}</span>
          </div>
        </div>
      </div>

      {/* ================= SUMMARY CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#4DA3D4]">
          <p className="text-gray-500 text-[13px] font-medium">Total Appointments</p>
          <p className="text-[28px] font-extrabold text-gray-900">{counts.total}</p>
        </div>
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#3BB54A]">
          <p className="text-gray-500 text-[13px] font-medium">Completed</p>
          <p className="text-[28px] font-extrabold text-gray-900">{counts.completed}</p>
        </div>
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#DF8686]">
          <p className="text-gray-500 text-[13px] font-medium">Remaining</p>
          <p className="text-[28px] font-extrabold text-gray-900">{counts.remaining}</p>
        </div>
      </div>

      {/* ================= TABLE ================= */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">Today's Schedule</h2>
        <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
          <div className="flex-1 overflow-y-auto pr-2">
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
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-12 text-gray-400 italic">No appointments yet.</td>
                </tr>
              ) : (
                appointments.map((app) => (
                  <tr key={app.id} className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                    <td className="py-5 px-6 font-bold text-[#4DA3D4]">{app.time}</td>
                    <td className="py-5 px-6 font-medium text-gray-800">{app.name}</td>
                    <td className="py-5 px-6">
                      <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded-md text-[11px] font-bold uppercase">
                        {app.type}
                      </span>
                    </td>
                    <td className="py-5 px-6 relative">
                      <div className="flex justify-center items-center gap-4">
                        <button 
                          onClick={() => handleStartSession(app)}
                          className="flex items-center gap-2 bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all"
                        >
                          <Play size={12} fill="currentColor" />
                          Start
                        </button>
                        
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default Appointments;