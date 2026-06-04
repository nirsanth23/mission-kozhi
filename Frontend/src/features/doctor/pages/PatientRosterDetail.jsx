import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Plus,
  Download,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  Activity,
  Heart,
  Thermometer,
  Wind,
  Droplets,
  Pill,
  FlaskConical,
  Image as ImageIcon,
  Users,
  ClipboardList
} from 'lucide-react';
import Swal from 'sweetalert2';
import { getDoctorProfile } from '../api/doctorProfileApi';

// ─── Shared mock patient dataset (mirrors ActivePatientRoster) ───
const MOCK_ROSTER_PATIENTS = [
  { id: 1, patientCode: 'HN12345', name: 'Priya Sharma', avatar: 'https://randomuser.me/api/portraits/women/44.jpg', triageStatus: 'High Risk', primaryCondition: 'Hypertension', lastInteraction: '15 May 2025 09:45 AM', assignedTeam: 'Cardiology Team', stability: 78, stabilityClass: 'Critical', gender: 'Female', age: 42 },
  { id: 2, patientCode: 'HN12521', name: 'Ramesh Patel', avatar: 'https://randomuser.me/api/portraits/men/32.jpg', triageStatus: 'Medium', primaryCondition: 'Type 2 Diabetes', lastInteraction: '15 May 2025 08:30 AM', assignedTeam: 'Endocrinology', stability: 64, stabilityClass: 'Monitoring', gender: 'Male', age: 52 },
  { id: 3, patientCode: 'HN12477', name: 'Anita Verma', avatar: 'https://randomuser.me/api/portraits/women/68.jpg', triageStatus: 'Low', primaryCondition: 'Asthma', lastInteraction: '14 May 2025 04:20 PM', assignedTeam: 'Pulmonology', stability: 85, stabilityClass: 'Stable', gender: 'Female', age: 29 },
  { id: 4, patientCode: 'HN12413', name: 'Suresh Nair', avatar: 'https://randomuser.me/api/portraits/men/45.jpg', triageStatus: 'Medium', primaryCondition: 'COPD', lastInteraction: '15 May 2025 07:15 AM', assignedTeam: 'Pulmonology', stability: 62, stabilityClass: 'Observation', gender: 'Male', age: 61 },
  { id: 5, patientCode: 'HN12101', name: 'Arjun Mehta', avatar: 'https://randomuser.me/api/portraits/men/13.jpg', triageStatus: 'Medium', primaryCondition: 'Type 2 Diabetes', lastInteraction: '15 May 2025 11:20 AM', assignedTeam: 'Endocrinology', stability: 68, stabilityClass: 'Monitoring', gender: 'Male', age: 48 },
  { id: 6, patientCode: 'HN12102', name: 'Sunita Rao', avatar: 'https://randomuser.me/api/portraits/women/24.jpg', triageStatus: 'High Risk', primaryCondition: 'Hypertension', lastInteraction: '15 May 2025 10:45 AM', assignedTeam: 'Cardiology Team', stability: 76, stabilityClass: 'Critical', gender: 'Female', age: 55 },
  { id: 7, patientCode: 'HN12103', name: 'Kabir Singh', avatar: 'https://randomuser.me/api/portraits/men/25.jpg', triageStatus: 'Low', primaryCondition: 'Asthma', lastInteraction: '15 May 2025 09:15 AM', assignedTeam: 'Pulmonology', stability: 92, stabilityClass: 'Stable', gender: 'Male', age: 30 },
  { id: 8, patientCode: 'HN12104', name: 'Neha Gupta', avatar: 'https://randomuser.me/api/portraits/women/26.jpg', triageStatus: 'Medium', primaryCondition: 'COPD', lastInteraction: '14 May 2025 05:40 PM', assignedTeam: 'Pulmonology', stability: 65, stabilityClass: 'Observation', gender: 'Female', age: 63 },
];

// ─── Per-patient mock detail data ───
const PATIENT_DETAILS = {
  1: {
    mrn: 'HN12548', admittedDate: '12 May 2025', isInpatient: true,
    vitals: { bp: '142/90', bpStatus: 'High', hr: '88', hrStatus: 'Normal', spo2: '97%', spo2Status: 'Normal', temp: '98.6°F', tempStatus: 'Normal', resp: '16', respStatus: 'Normal' },
    medications: [
      { name: 'Amlodipine 5mg', schedule: 'Once Daily • 08:00 AM', status: 'taken' },
      { name: 'Telmisartan 40mg', schedule: 'Once Daily • 08:00 PM', status: 'pending' },
      { name: 'Aspirin 75mg', schedule: 'Once Daily • Post Dinner', status: 'pending' },
    ],
    labOrders: [
      { name: 'CBC (Hemogram)', status: 'READY', time: '2h ago', color: 'green' },
      { name: 'Lipid Profile', status: 'IN PROGRESS', time: 'Est 4h', color: 'blue' },
    ],
    recoveryStage: 3,
    observations: [
      { time: '10:30 AM', text: 'Patient reports mild headache since morning.' },
      { time: '09:15 AM', text: 'BP slightly elevated. Monitoring continuously.' },
      { time: '07:00 AM', text: 'Patient is stable and responding well to medication.' },
    ],
    imaging: [
      { name: 'Chest X-Ray', date: '13 May 2025', type: 'Frontal' },
      { name: 'ECG Report', date: '12 May 2025', type: '12 Lead' },
    ],
    team: [
      { name: 'Dr. Arjun Mehta', role: 'Lead Cardiologist', avatar: 'https://randomuser.me/api/portraits/men/55.jpg' },
      { name: 'Nurse Sarah Barnet', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/65.jpg' },
      { name: 'Dr. Rudra Singh', role: 'Resident MO', avatar: 'https://randomuser.me/api/portraits/men/36.jpg' },
    ],
  },
  2: {
    mrn: 'HN12521', admittedDate: '10 May 2025', isInpatient: true,
    vitals: { bp: '130/85', bpStatus: 'Normal', hr: '76', hrStatus: 'Normal', spo2: '98%', spo2Status: 'Normal', temp: '98.2°F', tempStatus: 'Normal', resp: '18', respStatus: 'Normal' },
    medications: [
      { name: 'Metformin 500mg', schedule: 'Twice Daily • 08:00 AM', status: 'taken' },
      { name: 'Glimepiride 2mg', schedule: 'Once Daily • Before Breakfast', status: 'taken' },
      { name: 'Atorvastatin 10mg', schedule: 'Once Daily • Night', status: 'pending' },
    ],
    labOrders: [
      { name: 'HbA1c', status: 'READY', time: '1h ago', color: 'green' },
      { name: 'Fasting Glucose', status: 'IN PROGRESS', time: 'Est 2h', color: 'blue' },
    ],
    recoveryStage: 2,
    observations: [
      { time: '11:00 AM', text: 'Blood sugar levels stable after medication adjustment.' },
      { time: '08:30 AM', text: 'Patient reports improved appetite.' },
      { time: '06:45 AM', text: 'Fasting glucose measured at 145 mg/dL.' },
    ],
    imaging: [
      { name: 'Abdominal Ultrasound', date: '11 May 2025', type: 'Complete' },
    ],
    team: [
      { name: 'Dr. Priya Nair', role: 'Lead Endocrinologist', avatar: 'https://randomuser.me/api/portraits/women/45.jpg' },
      { name: 'Nurse Meena Das', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/55.jpg' },
      { name: 'Dr. Karan Joshi', role: 'Resident MO', avatar: 'https://randomuser.me/api/portraits/men/42.jpg' },
    ],
  },
  3: {
    mrn: 'HN12477', admittedDate: '13 May 2025', isInpatient: false,
    vitals: { bp: '118/75', bpStatus: 'Normal', hr: '72', hrStatus: 'Normal', spo2: '99%', spo2Status: 'Normal', temp: '98.4°F', tempStatus: 'Normal', resp: '14', respStatus: 'Normal' },
    medications: [
      { name: 'Salbutamol Inhaler', schedule: 'As Needed • PRN', status: 'taken' },
      { name: 'Montelukast 10mg', schedule: 'Once Daily • Night', status: 'pending' },
    ],
    labOrders: [
      { name: 'Pulmonary Function Test', status: 'READY', time: '3h ago', color: 'green' },
    ],
    recoveryStage: 4,
    observations: [
      { time: '09:00 AM', text: 'Breathing improved, no wheezing detected.' },
      { time: '07:30 AM', text: 'Peak flow readings within normal range.' },
    ],
    imaging: [
      { name: 'Chest X-Ray', date: '13 May 2025', type: 'PA View' },
    ],
    team: [
      { name: 'Dr. Vikram Rao', role: 'Lead Pulmonologist', avatar: 'https://randomuser.me/api/portraits/men/50.jpg' },
      { name: 'Nurse Lakshmi K', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/48.jpg' },
    ],
  },
  4: {
    mrn: 'HN12413', admittedDate: '11 May 2025', isInpatient: true,
    vitals: { bp: '135/88', bpStatus: 'Normal', hr: '82', hrStatus: 'Normal', spo2: '93%', spo2Status: 'Low', temp: '99.1°F', tempStatus: 'Normal', resp: '22', respStatus: 'High' },
    medications: [
      { name: 'Tiotropium 18mcg', schedule: 'Once Daily • Morning', status: 'taken' },
      { name: 'Prednisolone 10mg', schedule: 'Once Daily • After Breakfast', status: 'taken' },
      { name: 'Amoxicillin 500mg', schedule: 'Three Times Daily', status: 'pending' },
    ],
    labOrders: [
      { name: 'ABG Analysis', status: 'READY', time: '30m ago', color: 'green' },
      { name: 'Sputum Culture', status: 'IN PROGRESS', time: 'Est 24h', color: 'blue' },
    ],
    recoveryStage: 2,
    observations: [
      { time: '10:00 AM', text: 'SpO2 dropped to 93%. Supplemental O2 started.' },
      { time: '08:15 AM', text: 'Productive cough with yellow sputum noted.' },
      { time: '06:30 AM', text: 'Patient slept well. No nocturnal dyspnea.' },
    ],
    imaging: [
      { name: 'Chest X-Ray', date: '12 May 2025', type: 'AP View' },
      { name: 'CT Thorax', date: '11 May 2025', type: 'HRCT' },
    ],
    team: [
      { name: 'Dr. Vikram Rao', role: 'Lead Pulmonologist', avatar: 'https://randomuser.me/api/portraits/men/50.jpg' },
      { name: 'Nurse Anita P', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/58.jpg' },
      { name: 'Dr. Sonal Verma', role: 'Resident MO', avatar: 'https://randomuser.me/api/portraits/women/35.jpg' },
    ],
  },
  5: {
    mrn: 'HN12101', admittedDate: '14 May 2025', isInpatient: true,
    vitals: { bp: '128/82', bpStatus: 'Normal', hr: '80', hrStatus: 'Normal', spo2: '98%', spo2Status: 'Normal', temp: '98.6°F', tempStatus: 'Normal', resp: '16', respStatus: 'Normal' },
    medications: [
      { name: 'Insulin Glargine 20U', schedule: 'Once Daily • Night', status: 'taken' },
      { name: 'Metformin 1000mg', schedule: 'Twice Daily', status: 'pending' },
    ],
    labOrders: [
      { name: 'RBS', status: 'READY', time: '1h ago', color: 'green' },
    ],
    recoveryStage: 3,
    observations: [
      { time: '09:45 AM', text: 'Blood sugar 180 mg/dL post-prandial.' },
      { time: '07:00 AM', text: 'Fasting sugar 130 mg/dL. Insulin adjusted.' },
    ],
    imaging: [],
    team: [
      { name: 'Dr. Priya Nair', role: 'Lead Endocrinologist', avatar: 'https://randomuser.me/api/portraits/women/45.jpg' },
      { name: 'Nurse Ravi Kumar', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/men/60.jpg' },
    ],
  },
  6: {
    mrn: 'HN12102', admittedDate: '09 May 2025', isInpatient: true,
    vitals: { bp: '155/95', bpStatus: 'High', hr: '92', hrStatus: 'Normal', spo2: '96%', spo2Status: 'Normal', temp: '98.8°F', tempStatus: 'Normal', resp: '18', respStatus: 'Normal' },
    medications: [
      { name: 'Losartan 50mg', schedule: 'Once Daily • Morning', status: 'taken' },
      { name: 'Amlodipine 10mg', schedule: 'Once Daily • Night', status: 'pending' },
      { name: 'Hydrochlorothiazide 12.5mg', schedule: 'Once Daily • Morning', status: 'taken' },
    ],
    labOrders: [
      { name: 'Renal Function Test', status: 'READY', time: '2h ago', color: 'green' },
      { name: 'Echocardiogram', status: 'IN PROGRESS', time: 'Est 3h', color: 'blue' },
    ],
    recoveryStage: 2,
    observations: [
      { time: '10:15 AM', text: 'BP remains elevated despite medication. Dose adjustment needed.' },
      { time: '08:00 AM', text: 'Patient complains of occasional dizziness.' },
      { time: '06:00 AM', text: 'Vitals checked. Awaiting morning labs.' },
    ],
    imaging: [
      { name: 'ECG Report', date: '10 May 2025', type: '12 Lead' },
      { name: 'Chest X-Ray', date: '09 May 2025', type: 'PA View' },
    ],
    team: [
      { name: 'Dr. Arjun Mehta', role: 'Lead Cardiologist', avatar: 'https://randomuser.me/api/portraits/men/55.jpg' },
      { name: 'Nurse Pooja S', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/42.jpg' },
      { name: 'Dr. Rudra Singh', role: 'Resident MO', avatar: 'https://randomuser.me/api/portraits/men/36.jpg' },
    ],
  },
  7: {
    mrn: 'HN12103', admittedDate: '14 May 2025', isInpatient: false,
    vitals: { bp: '115/72', bpStatus: 'Normal', hr: '68', hrStatus: 'Normal', spo2: '99%', spo2Status: 'Normal', temp: '98.2°F', tempStatus: 'Normal', resp: '14', respStatus: 'Normal' },
    medications: [
      { name: 'Budesonide Inhaler', schedule: 'Twice Daily', status: 'taken' },
      { name: 'Cetirizine 10mg', schedule: 'Once Daily • Night', status: 'pending' },
    ],
    labOrders: [
      { name: 'IgE Levels', status: 'READY', time: '4h ago', color: 'green' },
    ],
    recoveryStage: 4,
    observations: [
      { time: '09:30 AM', text: 'No respiratory distress. Stable condition.' },
      { time: '07:45 AM', text: 'Peak flow 95% of predicted. Good response.' },
    ],
    imaging: [],
    team: [
      { name: 'Dr. Vikram Rao', role: 'Lead Pulmonologist', avatar: 'https://randomuser.me/api/portraits/men/50.jpg' },
      { name: 'Nurse Lakshmi K', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/48.jpg' },
    ],
  },
  8: {
    mrn: 'HN12104', admittedDate: '10 May 2025', isInpatient: true,
    vitals: { bp: '138/86', bpStatus: 'Normal', hr: '84', hrStatus: 'Normal', spo2: '94%', spo2Status: 'Low', temp: '99.0°F', tempStatus: 'Normal', resp: '20', respStatus: 'Normal' },
    medications: [
      { name: 'Ipratropium Inhaler', schedule: 'Four Times Daily', status: 'taken' },
      { name: 'Azithromycin 500mg', schedule: 'Once Daily', status: 'taken' },
      { name: 'Prednisolone 20mg', schedule: 'Once Daily • Morning', status: 'pending' },
    ],
    labOrders: [
      { name: 'CBC', status: 'READY', time: '1h ago', color: 'green' },
      { name: 'CRP Levels', status: 'IN PROGRESS', time: 'Est 3h', color: 'blue' },
    ],
    recoveryStage: 2,
    observations: [
      { time: '10:45 AM', text: 'Oxygen saturation improving with nebulization.' },
      { time: '08:30 AM', text: 'Mild fever noted. Antibiotics started.' },
      { time: '06:15 AM', text: 'Patient rested well. Morning vitals stable.' },
    ],
    imaging: [
      { name: 'Chest X-Ray', date: '11 May 2025', type: 'PA View' },
    ],
    team: [
      { name: 'Dr. Vikram Rao', role: 'Lead Pulmonologist', avatar: 'https://randomuser.me/api/portraits/men/50.jpg' },
      { name: 'Nurse Anita P', role: 'Nurse-in-Charge', avatar: 'https://randomuser.me/api/portraits/women/58.jpg' },
      { name: 'Dr. Sonal Verma', role: 'Resident MO', avatar: 'https://randomuser.me/api/portraits/women/35.jpg' },
    ],
  },
};

const RECOVERY_STEPS = [
  { label: 'Admission', sub: 'Complete' },
  { label: 'Stabilization', sub: 'Done' },
  { label: 'Treatment', sub: 'In Progress' },
  { label: 'Monitoring', sub: 'Pending' },
  { label: 'Discharge', sub: 'Planning' },
];

const TABS = ['Overview', 'Vitals', 'Orders', 'Medications', 'Care Plan', 'Notes', 'Documents'];

// ─── Component ─────────────────────────────────────────────────
const PatientRosterDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('Overview');
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch (err) {
        console.error('Failed to load doctor profile:', err);
      }
    };
    loadDoctor();
  }, []);

  // Try route state first, then fallback to mock lookup
  const patient = location.state?.patient || MOCK_ROSTER_PATIENTS.find(p => p.id === Number(patientId));
  const details = PATIENT_DETAILS[patient?.id] || PATIENT_DETAILS[1];

  const displayTeam = React.useMemo(() => {
    if (!details?.team) return [];
    if (!doctor) return details.team;
    return details.team.map((member, idx) => {
      // Replace the first doctor in the care team with the logged-in doctor
      if (idx === 0) {
        return {
          ...member,
          name: `Dr. ${doctor.fullName || 'Arjun Mehta'}`,
          role: `Lead ${doctor.specialization || 'Physician'}`,
          avatar: doctor.profilePicture
            ? (doctor.profilePicture.startsWith('http') ? doctor.profilePicture : `/uploads/${doctor.profilePicture}`)
            : member.avatar
        };
      }
      return member;
    });
  }, [details?.team, doctor]);

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
        <button onClick={() => navigate('/doctor/roster')} className="text-[#4DA3D4] hover:underline font-medium cursor-pointer">
          Return to Active Patient Roster
        </button>
      </div>
    );
  }

  const triageBadgeClass = patient.triageStatus === 'High Risk'
    ? 'bg-red-500 text-white'
    : patient.triageStatus === 'Medium'
      ? 'bg-amber-500 text-white'
      : 'bg-green-500 text-white';

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* ── Back Link ── */}
      <button
        onClick={() => navigate('/doctor/roster')}
        className="flex items-center gap-1 text-[#061E8A] font-bold text-[14px] hover:underline w-fit cursor-pointer"
      >
        <ChevronLeft size={18} strokeWidth={2.5} />
        Back to Roster
      </button>

      {/* ── Patient Header Card ── */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={patient.avatar}
              alt={patient.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 shadow-sm"
            />
            {patient.triageStatus === 'High Risk' && (
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center border-2 border-white">
                <AlertTriangle size={10} className="text-white" />
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[22px] font-extrabold text-gray-900 tracking-tight">{patient.name}</h1>
              <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider ${triageBadgeClass}`}>
                {patient.triageStatus}
              </span>
              {details.isInpatient && (
                <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider bg-[#061E8A] text-white">
                  Inpatient
                </span>
              )}
            </div>
            <p className="text-[12.5px] text-gray-500 font-medium mt-0.5">
              MBN: {details.mrn} • Age {patient.age} • {patient.gender}
            </p>
            <p className="text-[12.5px] text-gray-500 font-medium">
              {patient.primaryCondition} • Admitted: {details.admittedDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => Swal.fire('Export', 'Patient record exported successfully.', 'success')}
            className="px-4 py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 font-bold text-[13px] hover:border-[#061E8A] hover:text-[#061E8A] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FileText size={15} />
            Export Record
          </button>
          <button
            onClick={() => Swal.fire({ title: 'Emergency Action', text: 'Alerting rapid response team.', icon: 'warning', confirmButtonColor: '#DC2626' })}
            className="px-4 py-2.5 rounded-xl bg-[#061E8A] text-white font-bold text-[13px] hover:bg-[#0A2BA8] transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <AlertTriangle size={15} />
            Emergency Action
          </button>
        </div>
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex items-center gap-6 border-b border-gray-200 px-1">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-[14px] font-bold transition-colors cursor-pointer outline-none ${
              activeTab === tab
                ? 'text-[#061E8A] border-b-2 border-[#061E8A]'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Overview Tab Content ── */}
      {activeTab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* ── LEFT COLUMN ── */}
          <div className="flex flex-col gap-5">

            {/* Real-time Vitals */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight">Real-time Vitals</h3>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-[10.5px] font-black text-green-600 uppercase tracking-wider">Live Streaming</span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'BP', value: details.vitals.bp, status: details.vitals.bpStatus, icon: <Activity size={16} /> },
                  { label: 'HR', value: details.vitals.hr, status: details.vitals.hrStatus, icon: <Heart size={16} /> },
                  { label: 'SPO2', value: details.vitals.spo2, status: details.vitals.spo2Status, icon: <Droplets size={16} /> },
                  { label: 'TEMP', value: details.vitals.temp, status: details.vitals.tempStatus, icon: <Thermometer size={16} /> },
                  { label: 'RESP', value: details.vitals.resp, status: details.vitals.respStatus, icon: <Wind size={16} />, unit: 'bpm' },
                ].map((v, i) => (
                  <div key={i} className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col items-center text-center">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">{v.label}</span>
                    <span className="text-[24px] font-black text-gray-900 leading-none">{v.value}</span>
                    {v.unit && <span className="text-[10px] text-gray-400 font-bold mt-0.5">{v.unit}</span>}
                    <span className={`text-[10.5px] font-bold mt-2 flex items-center gap-1 ${
                      v.status === 'High' || v.status === 'Low' ? 'text-red-500' : 'text-green-600'
                    }`}>
                      {(v.status === 'High' || v.status === 'Low') ? (
                        <AlertTriangle size={11} />
                      ) : (
                        <CheckCircle size={11} />
                      )}
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Medications + Lab Orders side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Active Medications */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Active Medications</h3>
                  <button className="text-[11.5px] font-bold text-[#4DA3D4] hover:underline cursor-pointer">View All</button>
                </div>
                <div className="flex flex-col gap-3">
                  {details.medications.map((med, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5">
                      <div>
                        <h4 className="font-bold text-[13.5px] text-gray-900 leading-tight">{med.name}</h4>
                        <p className="text-[10.5px] text-gray-400 font-medium mt-0.5">{med.schedule}</p>
                      </div>
                      {med.status === 'taken' ? (
                        <CheckCircle size={20} className="text-green-500 shrink-0" />
                      ) : (
                        <Clock size={20} className="text-gray-300 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Lab Orders */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Lab Orders</h3>
                  <button className="text-[11.5px] font-bold text-[#4DA3D4] hover:underline cursor-pointer">View All</button>
                </div>
                <div className="flex flex-col gap-3">
                  {details.labOrders.map((lab, i) => (
                    <div key={i} className="flex items-center gap-3 py-1.5">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        lab.color === 'green' ? 'bg-green-50' : 'bg-blue-50'
                      }`}>
                        <FlaskConical size={18} className={lab.color === 'green' ? 'text-green-600' : 'text-blue-600'} />
                      </div>
                      <div>
                        <h4 className="font-bold text-[13.5px] text-gray-900 leading-tight">{lab.name}</h4>
                        <p className={`text-[10.5px] font-bold mt-0.5 uppercase tracking-wider ${
                          lab.color === 'green' ? 'text-green-600' : 'text-blue-600'
                        }`}>
                          {lab.status} • {lab.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recovery Pathway */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight mb-5">Recovery Pathway</h3>
              <div className="flex items-center justify-between px-2">
                {RECOVERY_STEPS.map((step, i) => {
                  const isComplete = i < details.recoveryStage;
                  const isCurrent = i === details.recoveryStage - 1;
                  return (
                    <div key={i} className="flex flex-col items-center text-center flex-1 relative">
                      {/* Connector line */}
                      {i > 0 && (
                        <div className={`absolute top-5 -left-1/2 w-full h-0.5 ${
                          i < details.recoveryStage ? 'bg-[#061E8A]' : 'bg-gray-200'
                        }`} style={{ zIndex: 0 }} />
                      )}
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center relative z-10 ${
                        isComplete
                          ? 'bg-[#061E8A] text-white shadow-md'
                          : 'bg-gray-100 text-gray-400 border border-gray-200'
                      }`}>
                        {isComplete ? (
                          isCurrent ? <Activity size={18} /> : <CheckCircle size={18} />
                        ) : (
                          <ClipboardList size={18} />
                        )}
                      </div>
                      <span className={`text-[11px] font-bold mt-2 ${isComplete ? 'text-[#061E8A]' : 'text-gray-400'}`}>
                        {step.label}
                      </span>
                      <span className={`text-[9.5px] font-medium ${isComplete ? 'text-[#061E8A]/70' : 'text-gray-300'}`}>
                        {step.sub}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN (Sidebar) ── */}
          <div className="flex flex-col gap-5">

            {/* Clinical Observations */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Clinical Observations</h3>
                <button
                  onClick={() => Swal.fire('Add Observation', 'Opening observation form...', 'info')}
                  className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:text-[#061E8A] hover:border-[#061E8A] transition-colors cursor-pointer"
                >
                  <Plus size={14} strokeWidth={2.5} />
                </button>
              </div>
              <div className="flex flex-col gap-4">
                {details.observations.map((obs, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-2.5 h-2.5 rounded-full mt-1 ${
                        i === 0 ? 'bg-red-400' : i === 1 ? 'bg-amber-400' : 'bg-green-400'
                      }`} />
                      {i < details.observations.length - 1 && (
                        <div className="w-px h-full bg-gray-200 mt-1" />
                      )}
                    </div>
                    <div className="pb-1">
                      <span className="text-[10.5px] font-bold text-gray-400 uppercase tracking-wider">{obs.time}</span>
                      <p className="text-[12.5px] text-gray-700 font-medium mt-0.5 leading-relaxed">{obs.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => Swal.fire('Notes', 'Showing all clinical notes...', 'info')}
                className="w-full mt-4 py-2.5 rounded-xl border border-gray-200 text-[12.5px] font-bold text-gray-600 hover:border-[#061E8A] hover:text-[#061E8A] transition-colors cursor-pointer"
              >
                View All Notes
              </button>
            </div>

            {/* Imaging Records */}
            {details.imaging.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
                <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight mb-4">Imaging Records</h3>
                <div className="flex flex-col gap-3">
                  {details.imaging.map((img, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                          <ImageIcon size={18} className="text-gray-500" />
                        </div>
                        <div>
                          <h4 className="font-bold text-[13px] text-gray-900 leading-tight">{img.name}</h4>
                          <p className="text-[10.5px] text-gray-400 font-medium mt-0.5">{img.date} • {img.type}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => Swal.fire('Download', `Downloading ${img.name}...`, 'info')}
                        className="w-8 h-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400 hover:text-[#061E8A] hover:border-[#061E8A] transition-colors cursor-pointer"
                      >
                        <Download size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Core Team */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
              <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight mb-4">Core Team</h3>
              <div className="flex flex-col gap-3">
                {displayTeam.map((member, i) => (
                  <div key={i} className="flex items-center gap-3 py-1">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-9 h-9 rounded-full object-cover border border-gray-100 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-[13px] text-gray-900 leading-tight">{member.name}</h4>
                      <p className="text-[10.5px] text-gray-400 font-medium mt-0.5">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Placeholder for other tabs ── */}
      {activeTab !== 'Overview' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 shadow-sm flex flex-col items-center justify-center text-center">
          <ClipboardList size={40} className="text-gray-300 mb-3" />
          <h3 className="text-[16px] font-bold text-gray-500">{activeTab}</h3>
          <p className="text-[13px] text-gray-400 mt-1">This section is under development.</p>
        </div>
      )}
    </div>
  );
};

export default PatientRosterDetail;
