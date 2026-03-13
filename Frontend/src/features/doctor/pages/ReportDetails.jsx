import React from 'react';
import { Eye } from 'lucide-react';

// Mock data matching your exact screenshot
const reportData = [
  { id: 'P01', name: 'Kumar', report: 'X-Ray', spec: 'Feet', date: '20 January 2025', status: 'Pending' },
  { id: 'P08', name: 'Hari', report: 'Blood Test', spec: 'Cholesterol', date: '12 January 2025', status: 'Available' },
  { id: 'P02', name: 'Gaja', report: 'ECG', spec: 'Cardio', date: '18 January 2025', status: 'Available' },
  { id: 'P18', name: 'Thuva', report: 'MRI', spec: 'Brain', date: '19 January 2025', status: 'Pending' },
  { id: 'P09', name: 'Kavi', report: 'X-Ray', spec: 'Hand', date: '10 January 2025', status: 'Available' },
  { id: 'P12', name: 'Niru', report: 'ECG', spec: 'Cardio', date: '20 January 2025', status: 'Available' },
  { id: 'P30', name: 'Jannan', report: 'ECG', spec: 'Cardio', date: '11 January 2025', status: 'Pending' },
  { id: 'P16', name: 'Sailu', report: 'Blood Test', spec: 'Diabetics', date: '10 January 2025', status: 'Pending' },
  { id: 'P10', name: 'Nirshanth', report: 'MRI', spec: 'Full body', date: '09 January 2025', status: 'Available' },
  { id: 'P26', name: 'Vibush', report: 'ECG', spec: 'Cardio', date: '12 January 2025', status: 'Pending' },
];

const ReportDetails = () => {
  return (
    <div className="flex flex-col gap-6 h-full">
      
      {/* HEADER */}
      <h1 className="text-[24px] font-bold text-gray-900 tracking-tight shrink-0">
        Report Details
      </h1>

      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-[2rem] p-4 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
        <div className="overflow-y-auto flex-1 pr-2">
          <table className="w-full text-left border-collapse">
            
            <thead className="sticky top-0 bg-white z-10">
              <tr className="bg-[#F4F5F7] text-gray-800 text-[13px] font-bold tracking-wide">
                <th className="py-4 px-6 rounded-l-xl whitespace-nowrap">Patient ID</th>
                <th className="py-4 px-6 whitespace-nowrap">Patient Name</th>
                <th className="py-4 px-6 whitespace-nowrap">Report</th>
                <th className="py-4 px-6 whitespace-nowrap">Specifications of Test</th>
                <th className="py-4 px-6 whitespace-nowrap">Requested Before</th>
                <th className="py-4 px-6 text-center rounded-r-xl whitespace-nowrap">Availability</th>
              </tr>
            </thead>
            
            <tbody>
              {reportData.map((row, index) => (
                <tr 
                  key={index} 
                  className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                >
                  <td className="py-4 px-6 font-medium text-gray-800">{row.id}</td>
                  <td className="py-4 px-6">{row.name}</td>
                  <td className="py-4 px-6">{row.report}</td>
                  <td className="py-4 px-6">{row.spec}</td>
                  <td className="py-4 px-6">{row.date}</td>
                  <td className="py-4 px-6 flex justify-center items-center">
                    
                    {/* Render either the exact Pending pill OR the Blue Eye Icon based on status */}
                    {row.status === 'Pending' ? (
                      <span className="bg-[#DF8686] text-white px-5 py-1.5 rounded-full font-semibold text-[12px] tracking-wide">
                        Pending
                      </span>
                    ) : (
                      <button 
                        className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                        title="View Report"
                      >
                        <Eye size={20} strokeWidth={2.5} />
                      </button>
                    )}
                    
                  </td>
                </tr>
              ))}
            </tbody>
            
          </table>
        </div>
      </div>

    </div>
  );
};

export default ReportDetails;