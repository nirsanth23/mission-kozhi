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

      {/* PATIENT LIST - NEW SRS DESIGN */}
      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0 border border-gray-100">
        <div className="overflow-y-auto flex-1 pr-2 flex flex-col gap-3">
          
          {loading ? (
            <div className="text-center py-20 text-gray-400 italic">Loading patients...</div>
          ) : error ? (
            <div className="text-center py-20 text-[#D84B4B] italic">{error}</div>
          ) : filteredPatients.length > 0 ? (
            filteredPatients.map((patient) => (
              <div 
                key={patient.id} 
                className="flex items-center justify-between py-4 px-6 border rounded-2xl bg-white border-gray-100 hover:shadow-sm hover:border-gray-200 transition-all"
              >
                <div className="flex items-center gap-6 flex-1 min-w-0">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center border border-gray-200 shrink-0">
                    <div className="w-full h-full bg-[#EAF6FF] text-[#4DA3D4] font-bold flex items-center justify-center text-[15px]">
                      {getInitials(patient.name)}
                    </div>
                  </div>

                  {/* Patient Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-[15px] truncate">{patient.name}</h4>
                    <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mt-1 truncate">
                      ID: <span className="text-gray-600">{patient.patientCode}</span> &nbsp;•&nbsp; Age: <span className="text-gray-600">{patient.age}</span>
                    </p>
                  </div>
                  
                  {/* Stats (Hidden on small) */}
                  <div className="hidden md:flex flex-col items-end mr-6">
                    <span className="text-[13px] font-extrabold text-gray-700">{patient.mobileNumber || 'N/A'}</span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Mobile</span>
                  </div>
                  
                  <div className="hidden lg:flex flex-col items-end mr-6">
                    <span className="text-[13px] font-extrabold text-gray-700">{patient.registeredDate}</span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">Registered</span>
                  </div>
                </div>

                <button 
                  onClick={() => navigate(`/doctor/patients/${patient.id}`, {
                    state: {
                      fromLabel: 'Patients',
                      fromPath: '/doctor/patients'
                    }
                  })}
                  className="bg-[#061E8A] hover:bg-[#0A2BA8] text-white px-5 py-2.5 rounded-xl font-bold text-[12px] transition-all shadow-sm outline-none flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <Eye size={16} strokeWidth={2.5} />
                  View Files
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-20 text-gray-400 italic">
              {searchTerm.trim()
                ? `No patients found matching "${searchTerm}"`
                : 'No patients yet.'}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Patients;