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

      {/* PATIENT LIST - NEW SRS GRID DESIGN */}
      <div className="flex-1 overflow-y-auto pr-2 pb-6">
        {loading ? (
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 h-full flex items-center justify-center">
            <div className="text-center text-gray-400 italic">Loading patients...</div>
          </div>
        ) : error ? (
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 h-full flex items-center justify-center">
            <div className="text-center text-[#D84B4B] italic">{error}</div>
          </div>
        ) : filteredPatients.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredPatients.map((patient) => (
              <div 
                key={patient.id} 
                className="group flex flex-col bg-white border border-gray-100 rounded-[1.5rem] overflow-hidden shadow-[4px_0_20px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300"
              >
                {/* Header / Avatar Area */}
                <div className="bg-[#F4F5F7]/60 p-6 flex flex-col items-center justify-center relative border-b border-gray-100/50">
                  <div className="w-16 h-16 rounded-full bg-white shadow-sm border-2 border-white flex items-center justify-center text-[#061E8A] font-extrabold text-[18px] mb-3">
                    {getInitials(patient.name)}
                  </div>
                  <h4 className="font-extrabold text-gray-900 text-[16px] text-center leading-tight truncate w-full">{patient.name}</h4>
                  <p className="text-[12px] text-[#4DA3D4] font-bold mt-1">ID: {patient.patientCode}</p>
                </div>

                {/* Patient Details */}
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex justify-between items-center text-[12px] border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-bold uppercase tracking-wider">Age</span>
                    <span className="font-extrabold text-gray-800">{patient.age}</span>
                  </div>
                  <div className="flex justify-between items-center text-[12px] border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-bold uppercase tracking-wider">Mobile</span>
                    <span className="font-extrabold text-gray-800">{patient.mobileNumber || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center text-[12px]">
                    <span className="text-gray-400 font-bold uppercase tracking-wider">Registered</span>
                    <span className="font-extrabold text-gray-800">{patient.registeredDate}</span>
                  </div>
                </div>

                {/* Action Button */}
                <div className="p-5 pt-0 mt-auto">
                  <button 
                    onClick={() => navigate(`/doctor/patients/${patient.id}`, {
                      state: { fromLabel: 'Patients', fromPath: '/doctor/patients' }
                    })}
                    className="w-full bg-[#F4F5F7] hover:bg-[#061E8A] text-[#061E8A] hover:text-white py-3 rounded-xl font-bold text-[13px] transition-all flex items-center justify-center gap-2 group-hover:shadow-md cursor-pointer outline-none"
                  >
                    <Eye size={16} strokeWidth={2.5} />
                    View Patient Files
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-gray-100 h-full flex items-center justify-center">
            <div className="text-center text-gray-400 italic">
              {searchTerm.trim()
                ? `No patients found matching "${searchTerm}"`
                : 'No patients yet.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Patients;