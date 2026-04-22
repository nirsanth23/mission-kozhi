import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon } from 'lucide-react';

const Surgeries = () => {
  const navigate = useNavigate();
  const [today] = useState(new Date());

  const todayLabel = today.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-8 overflow-hidden">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center shrink-0">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight">
          Surgery Schedule
        </h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/doctor/appointments')}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none">
            View Appointments
          </button>
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
            <CalendarIcon size={18} className="text-[#4DA3D4]" />
            <span className="text-[13px] font-bold text-gray-700">{todayLabel}</span>
          </div>
        </div>
      </div>

      {/* ================= SUMMARY CARDS ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#4DA3D4]">
          <p className="text-gray-500 text-[13px] font-medium">Total Surgeries</p>
          <p className="text-[28px] font-extrabold text-gray-900">0</p>
        </div>
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#3BB54A]">
          <p className="text-gray-500 text-[13px] font-medium">Completed</p>
          <p className="text-[28px] font-extrabold text-gray-900">0</p>
        </div>
        <div className="bg-white rounded-[1.5rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] border-l-4 border-[#DF8686]">
          <p className="text-gray-500 text-[13px] font-medium">Scheduled</p>
          <p className="text-[28px] font-extrabold text-gray-900">0</p>
        </div>
      </div>

      {/* ================= TABLE ================= */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">Today's Surgery Schedule</h2>
        <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex h-full min-h-0 flex-col">
          <div className="flex-1 overflow-y-auto pr-2">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                  <th className="py-4 px-6 rounded-l-xl">Time</th>
                  <th className="py-4 px-6">Patient Name</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6 text-center rounded-r-xl">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan="4" className="text-center py-12 text-gray-400 italic">No surgeries scheduled.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Surgeries;
