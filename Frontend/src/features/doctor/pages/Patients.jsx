import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { patientData } from '../data/patients';

const Patients = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Logic to filter based on Name, ID, or NIC as per the new table structure
  const filteredPatients = patientData.filter((patient) => {
    const term = searchTerm.toLowerCase();
    return (
      patient.name.toLowerCase().includes(term) || 
      patient.id.toLowerCase().includes(term) ||
      (patient.nic && patient.nic.toLowerCase().includes(term))
    );
  });

  return (
    <div className="flex flex-col gap-6 h-full">
      
      {/* HEADER & SEARCH */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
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
                <th className="py-4 px-6">NIC</th>
                <th className="py-4 px-6">Mobile Number</th>
                <th className="py-4 px-6">DOB</th>
                <th className="py-4 px-6">Admitted on</th>
                <th className="py-4 px-6 text-center rounded-r-xl">Activity</th>
              </tr>
            </thead>
            
            <tbody>
              {filteredPatients.length > 0 ? (
                filteredPatients.map((patient) => (
                  <tr 
                    key={patient.id} 
                    className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 font-medium text-gray-800">{patient.id}</td>
                    <td className="py-4 px-6">{patient.name}</td>
                    <td className="py-4 px-6">{patient.nic}</td>
                    <td className="py-4 px-6">{patient.mobile}</td>
                    <td className="py-4 px-6">{patient.dob}</td>
                    <td className="py-4 px-6">{patient.admitted}</td>
                    <td className="py-4 px-6 flex justify-center items-center">
                      <button 
                        onClick={() => navigate(`/patients/${patient.id}`)}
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
                    No patients found matching "{searchTerm}"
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