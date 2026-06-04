import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { getDoctorPatients, getDoctorEmergencyPatients } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorAppointments, getTodaysRemainingAppointments, getTodaysAppointments } from '../api/appointmentsApi';
import { getPatientVisits } from '../api/patientVisitsApi';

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
    <div className="bg-white rounded-[1.5rem] p-5 shadow h-full flex flex-col">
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
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [lastVisitDate, setLastVisitDate] = useState('New Patient');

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

  const totalPatients = patients.length;
  const wardPatients = patients;
  const wardNumber = doctor?.wardNumber || 'N/A';
  const surgeryCount = 0;

  const upcomingAppointments = getTodaysRemainingAppointments(appointments);
  const nextAppt = upcomingAppointments[0];

  const nextPatient = useMemo(() => {
    if (!nextAppt) return null;
    return patients.find(p => p.patientCode === nextAppt.patientCode);
  }, [nextAppt, patients]);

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

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const patientsSeen = useMemo(() => {
    return getTodaysAppointments(appointments).filter(
      (a) => String(a.status || '').trim().toLowerCase() === 'completed'
    ).length;
  }, [appointments]);

  const avgWaitTime = useMemo(() => {
    const remainingCount = upcomingAppointments.length;
    return remainingCount > 0 ? remainingCount * 12 : 0;
  }, [upcomingAppointments]);

  const efficiencyScore = useMemo(() => {
    const todayAppts = getTodaysAppointments(appointments);
    const totalToday = todayAppts.length;
    const completedToday = todayAppts.filter(
      (a) => String(a.status || '').trim().toLowerCase() === 'completed'
    ).length;
    return totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 100;
  }, [appointments]);

  const nextInQueueIndex = useMemo(() => {
    return upcomingAppointments.length > 0 ? 1 : 0;
  }, [upcomingAppointments]);

  const admissionsByDay = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
          if (dayIdx >= 0 && dayIdx < 7) {
            admissionCounts[dayIdx]++;
          }
        }
      }
      if (p.dischargedOn) {
        const disDate = new Date(p.dischargedOn);
        if (disDate >= startOfWeek) {
          const dayIdx = (disDate.getDay() + 6) % 7;
          if (dayIdx >= 0 && dayIdx < 7) {
            dischargeCounts[dayIdx]++;
          }
        }
      } else if (p.status?.toLowerCase() === 'discharged' && p.updatedAt) {
        const disDate = new Date(p.updatedAt);
        if (disDate >= startOfWeek) {
          const dayIdx = (disDate.getDay() + 6) % 7;
          if (dayIdx >= 0 && dayIdx < 7) {
            dischargeCounts[dayIdx]++;
          }
        }
      }
    });

    return days.map((day, idx) => ({
      day,
      admissions: admissionCounts[idx],
      discharges: dischargeCounts[idx]
    }));
  }, [patients]);

  const clinicalInsights = useMemo(() => {
    let highBPCount = 0;
    let inpatientCount = 0;

    patients.forEach(p => {
      if (p.isInpatient) inpatientCount++;

      if (Array.isArray(p.observations)) {
        p.observations.forEach(obs => {
          const text = String(obs.noteText || obs.remarks || obs.vitals || '').toLowerCase();
          if (text.includes('high bp') || text.includes('hypertension')) {
            highBPCount++;
          }
          const bpMatch = text.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
          if (bpMatch) {
            const systolic = parseInt(bpMatch[1], 10);
            const diastolic = parseInt(bpMatch[2], 10);
            if (systolic >= 140 || diastolic >= 90) {
              highBPCount++;
            }
          }
        });
      }
    });

    const insights = [];
    if (highBPCount > 0) {
      insights.push(`${highBPCount} patient(s) detected with high BP / hypertension symptoms.`);
    } else {
      insights.push(`No critical hypertension cases detected today.`);
    }

    if (inpatientCount > 0) {
      insights.push(`${inpatientCount} patient(s) currently admitted in the ward.`);
    } else {
      insights.push(`Ward occupancy is currently clear.`);
    }

    const pendingApptsCount = upcomingAppointments.length;
    if (pendingApptsCount > 0) {
      insights.push(`${pendingApptsCount} upcoming follow-up appointments scheduled for today.`);
    } else {
      insights.push(`All scheduled appointments for today have been reviewed.`);
    }

    return insights;
  }, [patients, upcomingAppointments]);

  const AppointmentRow = ({ appt }) => {
    const getStatusStyle = (status) => {
      const s = String(status || '').trim().toLowerCase();
      if (s === 'follow-up' || s === 'followup') {
        return 'bg-[#F1F5FD] text-[#061E8A]';
      } else if (s === 'consultation') {
        return 'bg-[#FEF6E6] text-[#D97706]';
      } else {
        return 'bg-[#FDF2F8] text-[#DB2777]';
      }
    };

    return (
      <div className="flex items-center justify-between py-3 px-6 border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors">
        <div className="flex items-center gap-4 flex-1">
          <div className="text-sm font-semibold text-gray-700 w-24">{appt.time}</div>
          <div className="w-10 h-10 rounded-full bg-[#EAF6FF] text-[#4DA3D4] font-bold flex items-center justify-center shrink-0">
            {getInitials(appt.name)}
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-[14px]">{appt.name}</div>
            <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">{appt.notes || 'General consultation'}</div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${getStatusStyle(appt.status || 'SCHEDULED')}`}>
            {appt.status?.toUpperCase() || 'SCHEDULED'}
          </div>
          <button 
            onClick={() => navigate(`/doctor/patients/${appt.patientCode}`)}
            className="text-gray-300 hover:text-[#061E8A] transition-colors outline-none"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="bg-white rounded-[1.5rem] p-5 shadow h-28 flex flex-col justify-center">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Patients Seen</h3>
              <div className="flex items-center justify-between mt-2">
                <p className="text-2xl font-bold text-gray-900">{patientsSeen}</p>
                <div className="text-[10px] bg-[#F1F5FD] text-[#061E8A] px-2.5 py-0.5 rounded-full font-bold">Today</div>
              </div>
            </div>
            <div className="bg-white rounded-[1.5rem] p-5 shadow h-28 flex flex-col justify-center">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Avg. Wait Time</h3>
              <div className="flex items-center justify-between mt-2">
                <p className="text-2xl font-bold text-gray-900">{avgWaitTime} <span className="text-sm font-semibold text-gray-500">min</span></p>
                <div className="text-[10px] bg-[#FFFBEB] text-[#D97706] px-2.5 py-0.5 rounded-full font-bold">Optimal</div>
              </div>
            </div>
            <div className="bg-white rounded-[1.5rem] p-5 shadow h-28 flex flex-col justify-center">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Efficiency Score</h3>
              <div className="flex items-center justify-between mt-2">
                <p className="text-2xl font-bold text-green-600">{efficiencyScore}%</p>
                <div className="text-[10px] bg-[#ECFDF5] text-[#059669] px-2.5 py-0.5 rounded-full font-bold">Good</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[1.5rem] shadow overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-bold text-gray-800">Upcoming Appointments</h4>
                <button 
                  onClick={() => navigate('/doctor/appointments')}
                  className="text-sm text-[#4DA3D4] font-semibold hover:underline outline-none"
                >
                  View All
                </button>
              </div>
            </div>
            <div>
              {loadingAppointments ? (
                <div className="text-center py-10 text-gray-400 italic">Loading appointments...</div>
              ) : upcomingAppointments.length > 0 ? (
                upcomingAppointments.map((a, idx) => (
                  <AppointmentRow key={a.id || idx} appt={a} />
                ))
              ) : (
                <div className="text-center py-10 text-gray-400 italic">No upcoming appointments for today.</div>
              )}
            </div>
          </div>

          <div className="mt-4 bg-white rounded-[1.5rem] p-5 shadow">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
              <h4 className="text-[15px] font-bold text-gray-800">Admissions vs Discharges</h4>
              <div className="flex items-center gap-4 text-xs font-semibold text-gray-500">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#061E8A]"></span>
                  <span>Admissions</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]"></span>
                  <span>Discharges</span>
                </div>
              </div>
            </div>

            {loadingPatients ? (
              <div className="h-44 flex items-center justify-center text-gray-400 italic">Loading chart...</div>
            ) : (
              <div className="h-44 flex items-end justify-between px-6 pt-2">
                {admissionsByDay.map((d, idx) => {
                  const maxVal = Math.max(
                    ...admissionsByDay.map(x => Math.max(x.admissions, x.discharges)),
                    1
                  );
                  const admHeight = Math.max((d.admissions / maxVal) * 110, 4);
                  const disHeight = Math.max((d.discharges / maxVal) * 110, 4);

                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 w-1/12">
                      <div className="flex items-end gap-1 h-32 justify-center">
                        <div 
                          className="w-3.5 bg-[#061E8A] hover:opacity-90 rounded-t-sm transition-all duration-300 shadow-sm"
                          style={{ height: `${admHeight}px` }}
                          title={`${d.admissions} Admissions`}
                        ></div>
                        <div 
                          className="w-3.5 bg-[#15803D] hover:opacity-90 rounded-t-sm transition-all duration-300 shadow-sm"
                          style={{ height: `${disHeight}px` }}
                          title={`${d.discharges} Discharges`}
                        ></div>
                      </div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1">{d.day}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-[1.5rem] p-5 shadow">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-4">Next Patient in Queue</h4>
            {nextAppt ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center font-bold text-[#4DA3D4] text-xl border">
                    {getInitials(nextAppt.name)}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{nextAppt.name}</div>
                    <div className="text-xs text-gray-500">MBN- {nextAppt.patientCode}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      Age: {nextPatient?.age || 'N/A'} • {nextPatient?.sex || 'N/A'}
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-gray-500 border-t border-gray-100 pt-3">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Appt. Time</div>
                    <div className="font-semibold text-gray-800 mt-0.5">{nextAppt.time}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Last Visit</div>
                    <div className="font-semibold text-gray-800 mt-0.5">{lastVisitDate}</div>
                  </div>
                </div>
                <button 
                  onClick={() => navigate(`/doctor/patients/${nextAppt.patientCode}/consultation`)}
                  className="mt-5 w-full bg-[#061E8A] hover:opacity-90 text-white py-3 rounded-lg font-semibold transition-colors outline-none"
                >
                  Start Consultation
                </button>
              </>
            ) : (
              <div className="text-center text-gray-400 italic py-4">
                No patients waiting in queue today.
              </div>
            )}
          </div>

          <div className="h-[320px]">
            <CalendarWidget />
          </div>

          <div className="bg-white rounded-[1.5rem] p-5 shadow">
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-4 h-4 text-[#061E8A]" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <h4 className="text-sm font-bold text-gray-800">Clinical Insights</h4>
            </div>
            <ul className="text-xs text-gray-600 list-disc pl-5 space-y-2">
              {clinicalInsights.map((insight, idx) => (
                <li key={idx} className="leading-relaxed">{insight}</li>
              ))}
            </ul>
            <div className="mt-4 border-t border-gray-100 pt-3">
              <button 
                onClick={() => navigate('/doctor/patients')}
                className="text-xs text-[#061E8A] font-bold hover:underline flex items-center gap-0.5 outline-none"
              >
                View Full Insights <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default Dashboard;