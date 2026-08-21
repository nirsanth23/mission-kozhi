import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, Plus, Microscope, Clipboard, AlertTriangle, Stethoscope, Bed, Pill, CheckCircle2, UserPlus, ArrowRight, Activity, ChevronRight, Clock, User, Users, FlaskConical, Calendar, ClipboardList, CheckCircle, PlayCircle, StopCircle , FileText } from 'lucide-react';
import { getDoctorPatient, getDoctorPatients } from '../api/patientsApi';
import { dischargePatient } from '../api/inpatientApi';
import { getPatientTimeline, createConsultationVisit, saveVisitConsultation } from '../api/patientVisitsApi';
import { getObservationsByPatient } from '../api/observationsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorsDirectory } from '../api/doctorReferralsApi';
import { updateDoctorAppointment } from '../api/appointmentsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';
import axios from 'axios';
import Swal from '../utils/DoctorSwal';

const getAuthHeader = () => {
  try {
    const raw = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
    const session = raw ? JSON.parse(raw) : null;
    return session?.token
      ? { headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } }
      : { headers: { 'Content-Type': 'application/json' } };
  } catch { return { headers: { 'Content-Type': 'application/json' } }; }
};

const formatSafeDate = (value) => {
  if (!value) return '-';
  // Handle Java LocalDateTime serialized as array [year, month, day, hour, minute, second]
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, min = 0, s = 0] = value;
    return new Date(y, m - 1, d, h, min, s).toLocaleString();
  }
  // Handle ISO string
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);
  const [latestObservation, setLatestObservation] = useState(null);
  const [nurseVitals, setNurseVitals] = useState(null);
  const [doctorNameByCode, setDoctorNameByCode] = useState({});
  const [rosterPatients, setRosterPatients] = useState([]);
  const [ongoingConsultation, setOngoingConsultation] = useState(null);
  const [doctorCode, setDoctorCode] = useState('');
  
  // Surgery Tracking State
  const [activeSurgery, setActiveSurgery] = useState(null);
  const [surgeryDurationStr, setSurgeryDurationStr] = useState('');

  useEffect(() => {
    const updateSession = () => {
      const stored = localStorage.getItem('ongoingConsultation');
      setOngoingConsultation(stored ? JSON.parse(stored) : null);
    };
    updateSession();
    window.addEventListener('consultationStatusChanged', updateSession);
    return () => window.removeEventListener('consultationStatusChanged', updateSession);
  }, []);

  // Group visits by date
  const groupedHistoryByDate = useMemo(() => {
    return visits.reduce((acc, event) => {
      let dateStr = '';
      if (Array.isArray(event.timestamp)) {
        const [y, m, d] = event.timestamp;
        dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      } else if (event.timestamp) {
        const tsStr = String(event.timestamp);
        if (tsStr.includes('T')) {
          dateStr = tsStr.split('T')[0];
        } else if (tsStr.includes(' ')) {
          dateStr = tsStr.split(' ')[0];
        } else {
          try {
            const d = new Date(event.timestamp);
            dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          } catch (_) {
            dateStr = tsStr || 'Unknown Date';
          }
        }
      } else {
        dateStr = 'Unknown Date';
      }
      
      if (!acc[dateStr]) acc[dateStr] = [];
      acc[dateStr].push(event);
      return acc;
    }, {});
  }, [visits]);

  const uniqueHistoryDates = useMemo(() => {
    return Object.keys(groupedHistoryByDate).sort((a, b) => b.localeCompare(a));
  }, [groupedHistoryByDate]);

  const handleStartSession = async () => {
    if (!patient) return;
    try {
      Swal.fire({
        title: 'Starting consultation...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
      });

      const docProfile = doctorCode || 'D001';
      const visitRes = await createConsultationVisit({
        patientCode: patient.patientCode,
        doctorCode: docProfile,
        visitType: 'consultation'
      });
      const visitId = visitRes.visitId || visitRes.id;

      localStorage.setItem('ongoingConsultation', JSON.stringify({
        patientId: id,
        patientName: patient.fullName || patient.name,
        visitId: visitId,
        path: `/doctor/patients/${id}`
      }));
      window.dispatchEvent(new Event('consultationStatusChanged'));
      Swal.close();
    } catch (e) {
      console.error('Failed to start session:', e);
      Swal.fire('Error', 'Could not start active session.', 'error');
    }
  };

  const handleCompleteSession = async () => {
    if (!ongoingConsultation) return;
    
    const result = await Swal.fire({
      title: 'Complete Active Session?',
      text: 'Are you sure you want to end this consultation session?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, complete it'
    });

    if (result.isConfirmed) {
      try {
        await saveVisitConsultation(ongoingConsultation.visitId, {
          diagnosis: 'Consultation completed',
          status: 'Completed'
        });

        if (ongoingConsultation.appointmentId) {
          try {
            await updateDoctorAppointment(ongoingConsultation.appointmentId, { status: 'completed' });
          } catch (appErr) {
            console.error('Failed to update appointment status to completed:', appErr);
          }
        }

        localStorage.removeItem('ongoingConsultation');
        window.dispatchEvent(new Event('consultationStatusChanged'));
        
        // Reload visits timeline
        if (patient?.patientCode) {
          const timelineData = await getPatientTimeline(patient.patientCode);
          setVisits(timelineData);
        }

        Swal.fire('Success', 'Session marked as completed successfully.', 'success');
      } catch (err) {
        console.error('Failed to complete session:', err);
        Swal.fire('Error', 'Failed to save session completion.', 'error');
      }
    }
  };

  const handleDischarge = async () => {
    const result = await Swal.fire({
      title: 'Discharge Patient?',
      text: 'Are you sure you want to discharge this inpatient? This will clear their bed and update their status.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#BA1A1A',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, Discharge'
    });

    if (result.isConfirmed) {
      try {
        const visitId = visits[0]?.referenceId || null;
        await dischargePatient(id, visitId);
        Swal.fire('Discharged', 'Patient has been successfully discharged.', 'success');
        setPatient(prev => ({ ...prev, isInpatient: false }));
      } catch (err) {
        Swal.fire('Error', 'Failed to discharge patient. Please try again.', 'error');
      }
    }
  };


  useEffect(() => {
    const loadPatientData = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
        
        // Fetch patient visits
        if (data?.patientCode) {
          const timelineData = await getPatientTimeline(data.patientCode);
          setVisits(timelineData);
          
          // Fetch active surgeries
          try {
            const surgRes = await axios.get(`/api/admin/surgeries/patient/${data.patientCode}`, getAuthHeader());
            const active = surgRes.data.find(s => s.status === 'Scheduled' || s.status === 'In Progress');
            setActiveSurgery(active || null);
            
            if (active && active.status === 'In Progress') {
              const currentOngoing = localStorage.getItem('ongoingSurgery');
              if (!currentOngoing) {
                localStorage.setItem('ongoingSurgery', JSON.stringify({
                  patientId: id,
                  surgeryId: active.id,
                  startTime: active.actualStartTime ? new Date(active.actualStartTime).getTime() : new Date().getTime(),
                  path: `/doctor/patients/${id}`
                }));
                window.dispatchEvent(new Event('surgeryStatusChanged'));
              }
            } else if (!active || active.status !== 'In Progress') {
               const currentOngoing = localStorage.getItem('ongoingSurgery');
               if (currentOngoing) {
                  const parsed = JSON.parse(currentOngoing);
                  if (parsed.patientId === id) {
                      localStorage.removeItem('ongoingSurgery');
                      window.dispatchEvent(new Event('surgeryStatusChanged'));
                  }
               }
            }
          } catch (err) {
            console.error('Failed to fetch surgeries for patient', err);
          }
        }
      } catch (loadError) {
        setPatient(null);
        setVisits([]);
      } finally {
        setLoading(false);
      }
    };

    loadPatientData();
  }, [id]);

  useEffect(() => {
    let intervalId;
    if (activeSurgery?.status === 'In Progress' && activeSurgery.actualStartTime) {
      const startTime = new Date(activeSurgery.actualStartTime).getTime();
      intervalId = setInterval(() => {
        const now = new Date().getTime();
        const diff = now - startTime;
        if (diff < 0) {
          setSurgeryDurationStr('00:00:00');
          return;
        }
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setSurgeryDurationStr(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
      }, 1000);
    } else {
      setSurgeryDurationStr('');
    }
    return () => clearInterval(intervalId);
  }, [activeSurgery]);

  const handleSurgeryAction = async (action) => {
    if (!activeSurgery) return;
    try {
      const isStart = action === 'start';
      let notes = '';
      if (action === 'end') {
        const result = await Swal.fire({
          title: 'Complete Surgery?',
          message: '<p style="margin-bottom: 12px; font-size: 14px;">Please enter your observations and notes for this surgery.</p>',
          icon: 'question',
          showCancelButton: true,
          confirmButtonColor: '#DC2626',
          cancelButtonColor: '#6B7280',
          confirmButtonText: 'Confirm & End',
          width: '600px',
          showInputTextarea: true,
          textareaPlaceholder: 'Enter observations and notes here...'
        });
        
        if (result.isConfirmed) {
          notes = result.value;
        } else {
          return;
        }
      } else {
        const result = await Swal.fire({
          title: 'Begin Surgery?',
          icon: 'question',
          showCancelButton: true,
          confirmButtonColor: '#D97706',
          cancelButtonColor: '#6B7280',
          confirmButtonText: 'Yes'
        });
        if (!result.isConfirmed) return;
      }
        const endpoint = `/api/admin/surgeries/${activeSurgery.id}/${action}`;
        const payload = action === 'end' ? { observationNotes: notes } : {};
        const res = await axios.put(endpoint, payload, getAuthHeader());
        setActiveSurgery(res.data);
        
        if (isStart) {
          localStorage.setItem('ongoingSurgery', JSON.stringify({
            patientId: id,
            surgeryId: activeSurgery.id,
            startTime: new Date().getTime(),
            path: `/doctor/patients/${id}`
          }));
        } else {
          localStorage.removeItem('ongoingSurgery');
        }
        window.dispatchEvent(new Event('surgeryStatusChanged'));
        
        // Reload timeline to get the new logs
        if (patient?.patientCode) {
          const timelineData = await getPatientTimeline(patient.patientCode);
          setVisits(timelineData);
        }
        window.dispatchEvent(new Event('surgeryStatusChanged'));
      } catch (err) {
        console.error(`Failed to ${action} surgery`, err);
        Swal.fire('Error', `Failed to ${action} surgery. Please try again.`, 'error');
      }
  };

  useEffect(() => {
    const loadObservations = async () => {
      try {
        if (patient?.patientCode) {
          const observationsData = await getObservationsByPatient(patient.patientCode);
          if (observationsData && observationsData.length > 0) {
            setLatestObservation(observationsData[0]);
          }
        }
      } catch (error) {
        setLatestObservation(null);
      }
    };

    loadObservations();
  }, [patient?.patientCode]);

  useEffect(() => {
    const loadNurseVitals = async () => {
      try {
        if (patient?.patientCode) {
          const res = await axios.get(`/api/nurse/vitals/patient/${patient.patientCode}`, getAuthHeader());
          if (res.data && res.data.length > 0) {
            setNurseVitals(res.data[0]);
          }
        }
      } catch (error) {
        setNurseVitals(null);
      }
    };

    loadNurseVitals();
  }, [patient?.patientCode]);

  useEffect(() => {
    const loadDoctorDirectory = async () => {
      try {
        const [directory, currentDoctor, rosterData] = await Promise.all([
          getDoctorsDirectory(),
          getDoctorProfile().catch(() => null),
          getDoctorPatients().catch(() => []),
        ]);

        // Ensure the logged-in doctor is resolvable even if not present in list endpoints.
        if (currentDoctor?.doctorCode && currentDoctor?.fullName) {
          directory[currentDoctor.doctorCode] = currentDoctor.fullName;
          setDoctorCode(currentDoctor.doctorCode);
        }

        setDoctorNameByCode(directory);
        setRosterPatients(rosterData);
      } catch (_) {
        setDoctorNameByCode({});
        setRosterPatients([]);
      }
    };

    loadDoctorDirectory();
  }, []);


  const handleUrgentEscalation = () => {
    Swal.fire({
      title: 'Urgent Escalation Bypass',
      html: `
        <div class="text-left text-sm space-y-4">
          <p class="text-gray-500">Please provide authentication signature and code to initiate rapid response team transfer.</p>
          <div>
            <label class="block text-xs font-bold text-gray-500 mb-1 uppercase">Digital Signature (Doctor Code)</label>
            <input id="escalation-signature" type="text" class="swal2-input m-0 w-full" placeholder="e.g., HMS-DOC-002" />
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-500 mb-1 uppercase">Reason Code</label>
            <input id="escalation-reason" type="text" class="swal2-input m-0 w-full" placeholder="e.g., CODE_BLUE_BYPASS" />
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonColor: '#D84B4B',
      confirmButtonText: 'Authorize Transfer',
      preConfirm: () => {
        const signature = document.getElementById('escalation-signature').value;
        const reason = document.getElementById('escalation-reason').value;
        if (!signature || !reason) {
          Swal.showValidationMessage('Both signature and reason code are required');
        }
        return { signature, reason };
      }
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: 'Escalation Successful!',
          text: `Telemetry data transferred to Rapid Response Team. Authorization code logged under ${result.value.signature}.`,
          icon: 'success',
          confirmButtonColor: '#061E8A'
        });
      }
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading Patient...</h2>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
        <Link to="/doctor/patients" className="text-[#4DA3D4] hover:underline font-medium">Return to Patients List</Link>
      </div>
    );
  }

  const breadcrumbLabel = location.state?.fromLabel || 'Patients';
  const breadcrumbPath = location.state?.fromPath || '/doctor/patients';

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER ================= */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={breadcrumbPath} className="hover:text-[#061E8A] transition-colors">{breadcrumbLabel}</Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">Patient Details</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            {patient.patientCode}-{patient.name}
          </h1>
        </div>
      </div>

      {/* ================= ACTIVE SESSION BANNER ================= */}
      {ongoingConsultation && ongoingConsultation.patientId === id && (
        <div className="bg-[#FFF4E5] border border-[#FFB74D] rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-[#E65100] animate-pulse shrink-0"></div>
            <div>
              <p className="text-sm font-bold text-[#E65100]">Active Session in Progress</p>
              <p className="text-xs text-gray-500 mt-0.5">Every action performed will be logged under this visit session.</p>
            </div>
          </div>
          <button
            onClick={handleCompleteSession}
            className="bg-[#E65100] hover:bg-[#D84315] text-white px-4 py-2 rounded-xl font-bold text-xs transition-colors shrink-0 outline-none cursor-pointer"
          >
            Complete Session
          </button>
        </div>
      )}

      {/* ================= MAIN CONTENT GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
        
        {/* LEFT COLUMN: Patient Info, Chart, Diagnosis, Specialist, Timeline */}
        <div className="flex flex-col gap-8">
          
          {/* Patient Profile Information Card */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 flex flex-col gap-6">
            
            {/* Upper profile section */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="flex items-start gap-5">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-[84px] h-[84px] rounded-full overflow-hidden bg-gray-100 border border-gray-200 shadow-xs">
                    <User className="w-full h-full p-4 text-[#061E8A] bg-blue-50/50" />
                  </div>
                </div>
                
                <div>
                  <h2 className="font-extrabold text-[20px] text-gray-900 leading-tight">{patient.fullName}</h2>
                  <p className="text-gray-400 text-[12.5px] font-semibold mt-1">
                    ID: {patient.patientCode} • {patient.age && patient.age !== '-' ? `${patient.age} Years` : 'N/A'} • {patient.sex}
                  </p>
                  <p className="text-gray-400 text-[11px] font-medium mt-1">{patient.email}</p>
                </div>
              </div>

            </div>

            {/* Lower Vitals Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 border-t border-gray-100 pt-6">
              
              {/* Heart Rate */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Heart Rate</span>
                  <p className="text-[18px] font-extrabold text-gray-900 mt-1 leading-none">
                    {nurseVitals?.heartRate || 'Not Recorded'} {nurseVitals?.heartRate && <span className="text-[10px] font-medium text-gray-400">BPM</span>}
                  </p>
                </div>
              </div>

              {/* Temperature */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Temperature</span>
                  <p className="text-[18px] font-extrabold text-gray-900 mt-1 leading-none">
                    {nurseVitals?.temperature || 'Not Recorded'} {nurseVitals?.temperature && <span className="text-[10px] font-medium text-gray-400">°C</span>}
                  </p>
                </div>
              </div>

              {/* BP */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Blood Pressure</span>
                  <p className="text-[18px] font-extrabold text-gray-900 mt-1 leading-none">
                    {nurseVitals?.bloodPressure || 'Not Recorded'} {nurseVitals?.bloodPressure && <span className="text-[10px] font-medium text-gray-400">mmHg</span>}
                  </p>
                </div>
              </div>

              {/* Glucose */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Glucose</span>
                  <p className="text-[18px] font-extrabold text-gray-900 mt-1 leading-none">
                    {nurseVitals?.glucose || 'Not Recorded'} {nurseVitals?.glucose && <span className="text-[10px] font-medium text-gray-400">mg/dL</span>}
                  </p>
                </div>
              </div>

              {/* SpO2 */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">SPO2</span>
                  <p className="text-[18px] font-extrabold text-gray-900 mt-1 leading-none">
                    {nurseVitals?.spo2 || 'Not Recorded'} {nurseVitals?.spo2 && <span className="text-[10px] font-medium text-gray-400">%</span>}
                  </p>
                </div>
              </div>

            </div>

          </div>




          {/* Medical History & Visits Timeline */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <h3 className="text-[16px] font-bold text-gray-900 mb-6 tracking-tight">Medical History & Visits</h3>
            {uniqueHistoryDates.length === 0 ? (
              <p className="text-gray-500 text-[13.5px] font-semibold italic">No previous history or visits found.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {uniqueHistoryDates.map((dateStr) => {
                  const events = groupedHistoryByDate[dateStr];
                  let displayDate = dateStr;
                  try {
                    const [y, m, d] = dateStr.split('-').map(Number);
                    displayDate = new Date(y, m - 1, d).toLocaleDateString(undefined, {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    });
                  } catch (_) {}
                  
                  return (
                    <button
                      key={dateStr}
                      onClick={() => navigate(`/doctor/patients/${patient.id}/history/${dateStr}`, {
                        state: {
                          fromLabel: 'Patient Details',
                          fromPath: location.pathname,
                          dateStr,
                          displayDate,
                          events,
                          patient
                        }
                      })}
                      className="flex items-center justify-between w-full p-5 bg-gray-50 hover:bg-gray-100 rounded-2xl border border-gray-150 shadow-xs hover:border-blue-200 transition-all text-left outline-none cursor-pointer group"
                    >
                      <div>
                        <h4 className="font-extrabold text-[15px] text-gray-900 group-hover:text-[#061E8A] transition-colors">{displayDate}</h4>
                        <p className="text-gray-400 text-[12px] font-semibold mt-1">
                          {events.length} {events.length === 1 ? 'Activity' : 'Activities'} logged
                        </p>
                      </div>
                      <div className="text-[#061E8A] bg-white p-2.5 rounded-full border border-gray-200 group-hover:bg-[#EAF6FF] transition-all">
                        <ChevronRight size={16} strokeWidth={2.5} className="shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>


        </div>

        {/* RIGHT COLUMN: Urgent Escalation, Recent Lab Results, Patient Roster */}
        <div className="flex flex-col gap-6 w-full">
          
          {/* Consultation */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm relative z-10">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-3">Consultation</h4>
            <div className="flex flex-col gap-2">
              {
                (() => {
                  let surgeryAction = { label: 'Schedule Surgery', icon: Calendar, path: `/doctor/patients/${id}/schedule-surgery`, color: 'text-[#9333EA]' };
                  if (activeSurgery) {
                    if (activeSurgery.status === 'Scheduled') {
                      surgeryAction = { label: 'Start Surgery', icon: PlayCircle || Activity, action: () => handleSurgeryAction('start'), color: 'text-amber-600', disabled: !patient?.isInpatient };
                    } else if (activeSurgery.status === 'In Progress') {
                      surgeryAction = { label: `End Surgery (${surgeryDurationStr})`, icon: StopCircle || CheckCircle, action: () => handleSurgeryAction('end'), color: 'text-red-600' };
                    }
                  }
                  return [
                      { label: 'Add Medical Notes', icon: FileText, path: `/doctor/patients/${id}/medical-notes`, color: 'text-[#8B5CF6]' },
                      { label: 'Refer Specialist', icon: Users, path: `/doctor/patients/${id}/add-notes`, color: 'text-[#061E8A]' },
                    { label: 'Prescribe Medication', icon: Pill, path: `/doctor/patients/${id}/prescribe`, color: 'text-[#059669]' },
                    { label: 'Request Lab Test', icon: FlaskConical, path: `/doctor/patients/${id}/request-test`, color: 'text-[#D97706]' },
                    surgeryAction,
                    { label: 'Request Dressing', icon: ClipboardList, path: `/doctor/patients/${id}/request-dressing`, color: 'text-[#0EA5E9]' },
                    ...(patient?.isInpatient ? [
                      { label: 'Move Ward', icon: CheckCircle, path: `/doctor/patients/${id}/admit`, color: 'text-[#EF4444]' },
                      { label: 'Discharge Patient', icon: AlertTriangle, action: handleDischarge, color: 'text-[#BA1A1A]' }
                    ] : [
                      { label: 'Admit to Ward', icon: CheckCircle, path: `/doctor/patients/${id}/admit`, color: 'text-[#EF4444]' }
                    ])
                  ];
                })().map((action) => (
                <button
                  key={action.label}
                  type="button"
                  disabled={action.disabled}
                  onClick={() => {
                    if (action.action) {
                      action.action();
                    } else {
                      navigate(action.path, {
                        state: {
                          fromLabel: 'Patient Details',
                          fromPath: `/doctor/patients/${id}`,
                          breadcrumbs: [
                            ...(location.state?.breadcrumbs || [{ label: 'Doctor', path: '/doctor/dashboard' }]),
                            { label: 'Patient Details', path: `/doctor/patients/${id}` }
                          ],
                          isInpatient: patient?.isInpatient,
                          patientName: patient?.name,
                          visitId: (ongoingConsultation && ongoingConsultation.patientId === id) ? ongoingConsultation.visitId : null
                        }
                      });
                    }
                  }}
                  className={`flex items-center justify-between w-full p-3.5 bg-gray-50 rounded-xl transition-all text-left border border-gray-100 group ${action.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`}
                >
                  <div className="flex items-center gap-3">
                    <action.icon size={18} className={action.color} />
                    <span className={`text-[13px] font-bold ${action.disabled ? 'text-gray-400' : 'text-gray-700'}`}>{action.label}</span>
                  </div>
                  <ChevronRight size={14} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
                </button>
              ))}
            </div>
          </div>




        </div>

      </div>

    </div>
  );
};

export default PatientDetails;
