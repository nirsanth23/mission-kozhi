import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Download, Eye } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getPatientVisits } from '../api/patientVisitsApi';
import { getObservationsByPatient } from '../api/observationsApi';

const PatientDetails = () => {
  // Grab the dynamic ID from the URL
  const { id } = useParams();
  
  // Initialize the navigate function from React Router
  const navigate = useNavigate();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);
  const [observations, setObservations] = useState([]);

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
          setObservations(observationsData || []);
        }
      } catch (error) {
        setObservations([]);
      }
    };

    loadObservations();
  }, [patient?.patientCode]);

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
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath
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
        <div className="flex gap-4">
          {/* UPDATED: Request Test Button Navigation */}
          <button 
            onClick={() => navigate(`/doctor/patients/${patient.id}/request-test`, { state: breadcrumbState })}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
          >
            Request Test
          </button>
          
          {/* UPDATED: Prescribe Button Navigation */}
          <button 
            onClick={() => navigate(`/doctor/patients/${patient.id}/prescribe`, { state: breadcrumbState })}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
          >
            Prescribe
          </button>
        </div>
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
          
          <div className="flex justify-end mt-6">
            <button 
              onClick={() => navigate(`/doctor/patients/${patient.id}/add-notes`, { state: breadcrumbState })}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
            >
              Add Notes
            </button>
          </div>
        </div>
      </div>

      {/* ================= VITALS CARDS (Static for now) ================= */}
      {patient.isInpatient && (
        <div>
          <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Patient Current Vitals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
              <p className="text-gray-500 text-[13px] mb-2 font-medium">Blood Pressure</p>
              <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">100/89 <span className="text-[14px] font-medium text-gray-500">mm/hg</span></p>
              <p className="text-[#3BB54A] text-[13px] font-bold">Normal</p>
            </div>
            <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
              <p className="text-gray-500 text-[13px] mb-2 font-medium">Heart Rate</p>
              <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">120 <span className="text-[14px] font-medium text-gray-500">BPM</span></p>
              <p className="text-[#D84B4B] text-[13px] font-bold uppercase">High</p>
            </div>
            <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
              <p className="text-gray-500 text-[13px] mb-2 font-medium">Glucose</p>
              <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">120 <span className="text-[14px] font-medium text-gray-500">mg/dl</span></p>
              <p className="text-[#D84B4B] text-[13px] font-bold uppercase">High</p>
            </div>
            <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
              <p className="text-gray-500 text-[13px] mb-2 font-medium">Cholestrol</p>
              <p className="text-[26px] font-extrabold text-gray-900 leading-none mb-2">85 <span className="text-[14px] font-medium text-gray-500">mg/dl</span></p>
              <p className="text-[#3BB54A] text-[13px] font-bold">Normal</p>
            </div>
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
                    <th className="py-4 px-6 whitespace-nowrap">Notes</th>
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
                        {visit.notes && visit.notes !== '-' ? (
                          <span className="truncate max-w-xs" title={visit.notes}>
                            {visit.notes}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => navigate(`/doctor/patients/${id}/notes`, { state: breadcrumbState })}
                            className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                            title="View notes and files"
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

      {/* ================= OBSERVATIONS SECTION ================= */}
      <div>
        <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Clinical Observations</h3>
        {observations.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)] text-center">
            <p className="text-gray-500 text-[14px]">No observations recorded</p>
          </div>
        ) : (
          <div className="space-y-4">
            {observations.map((observation) => (
              <div key={observation.observationId} className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-[14px] font-bold text-gray-900">{observation.observationType}</h4>
                      <span className="text-[12px] text-gray-500">
                        {new Date(observation.observationDate).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                    <p className="text-[13px] text-gray-600 leading-relaxed">{observation.observationDetails}</p>
                    {observation.doctorName && (
                      <p className="text-[12px] text-gray-500 mt-3">By: <span className="font-medium text-gray-700">{observation.doctorName}</span></p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default PatientDetails;