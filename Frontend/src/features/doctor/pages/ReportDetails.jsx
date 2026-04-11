import React, { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { getDoctorReports } from '../api/reportsApi';

const ReportDetails = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      try {
        setLoading(true);
        const data = await getDoctorReports();
        setReports(data);
      } catch (err) {
        console.error('Failed to load reports:', err);
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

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
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400 italic">Loading reports...</td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400 italic">No reports found.</td>
                </tr>
              ) : (
                reports.map((report, index) => (
                  <tr 
                    key={index} 
                    className="text-[13px] text-gray-600 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 font-medium text-gray-800">{report.id}</td>
                    <td className="py-4 px-6">{report.reportType}</td>
                    <td className="py-4 px-6 font-bold">{report.reportName}</td>
                    <td className="py-4 px-6 font-medium">{report.generatedBy}</td>
                    <td className="py-4 px-6">{report.generatedDate}</td>
                    <td className="py-4 px-6 flex justify-center items-center">
                      <button 
                        className="text-[#53B4E4] hover:text-[#53B4E4] transition-colors p-1 outline-none"
                        title="View Report"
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

export default ReportDetails;