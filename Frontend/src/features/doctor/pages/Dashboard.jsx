import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronLeft, Eye } from 'lucide-react';
import { patientData } from '../data/patients';

// ==========================================
// CALENDAR COMPONENT
// ==========================================
const CalendarWidget = () => {
  const [currentDate, setCurrentDate] = useState(new Date(2025, 11)); // December 2025
  const [selectedDate, setSelectedDate] = useState(5); // Default selected to 5 to match Figma

  const daysOfWeek = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const handlePrevMonth = () => setCurrentDate(new Date(year, month - 1));
  const handleNextMonth = () => setCurrentDate(new Date(year, month + 1));

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => (
    <div key={`blank-${i}`} className="w-8 h-8"></div>
  ));

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const isSelected = day === selectedDate;
    const isToday = day === 3; 

    return (
      <button
        key={day}
        onClick={() => setSelectedDate(day)}
        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-200
          ${isSelected ? 'bg-[#E8F3FA] text-[#4DA3D4] font-bold' : 
            isToday ? 'text-[#4DA3D4]' : 
            'text-gray-800 hover:bg-gray-100'}`}
      >
        {day}
      </button>
    );
  });

  return (
    <div className="bg-white rounded-[2rem] p-3 shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-full flex flex-col">
      <div className="flex justify-between items-center mb-3 px-2">
        <button className="flex items-center gap-1 hover:opacity-80 transition-opacity outline-none">
          <h3 className="text-[13px] font-bold text-gray-900">{monthNames[month]} {year}</h3>
          <ChevronRight size={14} className="text-[#4DA3D4]" strokeWidth={3} />
        </button>
        <div className="flex gap-3">
          <button onClick={handlePrevMonth} className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none">
            <ChevronLeft size={18} strokeWidth={3} />
          </button>
          <button onClick={handleNextMonth} className="text-[#4DA3D4] hover:text-blue-600 transition-colors outline-none">
            <ChevronRight size={18} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="w-full flex-1">
        <div className="grid grid-cols-7 mb-2 text-center">
          {daysOfWeek.map((day) => (
            <div key={day} className="text-[9px] font-semibold text-gray-400 tracking-wider">{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-2 place-items-center">
          {blanks}
          {days}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// DASHBOARD PAGE CONTENT
// ==========================================
const Dashboard = () => {
  const navigate = useNavigate();
  const wardPatients = patientData.filter((patient) => patient.status === 'Active');

  return (
    <>
      <h1 className="text-[24px] font-bold text-gray-900 mb-6 tracking-tight">Dashboard</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Stats Cards Area */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <button 
            onClick={() => navigate('/patients')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center justify-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2">Today's Patients</h3>
            <p className="text-[64px] font-semibold text-gray-900 leading-none">15</p>
          </button>

          <button 
            onClick={() => navigate('/ward')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center justify-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2">Ward Number</h3>
            <p className="text-[64px] font-semibold text-gray-900 leading-none">02</p>
          </button>

          <button 
            onClick={() => navigate('/appointments')}
            className="bg-white rounded-[2rem] p-5 flex flex-col items-center justify-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2">Appointments</h3>
            <p className="text-[64px] font-semibold text-gray-900 leading-none">12</p>
          </button>

          <button className="bg-white rounded-[2rem] p-5 flex flex-col items-center justify-center shadow-[4px_0_20px_rgba(0,0,0,0.05)] h-36 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 outline-none w-full">
            <h3 className="text-gray-900 font-semibold text-[20px] mb-2">Surgeries</h3>
            <p className="text-[64px] font-semibold text-gray-900 leading-none">01</p>
          </button>
        </div>

        {/* Calendar Widget Area */}
        <div className="lg:col-span-1 h-[310px]">
          <CalendarWidget />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <h2 className="text-[18px] font-semibold text-gray-900 tracking-tight">Emergency Patients</h2>
        <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col min-h-0">
          <div className="overflow-y-auto flex-1 pr-2">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                  <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
                  <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
                  <th className="py-4 px-6 whitespace-nowrap">Ward</th>
                  <th className="py-4 px-6 whitespace-nowrap">Bed Number</th>
                  <th className="py-4 px-6 whitespace-nowrap">Diagnosis</th>
                  <th className="py-4 px-6 whitespace-nowrap">Admitted on</th>
                  <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Activity</th>
                </tr>
              </thead>
              <tbody>
                {wardPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 font-medium text-gray-800">{patient.id}</td>
                    <td className="py-4 px-6">{patient.name}</td>
                    <td className="py-4 px-6">ICU</td>
                    <td className="py-4 px-6">{patient.bedNumber}</td>
                    <td className="py-4 px-6">{patient.department}</td>
                    <td className="py-4 px-6">{patient.admitted}</td>
                    <td className="py-4 px-6 flex justify-center items-center">
                      <button
                        onClick={() => navigate(`/patients/${patient.id}`)}
                        className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                        title="View Patient Details"
                      >
                        <Eye size={20} strokeWidth={2.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;