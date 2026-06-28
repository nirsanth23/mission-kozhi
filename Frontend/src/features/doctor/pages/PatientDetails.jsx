import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, Plus, Microscope, Clipboard, AlertTriangle, Stethoscope } from 'lucide-react';
import { getDoctorPatient, getDoctorPatients } from '../api/patientsApi';
import { getPatientVisits } from '../api/patientVisitsApi';
import { getObservationsByPatient } from '../api/observationsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorsDirectory, getReferableDoctors, createDoctorReferral } from '../api/doctorReferralsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';
import Swal from 'sweetalert2';

const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);
  const [latestObservation, setLatestObservation] = useState(null);
  const [doctorNameByCode, setDoctorNameByCode] = useState({});
  const [rosterPatients, setRosterPatients] = useState([]);

  // Specialist referral states
  const [specialistName, setSpecialistName] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSpecialistSelected, setIsSpecialistSelected] = useState(false);
  const [selectedSpecialist, setSelectedSpecialist] = useState(null);
  const [referableDoctors, setReferableDoctors] = useState([]);
  const [isSubmittingReferral, setIsSubmittingReferral] = useState(false);
  const [referralNotes, setReferralNotes] = useState('');

  // Diagnosis state
  const [diagnosis, setDiagnosis] = useState('');

  const dropdownRef = useRef(null);

  useEffect(() => {
    const loadPatientData = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
        
        // Fetch patient visits
        if (data?.patientCode) {
          const visitsData = await getPatientVisits(data.patientCode);
          setVisits(visitsData);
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

  useEffect(() => {
    const loadReferableDoctors = async () => {
      try {
        const doctors = await getReferableDoctors();
        setReferableDoctors(Array.isArray(doctors) ? doctors : []);
      } catch {
        setReferableDoctors([]);
      }
    };
    loadReferableDoctors();
  }, []);

  useEffect(() => {
    if (patient) {
      setDiagnosis(localStorage.getItem(`patientDiagnosis_${patient.patientCode}`) || patient.diagnosis || '');
    }
  }, [patient]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredSpecialists = referableDoctors.filter((doctor) => {
    const query = specialistName.toLowerCase().trim();
    if (!query) {
      return true;
    }
    const docName = (doctor.doctorName || '').toLowerCase();
    const docCode = (doctor.doctorCode || '').toLowerCase();
    const specialization = (doctor.specialization || '').toLowerCase();
    return docName.includes(query) || docCode.includes(query) || specialization.includes(query);
  });

  const handleReferClick = async () => {
    if (!isSpecialistSelected) {
      if (specialistName.trim() === '') {
        Swal.fire({
          title: 'Validation Error',
          text: 'Please search and select a valid specialist.',
          icon: 'warning',
          confirmButtonColor: '#061E8A',
        });
      } else {
        Swal.fire({
          title: 'Validation Error',
          text: "This specialist doesn't exist in the system. Please select a valid option.",
          icon: 'warning',
          confirmButtonColor: '#061E8A',
        });
      }
      return;
    }

    const patientCode = patient?.patientCode || patient?.id;
    const patientName = patient?.fullName || patient?.name;
    if (!patientCode || !patientName || !selectedSpecialist?.doctorCode) {
      Swal.fire({
        title: 'Error',
        text: 'Missing patient or doctor details for referral. Please try again.',
        icon: 'error',
        confirmButtonColor: '#061E8A',
      });
      return;
    }

    try {
      setIsSubmittingReferral(true);
      await createDoctorReferral({
        patientCode,
        patientName,
        toDoctorCode: selectedSpecialist.doctorCode,
        notes: referralNotes?.trim() || null,
        visitId: null, // Backend automatically registers a visit if null
      });

      Swal.fire({
        title: 'Success!',
        text: 'Reference sent to the Specialist successfully',
        icon: 'success',
        confirmButtonColor: '#061E8A',
      });

      setSpecialistName('');
      setReferralNotes('');
      setIsSpecialistSelected(false);
      setSelectedSpecialist(null);
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      Swal.fire({
        title: 'Error',
        text: apiMessage || 'Failed to send referral. Please try again.',
        icon: 'error',
        confirmButtonColor: '#061E8A',
      });
    } finally {
      setIsSubmittingReferral(false);
    }
  };

  const handleSaveDiagnosis = () => {
    if (patient?.patientCode) {
      localStorage.setItem(`patientDiagnosis_${patient.patientCode}`, diagnosis);
      Swal.fire({
        title: 'Success!',
        text: 'Clinical Diagnosis updated successfully',
        icon: 'success',
        confirmButtonColor: '#061E8A',
        toast: true,
        position: 'top-end',
        timer: 3000,
        showConfirmButton: false,
      });
    }
  };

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
  const consultationActivity = location.state?.consultationActivity || {};
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath,
    consultationActivity
  };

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
                    <img 
                      src={`https://randomuser.me/api/portraits/${patient.sex === 'Male' ? 'men' : 'women'}/${String(patient.id).replace(/\D/g, '') % 90}.jpg`} 
                      alt="Patient" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className={`mt-2.5 px-3 py-1 rounded-full text-[10.5px] font-black uppercase tracking-wider border text-center
                    ${patient.isInpatient 
                      ? 'bg-red-50 text-red-600 border-red-100' 
                      : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                    {patient.isInpatient ? '! Critical Care' : 'Standard Care'}
                  </span>
                </div>
                
                <div>
                  <h2 className="font-extrabold text-[20px] text-gray-900 leading-tight">{patient.fullName}</h2>
                  <p className="text-gray-400 text-[12.5px] font-semibold mt-1">
                    ID: {patient.patientCode} • {patient.age && patient.age !== '-' ? `${patient.age} Years` : 'N/A'} • {patient.sex}
                  </p>
                  <p className="text-gray-400 text-[11px] font-medium mt-1">{patient.email}</p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() => navigate(`/doctor/patients/${patient.id}/consultation`, { 
                    state: { 
                      fromLabel: 'Patient Details', 
                      fromPath: location.pathname, 
                      patientDetailsBreadcrumb: breadcrumbState,
                      breadcrumbs: [
                        { label: breadcrumbLabel, path: breadcrumbPath },
                        { label: 'Patient Details', path: location.pathname }
                      ]
                    } 
                  })}
                  className="bg-[#061E8A] hover:bg-[#0A2BA8] text-white px-5 py-2 rounded-xl font-bold text-[12.5px] transition-colors shadow-sm outline-none flex items-center gap-1.5 cursor-pointer"
                >
                  <Stethoscope size={14} />
                  Consult
                </button>
                <button
                  onClick={() => navigate(`/doctor/patients/${patient.id}/add-notes`, { 
                    state: { 
                      fromLabel: 'Patient Details', 
                      fromPath: location.pathname, 
                      patientDetailsBreadcrumb: breadcrumbState,
                      breadcrumbs: [
                        { label: breadcrumbLabel, path: breadcrumbPath },
                        { label: 'Patient Details', path: location.pathname }
                      ]
                    } 
                  })}
                  className="bg-white border border-gray-200 hover:bg-gray-50 text-[#061E8A] px-5 py-2 rounded-xl font-bold text-[12.5px] transition-colors shadow-sm outline-none flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} />
                  Add Note
                </button>
                
                <button
                  onClick={() => navigate(`/doctor/patients/${patient.id}/request-test`, { 
                    state: { 
                      fromLabel: 'Patient Details', 
                      fromPath: location.pathname, 
                      patientDetailsBreadcrumb: breadcrumbState,
                      breadcrumbs: [
                        { label: breadcrumbLabel, path: breadcrumbPath },
                        { label: 'Patient Details', path: location.pathname }
                      ]
                    } 
                  })}
                  className="bg-white border border-gray-200 hover:bg-gray-50 text-[#061E8A] px-5 py-2 rounded-xl font-bold text-[12.5px] transition-colors shadow-sm outline-none flex items-center gap-1.5 cursor-pointer"
                >
                  <Microscope size={14} />
                  Order Test
                </button>

                <button
                  onClick={() => navigate(`/doctor/patients/${patient.id}/prescribe`, { 
                    state: { 
                      fromLabel: 'Patient Details', 
                      fromPath: location.pathname, 
                      patientDetailsBreadcrumb: breadcrumbState,
                      breadcrumbs: [
                        { label: breadcrumbLabel, path: breadcrumbPath },
                        { label: 'Patient Details', path: location.pathname }
                      ]
                    } 
                  })}
                  className="bg-white border border-gray-200 hover:bg-gray-50 text-[#061E8A] px-5 py-2 rounded-xl font-bold text-[12.5px] transition-colors shadow-sm outline-none flex items-center gap-1.5 cursor-pointer"
                >
                  <Clipboard size={14} />
                  Prescribe medicine
                </button>
              </div>
            </div>

            {/* Lower Vitals Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 pt-6">
              
              {/* BP */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Blood Pressure</span>
                  <p className="text-[20px] font-extrabold text-gray-900 mt-1 leading-none">
                    {latestObservation?.bloodPressure || '148/92'} <span className="text-[11px] font-medium text-gray-400">mmHg</span>
                  </p>
                </div>
                <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden mt-3">
                  <div className="bg-red-400 h-full rounded-full" style={{ width: '74%' }}></div>
                </div>
              </div>

              {/* Heart Rate */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Heart Rate</span>
                  <p className="text-[20px] font-extrabold text-gray-900 mt-1 leading-none">
                    {latestObservation?.heartRate || '84'} <span className="text-[11px] font-medium text-gray-400">BPM</span>
                  </p>
                </div>
                <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden mt-3">
                  <div className="bg-blue-400 h-full rounded-full" style={{ width: '56%' }}></div>
                </div>
              </div>

              {/* SpO2 */}
              <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-gray-150 flex flex-col justify-between min-h-[92px]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">SPO2</span>
                  <p className="text-[20px] font-extrabold text-gray-900 mt-1 leading-none">
                    {latestObservation?.oxygenSaturation || '96'} <span className="text-[11px] font-medium text-gray-400">%</span>
                  </p>
                </div>
                <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden mt-3">
                  <div className="bg-green-400 h-full rounded-full" style={{ width: '96%' }}></div>
                </div>
              </div>

            </div>

          </div>

          {/* Clinical Diagnosis Card */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Clinical Diagnosis</h3>
            <div className="flex flex-col gap-3">
              <textarea
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Enter clinical diagnoses, condition summary, or observations here..."
                className="w-full bg-white border border-gray-200 rounded-xl p-4 text-[13.5px] text-gray-800 placeholder-gray-400 outline-none focus:border-[#061E8A] transition-colors resize-none font-medium"
                rows="3"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveDiagnosis}
                  className="bg-[#061E8A] hover:bg-[#0A2BA8] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none cursor-pointer"
                >
                  Update Diagnosis
                </button>
              </div>
            </div>
          </div>

          {/* Vitals Trends Chart */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-[16px] font-bold text-gray-900 tracking-tight">Vitals Trends (Last 24h)</h3>
              <div className="flex gap-2">
                <button className="bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer outline-none">All Vitals</button>
                <button className="bg-gray-50 border border-gray-200 hover:bg-gray-100 text-gray-600 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer outline-none">Export PDF</button>
              </div>
            </div>

            <div className="relative h-44 w-full mt-4 flex items-end justify-between px-4 pb-2 border-b border-gray-100">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-[0.06] pb-2">
                <div className="border-t border-gray-700 w-full"></div>
                <div className="border-t border-gray-700 w-full"></div>
                <div className="border-t border-gray-700 w-full"></div>
                <div className="border-t border-gray-700 w-full"></div>
              </div>
              
              <div className="w-10 h-[60%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">08:00 AM</span>
              </div>
              <div className="w-10 h-[75%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">12:00 PM</span>
              </div>
              <div className="w-10 h-[55%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">04:00 PM</span>
              </div>
              <div className="w-10 h-[85%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">08:00 PM</span>
              </div>
              <div className="w-10 h-[70%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">12:00 AM</span>
              </div>
              <div className="w-10 h-[90%] bg-gradient-to-t from-red-50 to-red-300/40 rounded-t-lg relative flex flex-col justify-end items-center group cursor-pointer hover:opacity-85 transition-opacity">
                <div className="w-full h-1 bg-red-400/80 rounded-full absolute top-0"></div>
                <span className="text-[9.5px] text-gray-400 font-bold mb-[-22px] absolute bottom-0 whitespace-nowrap">04:00 AM</span>
              </div>
            </div>
            <div className="mt-8 text-center text-xs text-gray-400 font-bold tracking-wide uppercase">BP & Heart Rate Telemetry Logs (Last 24h Period)</div>
          </div>

          {/* Medical History & Events Timeline */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <h3 className="text-[16px] font-bold text-gray-900 mb-6 tracking-tight">Medical History & Events</h3>
            <div className="relative pl-6 border-l-2 border-blue-100 flex flex-col gap-8 ml-3">
              {visits.length === 0 ? (
                <p className="text-gray-500 text-[13.5px] font-semibold italic">No previous visits or consultation logs found.</p>
              ) : (
                visits.map((v) => {
                  const isConsultation = v.visitType === 'consultation' || v.visitType === 'appointment';
                  return (
                    <div key={v.visitId} className="relative">
                      <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-white border-4 border-[#53B4E4] flex items-center justify-center z-10 shadow-xs"></div>
                      
                      <div>
                        <h4 className="font-extrabold text-[14px] text-gray-800">
                          {isConsultation ? 'Clinical Consultation' : 'Laboratory Results / Record Visit'}
                        </h4>
                        <p className="text-gray-400 text-[11.5px] mt-0.5 font-semibold">
                          {v.visitDateDisplay} • {v.visitType.toUpperCase()} • Status: <span className="text-green-600 font-bold">{v.status}</span>
                        </p>
                        <div className="bg-[#F8FAFC] border border-gray-150 rounded-xl p-4 mt-3 text-[13px] text-gray-700 leading-relaxed font-medium">
                          {v.notes || 'Routine general visit assessment performed. Vital logs updated and logged into record vault.'}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Refer a Specialist Card */}
          <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-gray-100">
            <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Refer a Specialist</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              
              {/* Left Column: Search dropdown */}
              <div className="relative" ref={dropdownRef}>
                <label className="block text-[12px] font-bold text-gray-500 mb-2 uppercase tracking-wide">Select Specialist</label>
                <div className="bg-white rounded-xl border border-gray-200 p-2.5 flex items-center relative z-10">
                  <input
                    type="text"
                    value={specialistName}
                    onChange={(e) => {
                      setSpecialistName(e.target.value);
                      setSelectedSpecialist(null);
                      setIsSpecialistSelected(false);
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder="Search by Code, Name, or Specialty..."
                    className="w-full bg-transparent outline-none px-3 text-[13.5px] text-gray-800 placeholder-gray-400"
                  />
                </div>
                
                {showDropdown && specialistName && (
                  <ul className="absolute top-full mt-2 left-0 right-0 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.1)] border border-gray-100 max-h-48 overflow-y-auto z-20 py-2">
                    {filteredSpecialists.length > 0 ? (
                      filteredSpecialists.map((doc) => (
                        <li
                          key={doc.doctorCode}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSpecialistName(`${doc.doctorCode} - ${formatDoctorDisplayName(doc.doctorName)}`);
                            setSelectedSpecialist(doc);
                            setIsSpecialistSelected(true);
                            setShowDropdown(false);
                          }}
                          className="px-6 py-2.5 text-[13.5px] text-gray-700 hover:bg-gray-55 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                        >
                          <span className="font-semibold">{doc.doctorCode}</span> - {formatDoctorDisplayName(doc.doctorName)}
                          {doc.specialization ? ` (${doc.specialization})` : ''}
                        </li>
                      ))
                    ) : (
                      <li className="px-6 py-3 text-[13.5px] text-gray-400 italic">
                        No specialist found matching "{specialistName}"
                      </li>
                    )}
                  </ul>
                )}
              </div>

              {/* Right Column: Reason/Notes & Button */}
              <div className="flex flex-col gap-2">
                <label className="block text-[12px] font-bold text-gray-500 mb-2 uppercase tracking-wide">Referral Notes / Reason</label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={referralNotes}
                    onChange={(e) => setReferralNotes(e.target.value)}
                    placeholder="Enter clinical reasons or comments (optional)..."
                    className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-[13.5px] text-gray-800 placeholder-gray-400 outline-none focus:border-[#53B4E4] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleReferClick}
                    disabled={isSubmittingReferral}
                    className="bg-[#53B4E4] hover:bg-[#459ec7] text-white px-8 py-2.5 rounded-xl font-bold text-[13.5px] transition-colors shadow-sm outline-none shrink-0 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmittingReferral ? 'Referring...' : 'Refer Specialist'}
                  </button>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Urgent Escalation, Recent Lab Results, Patient Roster */}
        <div className="flex flex-col gap-6 w-full">
          
          {/* Urgent Escalation Card */}
          <div className="bg-red-50/20 border border-dashed border-red-200 rounded-[2rem] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 justify-center text-[#D84B4B] font-extrabold text-[15px]">
              <AlertTriangle size={18} />
              Urgent Escalation
            </div>
            <p className="text-gray-500 text-[13px] leading-relaxed text-center font-medium">
              Instant bypass for critical patient care. Requires digital signature and reason code. Transfers all telemetry data to the rapid response team immediately.
            </p>
            <button
              type="button"
              onClick={handleUrgentEscalation}
              className="w-full bg-[#D84B4B] hover:bg-[#b83b3b] text-white py-3 rounded-xl font-bold text-[13px] flex items-center justify-center gap-2 transition-colors shadow-xs outline-none cursor-pointer border-0"
            >
              Escalate to Urgent Care
            </button>
          </div>

          {/* Recent Lab Results */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-extrabold text-[14.5px] text-gray-900">Recent Lab Results</h4>
              <span className="text-gray-400 text-xs font-bold cursor-pointer hover:text-gray-600">•••</span>
            </div>
            
            <div className="flex flex-col gap-4">
              <div className="border-b border-gray-100 pb-3 flex justify-between items-start">
                <div>
                  <p className="font-bold text-[13px] text-gray-800">Complete Blood Count</p>
                  <p className="text-gray-400 text-[11px] font-semibold mt-0.5">Hemoglobin: 14.2 g/dL</p>
                </div>
                <div className="text-right">
                  <span className="bg-green-50 text-green-600 text-[9px] font-black px-2 py-0.5 rounded border border-green-100 uppercase tracking-wider">Normal</span>
                  <p className="text-gray-400 text-[10px] mt-1 font-semibold">2 days ago</p>
                </div>
              </div>
              
              <div className="border-b border-gray-100 pb-3 flex justify-between items-start">
                <div>
                  <p className="font-bold text-[13px] text-gray-800">Renal Function Test</p>
                  <p className="text-gray-400 text-[11px] font-semibold mt-0.5">Creatinine: 1.1 mg/dL</p>
                </div>
                <div className="text-right">
                  <span className="bg-amber-50 text-amber-600 text-[9px] font-black px-2 py-0.5 rounded border border-amber-100 uppercase tracking-wider">Pending</span>
                  <p className="text-gray-400 text-[10px] mt-1 font-semibold">Today</p>
                </div>
              </div>
              
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-[13px] text-gray-800">Blood Glucose</p>
                  <p className="text-gray-400 text-[11px] font-semibold mt-0.5">Fasting: 165 mg/dL</p>
                </div>
                <div className="text-right">
                  <span className="bg-red-50 text-red-600 text-[9px] font-black px-2 py-0.5 rounded border border-red-100 uppercase tracking-wider">Critical</span>
                  <p className="text-gray-400 text-[10px] mt-1 font-semibold">1 week ago</p>
                </div>
              </div>
            </div>

            <button 
              onClick={() => Swal.fire('Lab Records', 'Accessing electronic lab portal records database...', 'info')}
              className="w-full mt-4 text-[#53B4E4] hover:underline font-bold text-[12.5px] text-center bg-transparent border-0 outline-none cursor-pointer"
            >
              View All Labs (12)
            </button>
          </div>

          {/* Patient Roster */}
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100">
            <h4 className="font-extrabold text-[14.5px] text-gray-900 mb-4">Patient Roster</h4>
            
            <div className="flex flex-col gap-3">
              {rosterPatients.slice(0, 5).map((p) => {
                const isSelected = p.id === patient.id;
                const initials = p.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <div 
                    key={p.id}
                    onClick={() => {
                      if (p.id !== patient.id) {
                        navigate(`/doctor/patients/${p.id}`, { state: location.state });
                      }
                    }}
                    className={`p-3 rounded-2xl flex items-center justify-between border cursor-pointer transition-all
                      ${isSelected 
                        ? 'border-[#53B4E4] bg-blue-50/10 shadow-xs' 
                        : 'border-transparent hover:bg-gray-50'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center font-bold text-gray-500 text-xs shrink-0 shadow-xs border border-gray-200">
                        <img 
                          src={`https://randomuser.me/api/portraits/${p.sex === 'Male' ? 'men' : 'women'}/${String(p.id).replace(/\D/g, '') % 90}.jpg`} 
                          alt="" 
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <span className="fallback-initials">{initials}</span>
                      </div>
                      <div>
                        <p className="font-bold text-[13px] text-gray-800 leading-tight">{p.name}</p>
                        <p className="text-gray-400 text-[11px] font-semibold mt-0.5">
                          {p.isInpatient ? `${p.ward || 'Ward 2A'} • Inpatient` : 'Outpatient'}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="w-4 h-4 rounded-full border-4 border-[#061E8A] bg-white flex items-center justify-center shrink-0">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A]"></div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default PatientDetails;