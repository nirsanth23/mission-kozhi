import React, { useState } from 'react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Eye } from 'lucide-react';
import { getDoctorPatients, getDoctorEmergencyPatients } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorAppointments, getTodaysRemainingAppointments } from '../api/appointmentsApi';

// The main landing page showing a quick summary of today's workload and important system alerts.

// ==========================================
// CALENDAR COMPONENT
// ==========================================
const CalendarWidget = () => {
  const today = new Date();
  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(today.getDate());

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
    setSelectedDate(1);
  };

  const handlePrevMonth = () => changeMonth(-1);
  const handleNextMonth = () => changeMonth(1);

  const handleToday = () => {
    setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(today.getDate());
  };

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => (
    <div key={`blank-${i}`} className="w-8 h-8"></div>
  ));

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const isSelected = day === selectedDate;
    const isToday =
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear();

    return (
      <button
        key={day}
        onClick={() => setSelectedDate(day)}
        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-200
          ${isSelected ? 'bg-[#E8F3FA] text-[#4DA3D4] font-bold' : 
            isToday ? 'text-[#4DA3D4]' : 
            'text-gray-800 hover:bg-gray-100'}`}
      >
        {day}
      </button>
    );
  });

  return (
    <div className="bg-white rounded-[2rem] p-3 shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-full flex flex-col">
      <div className="flex justify-between items-center mb-3 px-2">
        <button className="flex items-center gap-1 hover:opacity-80 transition-opacity outline-none">
          <h3 className="text-[13px] font-bold text-gray-900">{monthNames[month]} {year}</h3>
          <ChevronRight size={14} className="text-[#4DA3D4]" strokeWidth={3} />
        </button>
        <div className="flex gap-3">
          <button
            onClick={handleToday}
            className="text-[11px] font-semibold text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none"
            disabled={isViewingCurrentMonth && selectedDate === today.getDate()}
          >
            Today
          </button>
          <button onClick={handlePrevMonth} className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none">
            <ChevronLeft size={18} strokeWidth={3} />
          </button>
          <button onClick={handleNextMonth} className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none">
            <ChevronRight size={18} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="w-full flex-1">
        <div className="grid grid-cols-7 mb-2 text-center">
          {daysOfWeek.map((day) => (
            <div key={day} className="text-[9px] font-semibold text-gray-400 tracking-wider">{day}</div>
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
// DASHBOARD PAGE CONTENT
// ==========================================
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
  const [appointmentCount, setAppointmentCount] = useState(0);

  useEffect(() => {
    const loadPatients = async () => {
      try {
        setLoadingPatients(true);
        setPatientsError('');
        const data = await getDoctorPatients();
        setPatients(data);
      } catch (loadError) {
        setPatientsError('Failed to load patients from database.');
      } finally {
        setLoadingPatients(false);
      }
    };

    loadPatients();
  }, []);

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

  useEffect(() => {
    const loadAppointmentCount = async () => {
      try {
        if (!doctor?.doctorCode) {
          setAppointmentCount(0);
          return;
        }

        const data = await getDoctorAppointments(doctor.doctorCode);
        setAppointmentCount(getTodaysRemainingAppointments(data).length);
      } catch (loadError) {
        setAppointmentCount(0);
      }
    };

    loadAppointmentCount();
  }, [doctor?.doctorCode]);

  const totalPatients = patients.length;
  const wardPatients = patients;
  const wardNumber = doctor?.wardNumber || 'N/A';
  const surgeryCount = 0;

  return (
    <>
      <h1 className="text-[24px] font-bold text-gray-900 mb-6 tracking-tight">Dashboard</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Stats Cards Area */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <button 
            onClick={() => navigate('/doctor/patients')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2 w-full text-center">Today's Patients</h3>
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <p className="text-[64px] font-semibold text-gray-900 leading-none">{totalPatients}</p>
              {totalPatients === 0 && <p className="text-[12px] text-gray-400">No patients yet.</p>}
            </div>
          </button>

          <button 
            onClick={() => navigate('/doctor/ward')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2 w-full text-center">Ward</h3>
            <div className="flex flex-col items-center justify-center flex-1 w-full px-4 py-2">
              <p className={`font-semibold text-gray-900 leading-none text-center ${/^\d+$/.test(wardNumber) ? 'text-[64px]' : 'text-[26px]'}`}>{wardNumber}</p>
              {loadingDoctor && <p className="text-[12px] text-gray-400">Loading...</p>}
            </div>
          </button>

          <button 
            onClick={() => navigate('/doctor/appointments')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2 w-full text-center">Appointments</h3>
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <p className="text-[64px] font-semibold text-gray-900 leading-none">{appointmentCount}</p>
              <p className="text-[12px] text-gray-400">Today's remaining</p>
            </div>
          </button>

          <button 
            onClick={() => navigate('/doctor/surgeries')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2 w-full text-center">Surgeries</h3>
            <div className="flex flex-col items-center justify-center flex-1 w-full">
              <p className="text-[64px] font-semibold text-gray-900 leading-none">{surgeryCount}</p>
            </div>
          </button>
        </div>

        {/* Calendar Widget Area */}
        <div className="lg:col-span-1 h-[310px]">
          <CalendarWidget />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">Emergency Patients</h2>
        <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col min-h-0">
          <div className="overflow-y-auto flex-1 pr-2">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                  <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
                  <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
                  <th className="py-4 px-6 whitespace-nowrap">Ward</th>
                  <th className="py-4 px-6 whitespace-nowrap">Room</th>
                  <th className="py-4 px-6 whitespace-nowrap">Diagnosis</th>
                  <th className="py-4 px-6 whitespace-nowrap">Admitted on</th>
                  <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
                </tr>
              </thead>
              <tbody>
                {loadingEmergencyPatients ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-gray-400 italic">Loading emergency patients...</td>
                  </tr>
                ) : emergencyPatientsError ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-[#D84B4B] italic">{emergencyPatientsError}</td>
                  </tr>
                ) : emergencyPatients.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-gray-400 italic">No emergency patients yet.</td>
                  </tr>
                ) : (
                  emergencyPatients.map((patient) => (
                    <tr
                      key={patient.id}
                      className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-4 px-6 font-medium text-gray-800">{patient.patientCode}</td>
                      <td className="py-4 px-6">{patient.name}</td>
                      <td className="py-4 px-6">{patient.ward}</td>
                      <td className="py-4 px-6">{patient.bedNumber}</td>
                      <td className="py-4 px-6">{patient.department}</td>
                      <td className="py-4 px-6">{patient.admittedOnLabel}</td>
                      <td className="py-4 px-6 flex justify-center items-center">
                        <button
                          onClick={() => navigate(`/doctor/patients/${patient.id}`, {
                            state: {
                              fromLabel: 'Dashboard',
                              fromPath: '/doctor'
                            }
                          })}
                          className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                          title="View Patient Details"
                        >
                          <Eye size={20} strokeWidth={2.5} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;