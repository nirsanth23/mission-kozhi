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

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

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

      {/* PATIENT LIST - PREMIUM TABLE DESIGN */}
      <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0 border border-gray-100">
        <div className="overflow-y-auto flex-1 pr-2">
          <table className="w-full text-left border-collapse">
            
            <thead className="sticky top-0 bg-white z-10">
              <tr className="bg-[#F4F5F7] text-gray-500 text-[11px] font-extrabold uppercase tracking-wider">
                <th className="py-4 px-6 rounded-l-xl">Patient</th>
                <th className="py-4 px-6">Contact</th>
                <th className="py-4 px-6">Age</th>
                <th className="py-4 px-6">Gender</th>
                <th className="py-4 px-6">Inpatient</th>
                <th className="py-4 px-6 text-center rounded-r-xl">Action</th>
              </tr>
            </thead>
            
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-20 text-gray-400 italic">Loading patients...</td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="6" className="text-center py-20 text-[#D84B4B] italic">{error}</td>
                </tr>
              ) : filteredPatients.length > 0 ? (
                filteredPatients.map((patient) => (
                  <tr 
                    key={patient.id} 
                    className="border-b border-gray-50 last:border-0 hover:bg-[#F9FAFB] transition-colors group"
                  >
                    {/* Combined Name, Avatar and ID */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-[#EAF6FF] text-[#4DA3D4] font-bold flex items-center justify-center text-[13px] border border-[#D0EFFF] shrink-0">
                          {getInitials(patient.name)}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-extrabold text-gray-900 text-[14.5px]">{patient.name}</span>
                          <span className="text-[10.5px] text-gray-400 font-bold uppercase tracking-wider mt-0.5">{patient.patientCode}</span>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-4 px-6">
                      <span className="text-[13px] font-bold text-gray-700">{patient.mobileNumber || 'N/A'}</span>
                    </td>

                    {/* Age */}
                    <td className="py-4 px-6">
                      <span className="text-[13px] font-bold text-gray-700">{patient.age}</span>
                    </td>

                    {/* Gender */}
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-3 py-1 rounded-md bg-gray-50 text-[12px] font-bold text-gray-600 border border-gray-100">
                        {patient.sex}
                      </span>
                    </td>

                    {/* Inpatient */}
                    <td className="py-4 px-6">
                      <span className="text-[13px] font-bold text-gray-600">
                        {patient.isInpatient ? 'Yes' : 'No'}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="py-4 px-6 text-center">
                      <button 
                        onClick={() => navigate(`/doctor/patients/${patient.id}`, {
                          state: { fromLabel: 'Patients', fromPath: '/doctor/patients' }
                        })}
                        className="text-[#061E8A] bg-[#F4F5F7] hover:bg-[#061E8A] hover:text-white px-4 py-2 rounded-xl text-[12px] font-bold transition-all inline-flex items-center gap-1.5 shadow-sm outline-none cursor-pointer"
                      >
                        <Eye size={15} strokeWidth={2.5} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-20 text-gray-400 italic">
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
