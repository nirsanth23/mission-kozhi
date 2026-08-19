import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye } from 'lucide-react';
import { getDoctorWardPatients } from '../api/wardApi';

const Ward = () => {
  const navigate = useNavigate();
  const [wardPatients, setWardPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadWardPatients = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await getDoctorWardPatients();
        setWardPatients(data);
      } catch (loadError) {
        setError('Failed to load ward patients from database.');
      } finally {
        setLoading(false);
      }
    };

    loadWardPatients();
  }, []);

  return (
    <div className="flex flex-col gap-6 h-full">
      
      {/* ================= HEADER ================= */}
      <div className="shrink-0">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Ward
        </h1>
        <h2 className="text-[16px] font-bold text-gray-800 mt-2">
          Patients
        </h2>
      </div>

      {/* ================= TABLE CONTAINER ================= */}
      <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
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
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400 italic">Loading ward patients...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-[#D84B4B] italic">{error}</td>
                </tr>
              ) : wardPatients.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400 italic">No ward patients yet.</td>
                </tr>
              ) : (
                wardPatients.map((patient) => (
                  <tr 
                    key={patient.id} 
                    className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 font-medium text-gray-800">{patient.patientId}</td>
                    <td className="py-4 px-6">{patient.patientName}</td>
                    <td className="py-4 px-6">{patient.ward}</td>
                    <td className="py-4 px-6">{patient.room}</td>
                    <td className="py-4 px-6">{patient.diagnosis}</td>
                    <td className="py-4 px-6">{patient.admittedOnLabel}</td>
                    <td className="py-4 px-6 flex justify-center items-center">
                      <button 
                        onClick={() => navigate(`/doctor/patients/${patient.patientId}`, {
                          state: {
                            fromLabel: 'Ward',
                            fromPath: '/doctor/ward'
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
  );
};

export default Ward;
