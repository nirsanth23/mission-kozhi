import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getPatientVisits } from '../api/patientVisitsApi';
import { getObservationsByPatient } from '../api/observationsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorsDirectory } from '../api/doctorReferralsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

// A comprehensive dashboard for a single patient, showing their entire medical history, lab results, and past visits.

const PatientDetails = () => {
  // Grab the dynamic ID from the URL
  const { id } = useParams();
  
  // Initialize the navigate function from React Router
  const navigate = useNavigate();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);
  const [latestObservation, setLatestObservation] = useState(null);
  const [doctorNameByCode, setDoctorNameByCode] = useState({});

  useEffect(() => {
    const loadPatient = async () => {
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

    loadPatient();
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
        const [directory, currentDoctor] = await Promise.all([
          getDoctorsDirectory(),
          getDoctorProfile().catch(() => null),
        ]);

        // Ensure the logged-in doctor is resolvable even if not present in list endpoints.
        if (currentDoctor?.doctorCode && currentDoctor?.fullName) {
          directory[currentDoctor.doctorCode] = currentDoctor.fullName;
        }

        setDoctorNameByCode(directory);
      } catch (_) {
        setDoctorNameByCode({});
      }
    };

    loadDoctorDirectory();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading Patient...</h2>
      </div>
    );
  }

  // Fallback UI in case someone types a wrong ID in the URL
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
    <div className="flex flex-col gap-8 pb-10">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
          <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link> 
          <span className="mx-2 text-gray-400">&gt;</span> 
          {patient.patientCode}-{patient.name}
        </h1>
      </div>

      {/* ================= PROFILE CARD ================= */}
      <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col md:flex-row gap-8">
        
        {/* Left Side: Avatar & Name */}
        <div className="flex flex-col items-center justify-center pr-8 md:border-r border-gray-200 shrink-0">
          <div className="w-[120px] h-[120px] rounded-full overflow-hidden bg-gray-200 mb-4 shadow-sm">
            <img 
              src={`https://randomuser.me/api/portraits/${patient.sex === 'Male' ? 'men' : 'women'}/${String(patient.id).replace(/\D/g, '') % 90}.jpg`} 
              alt="Patient" 
              className="w-full h-full object-cover"
            />
          </div>
          <h2 className="font-bold text-[15px] text-gray-900">{patient.fullName}</h2>
          <p className="text-gray-500 text-[13px] mt-1">{patient.email}</p>
        </div>

        {/* Right Side: Details Grid */}
        <div className="flex-1 flex flex-col justify-between">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 gap-x-4 pt-2">
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Sex</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.sex && patient.sex !== '-' ? patient.sex : 'N/A'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Age</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.age && patient.age !== '-' ? `${patient.age} years` : 'N/A'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Blood</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.blood && patient.blood !== '-' ? patient.blood : 'N/A'}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Status</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.status}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Department</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.department}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Registered Date</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.registeredDate}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Appointments</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.appointments}</p>
            </div>
            <div>
              <p className="text-gray-500 text-[12px] mb-1">Room Number</p>
              <p className="font-bold text-[14px] text-gray-900">{patient.bedNumber}</p>
            </div>
          </div>
          
          <div className="flex justify-end gap-4 mt-6">
            <button 
              onClick={() => navigate(`/doctor/patients/${patient.id}/consultation`, { state: breadcrumbState })}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
            >
              Consult
            </button>
          </div>
        </div>
      </div>

      {/* ================= VITALS CARDS ================= */}
      {patient.isInpatient && latestObservation && (
        <div>
          <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Patient Current Vitals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestObservation.bloodPressure && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Blood Pressure</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.bloodPressure} <span className="text-[14px] font-medium text-gray-500">mm/hg</span></p>
                <p className="text-[#3BB54A] text-[13px] font-bold">Normal</p>
              </div>
            )}
            {latestObservation.heartRate && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Heart Rate</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.heartRate} <span className="text-[14px] font-medium text-gray-500">BPM</span></p>
                <p className={`text-[13px] font-bold ${latestObservation.heartRate > 100 ? 'text-[#D84B4B] uppercase' : 'text-[#3BB54A]'}`}>
                  {latestObservation.heartRate > 100 ? 'High' : 'Normal'}
                </p>
              </div>
            )}
            {latestObservation.temperature && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Temperature</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.temperature} <span className="text-[14px] font-medium text-gray-500">°C</span></p>
                <p className={`text-[13px] font-bold ${latestObservation.temperature > 37.5 ? 'text-[#D84B4B] uppercase' : 'text-[#3BB54A]'}`}>
                  {latestObservation.temperature > 37.5 ? 'High' : 'Normal'}
                </p>
              </div>
            )}
            {latestObservation.glucose && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Glucose</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.glucose} <span className="text-[14px] font-medium text-gray-500">mg/dl</span></p>
                <p className={`text-[13px] font-bold ${latestObservation.glucose > 140 ? 'text-[#D84B4B] uppercase' : 'text-[#3BB54A]'}`}>
                  {latestObservation.glucose > 140 ? 'High' : 'Normal'}
                </p>
              </div>
            )}
            {latestObservation.weight && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Weight</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.weight} <span className="text-[14px] font-medium text-gray-500">kg</span></p>
                <p className="text-[#3BB54A] text-[13px] font-bold">Recorded</p>
              </div>
            )}
            {latestObservation.respiratoryRate && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Respiratory Rate</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.respiratoryRate} <span className="text-[14px] font-medium text-gray-500">bpm</span></p>
                <p className={`text-[13px] font-bold ${latestObservation.respiratoryRate > 20 ? 'text-[#D84B4B] uppercase' : 'text-[#3BB54A]'}`}>
                  {latestObservation.respiratoryRate > 20 ? 'High' : 'Normal'}
                </p>
              </div>
            )}
            {latestObservation.oxygenSaturation && (
              <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <p className="text-gray-500 text-[13px] mb-2 font-medium">Oxygen Saturation</p>
                <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">{latestObservation.oxygenSaturation} <span className="text-[14px] font-medium text-gray-500">%</span></p>
                <p className={`text-[13px] font-bold ${latestObservation.oxygenSaturation < 95 ? 'text-[#D84B4B] uppercase' : 'text-[#3BB54A]'}`}>
                  {latestObservation.oxygenSaturation < 95 ? 'Low' : 'Normal'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= PREVIOUS VISITS TABLE ================= */}
      <div>
        <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Previous Visits</h3>
        {visits.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)] text-center">
            <p className="text-gray-500 text-[14px]">No previous visits recorded</p>
          </div>
        ) : (
          <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                    <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Date of Visit</th>
                    <th className="py-4 px-6 whitespace-nowrap">Type</th>
                    <th className="py-4 px-6 whitespace-nowrap">Status</th>
                    <th className="py-4 px-6 whitespace-nowrap">Doctor</th>
                    <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.map((visit) => (
                    <tr key={visit.visitId} className="text-[13px] text-gray-600 hover:bg-gray-50 transition-colors border-b border-gray-50">
                      <td className="py-4 px-6 font-medium text-gray-800">{visit.visitDateDisplay}</td>
                      <td className="py-4 px-6">
                        <span className="capitalize">{visit.visitType.replace('_', ' ')}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-4 py-1.5 rounded-full font-bold text-[11px] ${
                          visit.status === 'completed' 
                            ? 'bg-[#D9FADF] text-[#3BB54A]' 
                            : 'bg-[#FAD9D9] text-[#D84B4B]'
                        }`}>
                          {visit.status.charAt(0).toUpperCase() + visit.status.slice(1)}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {visit.doctorCode ? (
                          <span className="font-semibold text-gray-800">{formatDoctorDisplayName(doctorNameByCode[visit.doctorCode])}</span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => navigate(`/doctor/patients/${id}/visits/${visit.visitId}`, { state: breadcrumbState })}
                            className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                            title="View visit details"
                          >
                            <Eye size={20} strokeWidth={2.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>



    </div>
  );
};

export default PatientDetails;