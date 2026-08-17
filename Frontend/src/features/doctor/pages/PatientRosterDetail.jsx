import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Download,
  Clock,
  Activity,
  Heart,
  Thermometer,
  Wind,
  Droplets,
  Eye,
  ExternalLink,
  Plus,
  TrendingUp,
  SlidersHorizontal,
  PenLine
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { getDoctorProfile } from '../api/doctorProfileApi';
import patientAvatar from '../../../assets/patient_avatar.png';

// ─── Mock Patient Data Lookup (Matching ActivePatientRoster) ───
const MOCK_ROSTER_PATIENTS = [
  {
    id: 1,
    patientCode: '882-192',
    name: 'John Doe',
    triageStatus: 'Critical',
    gender: 'Male',
    age: 45,
    stability: 92.8
  },
  {
    id: 2,
    patientCode: '441-209',
    name: 'Elena Martinez',
    triageStatus: 'Observation',
    gender: 'Female',
    age: 32,
    stability: 64
  },
  {
    id: 3,
    patientCode: '312-998',
    name: 'Robert Brown',
    triageStatus: 'Stable',
    gender: 'Male',
    age: 68,
    stability: 85
  }
];

// ─── Per-patient Roster Details Map ───
const PATIENT_DETAILS_MAP = {
  '882-192': {
    bp: '142/90', hr: '94', hrColor: 'text-red-500', spo2: '96', temp: '37.1', resp: '18',
    medications: [
      { name: 'Amlodipine 5mg', dosage: '1 Tablet', schedule: 'Once Daily', status: 'ACTIVE' },
      { name: 'Atorvastatin 40mg', dosage: '1 Tablet', schedule: 'Bedtime', status: 'ACTIVE' },
      { name: 'Aspirin 75mg', dosage: '1 Tablet', schedule: 'Post Dinner', status: 'PENDING' }
    ]
  },
  '441-209': {
    bp: '120/80', hr: '76', hrColor: 'text-[#061E8A]', spo2: '98', temp: '36.5', resp: '14',
    medications: [
      { name: 'Metformin 500mg', dosage: '1 Tablet', schedule: 'Twice Daily', status: 'ACTIVE' },
      { name: 'Glimepiride 2mg', dosage: '1 Tablet', schedule: 'Once Daily', status: 'ACTIVE' },
      { name: 'Atorvastatin 10mg', dosage: '1 Tablet', schedule: 'Bedtime', status: 'PENDING' }
    ]
  },
  '312-998': {
    bp: '118/76', hr: '78', hrColor: 'text-red-500', spo2: '99', temp: '36.8', resp: '16',
    medications: [
      { name: 'Lisinopril 10mg', dosage: '1 Tablet', schedule: 'Daily (Morning)', status: 'ACTIVE' },
      { name: 'Metformin 500mg', dosage: '1 Tablet', schedule: 'Twice Daily', status: 'ACTIVE' },
      { name: 'Atorvastatin 20mg', dosage: '1 Tablet', schedule: 'Bedtime', status: 'PENDING' }
    ]
  }
};

// ─── Patient Demographics Map ───
const PATIENT_DEMOGRAPHICS = {
  '882-192': { dob: '12 May 1981 (45y)', gender: 'Male', bloodGroup: 'O+ Positive' },
  '441-209': { dob: '18 Sep 1993 (32y)', gender: 'Female', bloodGroup: 'A- Negative' },
  '312-998': { dob: '04 Jul 1957 (68y)', gender: 'Male', bloodGroup: 'B+ Positive' },
  '741-213': { dob: '22 Feb 1984 (42y)', gender: 'Female', bloodGroup: 'AB+ Positive' },
  '915-442': { dob: '11 Nov 1970 (55y)', gender: 'Male', bloodGroup: 'O+ Positive' },
  '115-882': { dob: '30 Jun 1996 (29y)', gender: 'Female', bloodGroup: 'O- Negative' },
  '142-205': { dob: '09 Oct 1964 (61y)', gender: 'Male', bloodGroup: 'A+ Positive' },
  '185-992': { dob: '14 Aug 1972 (53y)', gender: 'Female', bloodGroup: 'B- Negative' },
  '228-554': { dob: '05 Dec 1995 (30y)', gender: 'Male', bloodGroup: 'AB- Negative' },
};

const PatientRosterDetail = () => {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [doctor, setDoctor] = useState(null);
  const [observationInput, setObservationInput] = useState('');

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

  // Retrieve patient details from state or fallback lookup
  const patient = useMemo(() => {
    return location.state?.patient || MOCK_ROSTER_PATIENTS.find(p => p.id === Number(patientId)) || MOCK_ROSTER_PATIENTS[2];
  }, [location.state?.patient, patientId]);

  const details = useMemo(() => {
    const code = patient?.patientCode || '312-998';
    return PATIENT_DETAILS_MAP[code] || PATIENT_DETAILS_MAP['312-998'];
  }, [patient]);

  const demographics = useMemo(() => {
    const code = patient?.patientCode;
    return PATIENT_DEMOGRAPHICS[code] || {
      dob: `12 May ${2026 - (patient?.age || 40)} (${patient?.age || 40}y)`,
      gender: patient?.gender || 'Male',
      bloodGroup: 'O+ Positive'
    };
  }, [patient]);

  // Action Button Handlers
  const handleExportPDF = () => {
    Swal.fire({
      title: 'Exporting...',
      text: 'Generating patient clinical summary PDF.',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => { Swal.showLoading(); }
    }).then(() => {
      Swal.fire('Export Successful', 'Patient summary PDF exported successfully.', 'success');
    });
  };

  const handleViewAnalytics = () => {
    Swal.fire({
      title: 'Telemetry Analytics',
      text: 'Opening live vitals stream and trend charts panel...',
      icon: 'info',
      confirmButtonColor: '#061E8A'
    });
  };

  const handleFinalize = () => {
    if (!observationInput.trim()) {
      Swal.fire('Empty Observation', 'Please enter observation details before finalizing.', 'warning');
      return;
    }
    Swal.fire({
      title: 'Finalize Note?',
      text: 'This will lock this observation entry to the patient record.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Yes, Finalize'
    }).then((res) => {
      if (res.isConfirmed) {
        Swal.fire('Saved', 'Observation note finalized successfully.', 'success');
        setObservationInput('');
      }
    });
  };

  const handleSaveDraft = () => {
    Swal.fire('Draft Saved', 'Observation draft saved locally.', 'success');
  };

  const handleCreateLabOrder = () => {
    Swal.fire({
      title: 'Create Lab Order',
      input: 'text',
      inputLabel: 'Enter Lab Test Name:',
      inputPlaceholder: 'e.g. Thyroid Panel, CBC, Electrolytes',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Order Test'
    }).then((res) => {
      if (res.isConfirmed && res.value) {
        Swal.fire('Order Created', `Lab test "${res.value}" ordered successfully.`, 'success');
      }
    });
  };

  const handleInitiateDischarge = () => {
    Swal.fire({
      title: 'Initiate Discharge?',
      text: 'Are you sure you want to begin the discharge planning checklist for this patient?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Initiate'
    }).then((res) => {
      if (res.isConfirmed) {
        Swal.fire('Discharge Initiated', 'Checklist created. Pharmacy and Billing teams notified.', 'success');
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER BLOCK ================= */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/doctor/roster')}
            className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:text-[#061E8A] hover:bg-gray-55 cursor-pointer outline-none shrink-0"
          >
            <ChevronLeft size={16} />
          </button>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Active Patient Details
          </h1>
        </div>
        
        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors cursor-pointer outline-none"
          >
            <Download size={15} className="text-gray-500" />
            Export to PDF
          </button>
          
          <button 
            onClick={handleViewAnalytics}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13px] font-bold transition-colors shadow-md cursor-pointer outline-none"
          >
            <Activity size={15} />
            View Analytics
          </button>
        </div>
      </div>

      {/* ================= PATIENT DEMOGRAPHICS CARD ================= */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm flex items-center gap-4">
        <img 
          src={patientAvatar}
          alt={patient?.name || 'Patient'}
          className="w-14 h-14 rounded-2xl object-cover border border-gray-150 shrink-0"
        />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[20px] font-extrabold text-gray-900 tracking-tight leading-tight">
              {patient?.name || 'Patient Name'}
            </h2>
            <span className="bg-[#EBF1FF] text-[#061E8A] text-[10px] font-black px-2.5 py-0.5 rounded-full tracking-wider uppercase">
              ACTIVE CASE
            </span>
          </div>
          
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-gray-500 font-semibold">
            <span>DOB: {demographics.dob}</span>
            <span className="text-gray-300">•</span>
            <span>Gender: {demographics.gender}</span>
            <span className="text-gray-300">•</span>
            <span>Blood: {demographics.bloodGroup}</span>
          </div>
        </div>
      </div>

      {/* ================= CLINICAL VITALS HEADER ================= */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Heart size={18} className="text-red-500 fill-red-500 animate-pulse" />
            <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Real-time Clinical Vitals</h3>
          </div>
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
            LIVE MONITORING
          </span>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          
          {/* Heart Rate */}
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Heart Rate</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className={`text-[28px] font-black ${details.hrColor} leading-none`}>{details.hr}</span>
              <span className="text-[10px] text-gray-400 font-bold">bpm</span>
            </div>
          </div>

          {/* Blood Pressure */}
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Blood Pressure</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-[28px] font-black text-[#061E8A] leading-none">{details.bp}</span>
              <span className="text-[10px] text-gray-400 font-bold">mmHg</span>
            </div>
          </div>

          {/* Oxygen Saturation */}
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Oxygen Sat.</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-[28px] font-black text-[#061E8A] leading-none">{details.spo2}</span>
              <span className="text-[10px] text-gray-400 font-bold">%</span>
            </div>
          </div>

          {/* Temperature */}
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Temp</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-[28px] font-black text-[#061E8A] leading-none">{details.temp}</span>
              <span className="text-[10px] text-gray-400 font-bold">°C</span>
            </div>
          </div>

          {/* Respiration */}
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Respiration</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-[28px] font-black text-[#061E8A] leading-none">{details.resp}</span>
              <span className="text-[10px] text-gray-400 font-bold">br/m</span>
            </div>
          </div>

        </div>
      </div>

      {/* ================= TWO COLUMN CONTENT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ================= LEFT COLUMN ================= */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Clinical Observation Notes */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Clinical Observation Notes</h3>
              <button
                onClick={() => Swal.fire('New Entry', 'Resetting observation editor...', 'info')}
                className="flex items-center gap-1 text-[#061E8A] font-bold text-[12.5px] hover:underline cursor-pointer outline-none"
              >
                <Plus size={15} />
                New Entry
              </button>
            </div>
            
            <textarea
              value={observationInput}
              onChange={(e) => setObservationInput(e.target.value)}
              placeholder="Enter clinical observations, patient response to treatment..."
              className="w-full h-32 bg-gray-50 border border-gray-200 rounded-xl p-4 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:bg-white focus:ring-1 focus:ring-[#061E8A]/30 transition-all resize-none"
            />
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleFinalize}
                className="px-5 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg font-bold text-[13px] transition-colors cursor-pointer outline-none shadow-sm"
              >
                Finalize
              </button>
              <button
                onClick={handleSaveDraft}
                className="px-5 py-2.5 border border-[#061E8A] text-[#061E8A] hover:bg-blue-50/30 rounded-lg font-bold text-[13px] transition-colors cursor-pointer outline-none"
              >
                Save Draft
              </button>
            </div>
          </div>

          {/* Active Medications */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 pb-4 flex justify-between items-center border-b border-gray-100">
              <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Active Medications</h3>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100 text-gray-400 text-[10.5px] font-black uppercase tracking-wider">
                    <th className="py-3 px-6">Medication</th>
                    <th className="py-3 px-6">Dosage</th>
                    <th className="py-3 px-6">Schedule</th>
                    <th className="py-3 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {details.medications.map((med, index) => (
                    <tr key={index} className="text-[13px] hover:bg-gray-50/30 transition-colors">
                      <td className="py-3.5 px-6 font-bold text-[#061E8A]">{med.name}</td>
                      <td className="py-3.5 px-6 font-medium text-gray-700">{med.dosage}</td>
                      <td className="py-3.5 px-6 font-medium text-gray-500">{med.schedule}</td>
                      <td className="py-3.5 px-6">
                        <span className={`text-[9.5px] font-black px-2.5 py-1 rounded-md tracking-wider inline-block
                          ${med.status === 'ACTIVE' 
                            ? 'bg-green-50 text-green-600 border border-green-100' 
                            : 'bg-amber-50 text-amber-600 border border-amber-100'}`}>
                          {med.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recovery Pathway (Post-Op) */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-5">
            <h3 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Recovery Pathway (Post-Op)</h3>
            
            <div className="relative pl-8 flex flex-col gap-6">
              
              {/* Vertical Connector Line */}
              <div className="absolute left-[13px] top-4 bottom-4 w-[2px] bg-gray-100" />

              {/* Stabilization Phase */}
              <div className="relative">
                <div className="absolute -left-[27px] top-1 w-[20px] h-[20px] rounded-full bg-[#061E8A] border-4 border-white shadow-sm flex items-center justify-center z-10" />
                <div>
                  <h4 className="font-bold text-[14px] text-gray-900 leading-tight">Stabilization Phase</h4>
                  <p className="text-[12.5px] text-gray-500 font-medium mt-0.5">Monitoring vitals post-surgery. Pain management protocol active.</p>
                  <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Completed yesterday at 14:30</p>
                </div>
              </div>

              {/* Mobilization Phase */}
              <div className="relative">
                <div className="absolute -left-[27px] top-1 w-[20px] h-[20px] rounded-full bg-[#061E8A] border-4 border-white shadow-sm flex items-center justify-center z-10" />
                <div>
                  <h4 className="font-bold text-[14px] text-gray-900 leading-tight">Mobilization Phase</h4>
                  <p className="text-[12.5px] text-gray-500 font-medium mt-0.5">Light walking assisted by physiotherapy twice daily.</p>
                  
                  {/* Progress bar inside pathway */}
                  <div className="w-full max-w-[420px] bg-gray-100 h-1.5 rounded-full overflow-hidden mt-3">
                    <div className="bg-[#061E8A] h-full" style={{ width: '65%' }} />
                  </div>
                  
                  <p className="text-[10px] text-gray-400 font-bold mt-2.5 uppercase tracking-wider">In Progress - 65% Complete</p>
                </div>
              </div>

              {/* Discharge Preparation */}
              <div className="relative opacity-45">
                <div className="absolute -left-[27px] top-1 w-[20px] h-[20px] rounded-full bg-gray-200 border-4 border-white shadow-sm flex items-center justify-center z-10" />
                <div>
                  <h4 className="font-bold text-[14px] text-gray-800 leading-tight">Discharge Preparation</h4>
                  <p className="text-[12.5px] text-gray-500 font-medium mt-0.5">Patient education on home medication and follow-up schedule.</p>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN (Sidebar) ================= */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Quick Actions Panel */}
          <div className="bg-[#061E8A] rounded-3xl p-6 text-white shadow-md flex flex-col gap-4">
            <h3 className="font-extrabold text-[16px] tracking-tight">Quick Actions</h3>
            
            <button
              onClick={handleCreateLabOrder}
              className="w-full bg-white hover:bg-gray-50 text-[#061E8A] py-3 px-4 rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer outline-none"
            >
              <PenLine size={16} />
              Create Lab Order
            </button>
            
            <button
              onClick={handleInitiateDischarge}
              className="w-full border border-white/40 hover:bg-white/10 text-white py-3 px-4 rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 transition-all cursor-pointer outline-none"
            >
              <ChevronLeft size={16} className="rotate-180" />
              Initiate Discharge
            </button>
          </div>

          {/* Recent Lab Results */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm flex flex-col gap-4">
            <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight border-b border-gray-100 pb-3">
              Recent Lab Results
            </h3>
            
            <div className="flex flex-col gap-4">
              
              {/* Lab 1 */}
              <div className="bg-[#F4F9FF]/70 border border-blue-50 rounded-2xl p-4 flex flex-col gap-2 relative">
                <button 
                  onClick={() => Swal.fire('Lab Result', 'Displaying full CBC with Differential details...', 'info')}
                  className="absolute top-4 right-4 text-gray-400 hover:text-[#061E8A] cursor-pointer outline-none"
                >
                  <ExternalLink size={14} />
                </button>
                <div>
                  <h4 className="font-bold text-[13.5px] text-[#061E8A] leading-tight pr-6">CBC with Differential</h4>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Oct 24, 2023 • Dr. Aris</p>
                </div>
                <div className="flex items-center gap-1.5 text-[#061E8A] text-[12.5px] font-bold mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#061E8A]" />
                  <span>Within normal limits</span>
                </div>
              </div>

              {/* Lab 2 */}
              <div className="bg-[#F4F9FF]/70 border border-blue-50 rounded-2xl p-4 flex flex-col gap-2 relative">
                <button 
                  onClick={() => Swal.fire('Lab Result', 'Displaying full Lipid Profile details...', 'info')}
                  className="absolute top-4 right-4 text-gray-400 hover:text-[#061E8A] cursor-pointer outline-none"
                >
                  <ExternalLink size={14} />
                </button>
                <div>
                  <h4 className="font-bold text-[13.5px] text-[#061E8A] leading-tight pr-6">Lipid Profile</h4>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Oct 22, 2023 • Dr. Aris</p>
                </div>
                <div className="flex items-center gap-1.5 text-red-500 text-[12.5px] font-bold mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                  <span>Elevated LDL (142 mg/dL)</span>
                </div>
              </div>

            </div>
          </div>

          {/* Imaging Records */}
          <div className="bg-white rounded-3xl p-5 border border-gray-200 shadow-sm flex flex-col gap-4">
            <h3 className="text-[15px] font-extrabold text-gray-900 tracking-tight border-b border-gray-100 pb-3">
              Imaging Records
            </h3>
            
            <div className="flex flex-col gap-3.5">
              
              {/* Image 1 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 text-gray-400 hover:text-[#061E8A] hover:bg-blue-50 transition-colors flex items-center justify-center shrink-0 cursor-pointer" onClick={() => Swal.fire('Imaging View', 'Loading Chest X-Ray PA View...', 'info')}>
                  <Eye size={16} />
                </div>
                <div>
                  <h5 className="font-bold text-[13px] text-gray-950 leading-tight">Chest X-Ray PA View</h5>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">2 days ago • Radiology Dept</p>
                </div>
              </div>

              {/* Image 2 */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 text-gray-400 hover:text-[#061E8A] hover:bg-blue-50 transition-colors flex items-center justify-center shrink-0 cursor-pointer" onClick={() => Swal.fire('Imaging View', 'Loading Abdominal Ultrasound...', 'info')}>
                  <Eye size={16} />
                </div>
                <div>
                  <h5 className="font-bold text-[13px] text-gray-950 leading-tight">Abdominal Ultrasound</h5>
                  <p className="text-[10.5px] text-gray-400 font-bold mt-0.5 uppercase tracking-wider">Oct 15, 2023 • Diagnostic Wing</p>
                </div>
              </div>

            </div>

            <div className="border-t border-gray-100 pt-3 mt-1 text-center">
              <button 
                onClick={() => Swal.fire('Imaging Records', 'Opening all imaging records (8 entries)...', 'info')}
                className="text-[11.5px] font-black uppercase text-[#061E8A] tracking-wider hover:underline cursor-pointer outline-none"
              >
                VIEW ALL RECORDS (8)
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default PatientRosterDetail;
