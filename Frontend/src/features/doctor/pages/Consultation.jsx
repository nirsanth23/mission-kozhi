import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ClipboardList, Pill, FlaskConical, Stethoscope, Clock,
  CheckCircle, AlertTriangle, FileText, ArrowLeft, User, Users,
  Activity, Heart, Thermometer, ChevronRight, Phone, Accessibility, Calendar
} from 'lucide-react';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { updateDoctorAppointment, getDoctorAppointments, getTodaysRemainingAppointments, updateOpdAppointmentStatus } from '../api/appointmentsApi';
import { createConsultationVisit, saveVisitConsultation, addVisitNote } from '../api/patientVisitsApi';
import { dischargePatient } from '../api/inpatientApi';
import axios from 'axios';
import Swal from '../utils/DoctorSwal';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  } catch { return {}; }
};

export default function Consultation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [storedOngoing] = useState(() => {
    try {
      const stored = localStorage.getItem('ongoingConsultation');
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  });

  const isCurrentPatient = storedOngoing && (storedOngoing.patientId === id || storedOngoing.patientId === Number(id));

  const appointmentId = location.state?.appointmentId || (isCurrentPatient ? storedOngoing.appointmentId : null) || null;
  const fromLabel = location.state?.fromLabel || (isCurrentPatient ? storedOngoing.fromLabel : 'Appointments');
  const fromPath = location.state?.fromPath || (isCurrentPatient ? storedOngoing.fromPath : '/doctor/appointments');
  const isOpd = location.state?.isOpd || (isCurrentPatient ? storedOngoing.isOpd : false) || false;

  const [visitNotes, setVisitNotes] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Surgery Tracking State
  const [activeSurgery, setActiveSurgery] = useState(null);
  const [surgeryDurationStr, setSurgeryDurationStr] = useState('');

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [visitId, setVisitId] = useState(() => {
    return location.state?.visitId || (isCurrentPatient ? storedOngoing.visitId : null) || null;
  });
  const [sessionStartTime, setSessionStartTime] = useState(() => {
    try {
      const stored = localStorage.getItem('ongoingConsultation');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.patientId === id || parsed.patientId === Number(id)) {
          return parsed.startTime || Date.now();
        }
      }
    } catch (e) {}
    return Date.now();
  });

  const initializingRef = useRef(false);

  const activity = location.state?.consultationActivity || {};
  const [chiefComplaint, setChiefComplaint] = useState(activity.chiefComplaint || '');
  const [symptoms, setSymptoms] = useState(activity.symptoms || '');
  const [diagnosis, setDiagnosis] = useState(activity.diagnosis || '');
  const [treatmentPlan, setTreatmentPlan] = useState(activity.treatmentPlan || '');
  const [notes, setNotes] = useState(activity.notes || '');
  const [vitals, setVitals] = useState(activity.vitals || { bp: '', pulse: '', temp: '', spo2: '' });
  const [saving, setSaving] = useState(false);

  // Activity tracking
  const [activities, setActivities] = useState([]);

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
    } catch (err) {
      console.error(`Failed to ${action} surgery`, err);
      Swal.fire('Error', `Failed to ${action} surgery. Please try again.`, 'error');
    }
  };

  // Timer
  useEffect(() => {
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - sessionStartTime) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [sessionStartTime]);

  const formatElapsed = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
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
        await dischargePatient(id, visitId);
        Swal.fire('Discharged', 'Patient has been successfully discharged.', 'success');
        setPatient(prev => ({ ...prev, isInpatient: false }));
      } catch (err) {
        Swal.fire('Error', 'Failed to discharge patient. Please try again.', 'error');
      }
    }
  };

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        const { getDoctorPatient } = await import('../api/patientsApi');
        const data = await getDoctorPatient(id);
        setPatient(data || { id, patientCode: `P${String(id).padStart(3, '0')}`, name: 'Unknown Patient' });
        
        if (data?.patientCode) {
          try {
            const h = getAuthHeader();
            const config = h.Authorization ? { headers: h } : { headers: {} };
            const surgRes = await axios.get(`/api/admin/surgeries/patient/${data.patientCode}`, config);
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
        setLoading(false);
      } catch (err) {
        console.error('Error fetching patient:', err);
        setPatient({ id, patientCode: `P${String(id).padStart(3, '0')}`, name: 'Unknown Patient' });
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [id]);

  // Load doctor
  useEffect(() => {
    getDoctorProfile().then(res => {
      setDoctor(res || { doctorCode: 'DOC-001', fullName: 'Doctor' });
    }).catch(() => {
      setDoctor({ doctorCode: 'DOC-001', fullName: 'Doctor' });
    });
  }, []);

  // Create consultation visit in backend
  useEffect(() => {
    if (!patient || !doctor || visitId || initializingRef.current) return;

    initializingRef.current = true;
    const initVisit = async () => {
      try {
        const payload = {
          patientCode: patient.patientCode || patient.id,
          doctorCode: doctor.doctorCode || `D${String(doctor.id || '001').padStart(3, '0')}`,
          visitType: 'Consultation'
        };
        console.log("Creating consultation with payload:", payload);
        const newVisit = await createConsultationVisit(payload);
        if (newVisit?.visitId) {
          setVisitId(newVisit.visitId);
          // Set ongoing consultation in local storage with visitId
          localStorage.setItem('ongoingConsultation', JSON.stringify({
            patientId: patient.patientCode || patient.id,
            patientName: patient.name || patient.patientName || patient.fullName || 'Unknown Patient',
            path: location.pathname,
            startTime: sessionStartTime,
            fromLabel,
            fromPath,
            appointmentId,
            visitId: newVisit.visitId
          }));
        }
        window.dispatchEvent(new Event('consultationStatusChanged'));

      } catch (err) {
        console.error('Failed to initialize consultation visit:', err);
        initializingRef.current = false;
      }
    };

    initVisit();
  }, [patient, doctor, visitId, location.pathname]);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleCancelSession = async () => {
    const result = await Swal.fire({
      title: 'Cancel Consultation?',
      text: 'This will end the session without saving notes or time duration.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, Cancel',
    });

    if (!result.isConfirmed) return;

    let finalAppointmentId = appointmentId;
    if (!finalAppointmentId) {
      try {
        const apps = await getDoctorAppointments(doctor?.doctorCode);
        const todays = getTodaysRemainingAppointments(apps);
        const myAppt = todays.find(a => (a.patientId === patient?.patientCode || a.patientId === patient?.id || a.patientCode === patient?.patientCode));
        if (myAppt) finalAppointmentId = myAppt.id || myAppt.appointmentId;
      } catch (e) {}
    }

    if (finalAppointmentId) {
      try {
        await updateDoctorAppointment(finalAppointmentId, { status: 'Cancelled' });
      } catch (err) {
        console.error('Failed to cancel appointment:', err);
      }
    }

    localStorage.removeItem('ongoingConsultation');
    window.dispatchEvent(new Event('consultationStatusChanged'));
    navigate(fromPath);
  };

  const handleEndSession = async () => {
    // Validation check: ensure notes are entered
    if (!chiefComplaint.trim() && !symptoms.trim() && !diagnosis.trim()) {
      Swal.fire({
        title: 'Notes Required',
        text: 'Consultation notes must be entered before completing the session.',
        icon: 'warning',
        confirmButtonColor: '#061E8A',
      });
      return;
    }

    const result = await Swal.fire({
      title: 'Complete Consultation?',
      text: 'This will mark the session as complete.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Yes, Complete',
    });

    if (!result.isConfirmed) return;

    setSaving(true);
    try {
      let finalAppointmentId = appointmentId;
      if (!finalAppointmentId) {
        try {
          const apps = await getDoctorAppointments(doctor?.doctorCode);
          const todays = getTodaysRemainingAppointments(apps);
          const myAppt = todays.find(a => (a.patientId === patient?.patientCode || a.patientId === patient?.id || a.patientCode === patient?.patientCode));
          if (myAppt) finalAppointmentId = myAppt.id || myAppt.appointmentId;
        } catch (e) {}
      }

      // Update appointment status
      if (isOpd && finalAppointmentId) {
        try {
          await updateOpdAppointmentStatus(finalAppointmentId, 'Completed');
        } catch(e) {
          console.error('Failed to update OPD status to Completed:', e);
          throw e; // Throw so the outer catch can catch it and show error Swal
        }
      } else if (finalAppointmentId) {
        await updateDoctorAppointment(finalAppointmentId, { status: 'Completed' });
      }

      if (visitId) {
        await saveVisitConsultation(visitId, { diagnosis, status: 'Completed' });
        
        const combinedNotes = [chiefComplaint, symptoms, diagnosis, treatmentPlan, notes, `Duration: ${formatElapsed(elapsed)}`].filter(Boolean).join(' | ');
        if (combinedNotes) {
          await addVisitNote(visitId, { noteText: combinedNotes, attachments: [] });
        }
      }

      // Clear ongoing consultation from storage
      localStorage.removeItem('ongoingConsultation');
      window.dispatchEvent(new Event('consultationStatusChanged'));

      Swal.fire({
        title: 'Session Complete',
        text: 'Consultation has been recorded successfully.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
      });

      navigate(fromPath);
    } catch (err) {
      console.error('Error ending session:', err);
      Swal.fire('Error', 'Failed to end session. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    // Validation check: ensure notes are entered
    if (!chiefComplaint.trim() && !symptoms.trim() && !diagnosis.trim()) {
      Swal.fire({
        title: 'Notes Required',
        text: 'Consultation notes must be entered before saving.',
        icon: 'warning',
        confirmButtonColor: '#061E8A',
      });
      return;
    }

    setSaving(true);
    try {
      const combinedNotes = [chiefComplaint, symptoms, diagnosis, `Duration: ${formatElapsed(elapsed)}`].filter(Boolean).join(' | ');
      
      let finalAppointmentId = appointmentId;
      if (!finalAppointmentId) {
        try {
          const apps = await getDoctorAppointments(doctor?.doctorCode);
          const todays = getTodaysRemainingAppointments(apps);
          const myAppt = todays.find(a => (a.patientId === patient?.patientCode || a.patientId === patient?.id || a.patientCode === patient?.patientCode));
          if (myAppt) finalAppointmentId = myAppt.id || myAppt.appointmentId;
        } catch (e) {}
      }

      if (finalAppointmentId) {
        await updateDoctorAppointment(finalAppointmentId, {
          notes: combinedNotes,
          diagnosis: diagnosis,
        });
      }

      if (visitId) {
        await saveVisitConsultation(visitId, { diagnosis, status: 'In Progress' });
        if (combinedNotes) {
          await addVisitNote(visitId, { noteText: combinedNotes, attachments: [] });
        }
      }
      
      Swal.fire({ title: 'Saved', text: 'Consultation notes saved.', icon: 'success', timer: 1200, showConfirmButton: false });
    } catch (err) {
      Swal.fire('Error', 'Failed to save notes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-[#061E8A] border-t-transparent" />
      </div>
    );
  }

  const patientName = patient?.name || patient?.patientName || 'Unknown Patient';
  const patientId = patient?.patientId || id;

  return (
    <div className="flex flex-col gap-6 pb-10">

      {/* Breadcrumb & Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={fromPath} className="hover:text-[#061E8A] transition-colors">{fromLabel}</Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">Active Consultation</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Active Consultation
          </h1>
          <p className="text-sm text-gray-500 mt-1">Session with <span className="font-semibold text-gray-700">{patientName}</span></p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-[#FFF4E5] px-4 py-2 rounded-xl">
            <Clock size={16} className="text-[#FF9800]" />
            <span className="text-[13px] font-bold text-[#FF9800] tabular-nums">{formatElapsed(elapsed)}</span>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* LEFT: Patient Info + Vitals */}
        <div className="lg:col-span-4 flex flex-col gap-5">

          {/* Patient Card */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#4DA3D4] font-bold text-lg border border-gray-200">
                {getInitials(patientName)}
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-gray-900">{patientName}</h3>
                <p className="text-[12px] text-gray-400 font-semibold mt-0.5">ID: {patientId}</p>
                {patient?.gender && <p className="text-[11px] text-gray-400 font-medium mt-0.5">{patient.gender} • {patient.age || '—'} yrs</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Mobile', value: patient?.mobileNumber || '—', icon: Phone },
                { label: 'Email', value: patient?.email || '—', icon: FileText },
                { label: 'Blood', value: patient?.bloodGroup || '—', icon: Heart },
                { label: 'Allergies', value: patient?.allergies || 'None', icon: AlertTriangle },
              ].map((item) => (
                <div key={item.label} className="bg-gray-50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <item.icon size={12} className="text-gray-400" />
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{item.label}</span>
                  </div>
                  <p className="text-[12px] font-semibold text-gray-700 truncate">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions Component */}
          <div className="bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100 flex-1">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-4">Quick Actions</h4>
            <div className="flex flex-col gap-3">
              {(() => {
                let surgeryAction = { label: 'Schedule Surgery', icon: Calendar, path: `/doctor/patients/${id}/schedule-surgery`, color: 'text-[#9333EA]' };
                if (activeSurgery) {
                  if (activeSurgery.status === 'Scheduled') {
                    surgeryAction = { label: 'Start Surgery', icon: Activity, action: () => handleSurgeryAction('start'), color: 'text-amber-600', disabled: !patient?.isInpatient };
                  } else if (activeSurgery.status === 'In Progress') {
                    surgeryAction = { label: `End Surgery (${surgeryDurationStr})`, icon: CheckCircle, action: () => handleSurgeryAction('end'), color: 'text-red-600' };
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
                          fromLabel: 'Consultation',
                          fromPath: `/doctor/patients/${id}/consultation`,
                          appointmentId: appointmentId,
                          visitId: visitId,
                          breadcrumbs: [
                            { label: 'Doctor', path: '/doctor/dashboard' },
                            { label: fromLabel, path: fromPath },
                            { label: 'Consultation', path: `/doctor/patients/${id}/consultation` }
                          ]
                        }
                      });
                    }
                  }}
                  className={`flex items-center gap-3 p-3.5 bg-gray-50 rounded-xl transition-all text-left border border-gray-100 group ${action.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}`}
                >
                  <div className={`p-2 bg-white rounded-lg shadow-sm border border-gray-100 transition-transform ${action.disabled ? '' : 'group-hover:scale-105'} ${action.disabled ? 'text-gray-400' : action.color}`}>
                    <action.icon size={18} strokeWidth={2.5} />
                  </div>
                  <span className={`font-bold text-[14px] ${action.disabled ? 'text-gray-400' : 'text-gray-800 group-hover:text-gray-900'}`}>{action.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Consultation Form */}
        <div className="lg:col-span-8 flex flex-col gap-5">

          {/* Session banner */}
          <div className="bg-gradient-to-r from-[#061E8A] to-[#0D47A1] rounded-[1.5rem] p-5 text-white flex items-center justify-between shadow">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Stethoscope size={20} className="text-white" />
              </div>
              <div>
                <h3 className="text-[15px] font-bold">Active Consultation Session</h3>
                <p className="text-[12px] text-white/70 mt-0.5">
                  Dr. {doctor?.fullName || 'Doctor'} • {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">Live</span>
            </div>
          </div>

          {/* Vitals */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100">
            <h4 className="text-[13px] font-bold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Activity size={14} className="text-[#061E8A]" />
              Vitals
            </h4>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Blood Pressure', key: 'bp', placeholder: '120/80', icon: Heart, unit: 'mmHg' },
                { label: 'Pulse Rate', key: 'pulse', placeholder: '72', icon: Activity, unit: 'bpm' },
                { label: 'Temperature', key: 'temp', placeholder: '98.6', icon: Thermometer, unit: '°F' },
                { label: 'SpO₂', key: 'spo2', placeholder: '98', icon: Activity, unit: '%' },
              ].map((v) => (
                <div key={v.key} className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{v.label}</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={vitals[v.key]}
                      onChange={(e) => setVitals(prev => ({ ...prev, [v.key]: e.target.value }))}
                      placeholder={v.placeholder}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] pr-12"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400">{v.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consultation Form */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
              <h4 className="text-[15px] font-bold text-gray-900 flex items-center gap-2">
                <FileText size={16} className="text-[#061E8A]" />
                Consultation Notes
              </h4>
            </div>

            <div className="flex flex-col gap-5">
              {/* Chief Complaint */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Chief Complaint</label>
                <input
                  type="text"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="Patient's primary concern..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] placeholder:text-gray-400"
                />
              </div>

              {/* Symptoms */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Symptoms & History</label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Describe presenting symptoms, duration, and relevant history..."
                  rows={3}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] resize-none placeholder:text-gray-400"
                />
              </div>

              {/* Diagnosis */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Diagnosis</label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="Clinical diagnosis or differential..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] placeholder:text-gray-400"
                />
              </div>

            </div>
          </div>

          {/* Footer actions */}
          <div className="flex justify-between items-center bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100">
            <button
              onClick={() => navigate(fromPath)}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-bold text-[12px] transition-colors outline-none bg-transparent"
            >
              <ArrowLeft size={14} />
              Back to {fromLabel}
            </button>
            <div className="flex items-center gap-3">
              <button
                onClick={handleEndSession}
                disabled={saving}
                className="bg-[#061E8A] hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold text-[12px] transition-all shadow-sm outline-none disabled:opacity-50"
              >
                Complete & Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
