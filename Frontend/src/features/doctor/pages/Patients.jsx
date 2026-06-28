import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { getDoctorPatients } from '../api/patientsApi';

// Displays a searchable list of all patients that have interacted with the doctor.

const Patients = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadPatients = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await getDoctorPatients(true);
        setPatients(data);
      } catch (loadError) {
        setError('Failed to load patients from database.');
      } finally {
        setLoading(false);
      }
    };

    loadPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return patients.filter((patient) => {
      return (
        patient.name.toLowerCase().includes(term) ||
        patient.patientCode.toLowerCase().includes(term) ||
        (patient.nic && patient.nic.toLowerCase().includes(term))
      );
    });
  }, [patients, searchTerm]);

  return (
    <div className="flex flex-col gap-6 h-full">
      
      {/* HEADER & SEARCH */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Patients
        </h1>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by Name, ID, or NIC..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-white border border-gray-100 rounded-xl pl-10 pr-4 py-2.5 text-[14px] outline-none shadow-sm w-80 focus:ring-2 focus:ring-[#4DA3D4]/20 transition-all"
          />
        </div>
      </div>

      {/* PATIENT TABLE - MATCHING SCREENSHOT EXACTLY */}
      <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
        <div className="overflow-y-auto flex-1 pr-2">
          <table className="w-full text-left border-collapse">
            
            <thead className="sticky top-0 bg-white z-10">
              <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                <th className="py-4 px-6 rounded-l-xl">Patient ID</th>
                <th className="py-4 px-6">Patient Name</th>
                <th className="py-4 px-6">Registered Date</th>
                <th className="py-4 px-6">Mobile Number</th>
                <th className="py-4 px-6">Age</th>
                <th className="py-4 px-6">Admitted on</th>
                <th className="py-4 px-6 text-center rounded-r-xl">Activity</th>
              </tr>
            </thead>
            
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-20 text-gray-400 italic">Loading patients...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="text-center py-20 text-[#D84B4B] italic">{error}</td>
                </tr>
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map((patient) => (
                  <tr 
                    key={patient.id} 
                    className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 font-medium text-gray-800">{patient.patientCode}</td>
                    <td className="py-4 px-6">{patient.name}</td>
                    <td className="py-4 px-6">{patient.registeredDate}</td>
                    <td className="py-4 px-6">{patient.mobileNumber}</td>
                    <td className="py-4 px-6">{patient.age}</td>
                    <td className="py-4 px-6">{patient.admittedOnLabel}</td>
                    <td className="py-4 px-6 flex justify-center items-center">
                      <button 
                        onClick={() => navigate(`/doctor/patients/${patient.id}`, {
                          state: {
                            fromLabel: 'Patients',
                            fromPath: '/doctor/patients'
                          }
                        })}
                        className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1"
                      >
                        <Eye size={20} strokeWidth={2.5} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center py-20 text-gray-400 italic">
                    {searchTerm.trim()
                      ? `No patients found matching "${searchTerm}"`
                      : 'No patients yet.'}
                  </td>
                </tr>
              )}
            </tbody>
            
          </table>
        </div>
      </div>

    </div>
  );
};

export default Patients;