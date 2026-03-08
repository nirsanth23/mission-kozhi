import React, { useState, useEffect } from "react";
import { Eye, Search, SlidersHorizontal, X } from "lucide-react";
import { getAllReports } from "../../../services/adminService";

const fallbackReports = [
  { id: 1, patientName: "Harikeshan", patientId: "HMS-GM-18", phoneNumber: "0761673051", reportType: "Blood Report", status: "Available" },
  { id: 2, patientName: "Nirukshit", patientId: "HMS-CD-06", phoneNumber: "0779914009", reportType: "Urine report", status: "Pending" },
  { id: 3, patientName: "Harikeshan", patientId: "HMS-GM-18", phoneNumber: "0761673051", reportType: "Blood Report", status: "Available" },
  { id: 4, patientName: "Harikeshan", patientId: "HMS-GM-18", phoneNumber: "0761673051", reportType: "Blood Report", status: "Available" },
  { id: 5, patientName: "Nirukshit", patientId: "HMS-CD-06", phoneNumber: "0779914009", reportType: "Urine report", status: "Pending" },
  { id: 6, patientName: "Harikeshan", patientId: "HMS-GM-18", phoneNumber: "0761673051", reportType: "Blood Report", status: "Available" },
  { id: 7, patientName: "Harikeshan", patientId: "HMS-GM-18", phoneNumber: "0761673051", reportType: "Blood Report", status: "Available" },
];

const AdminReportsList = () => {
  const [reports, setReports] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingReport, setViewingReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [usingApi, setUsingApi] = useState(false);
  const itemsPerPage = 7;

  const fetchReports = async () => {
    try {
      const response = await getAllReports();
      setReports(response.data);
      setUsingApi(true);
    } catch (error) {
      console.log("Backend not available, using static data");
      setReports(fallbackReports);
      setUsingApi(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredReports = reports.filter(
    (report) =>
      report.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.patientId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reportType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[14px] text-gray-500">Loading reports...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-1">
        <h1 className="text-[24px] font-bold text-gray-900">List Of Reports</h1>
        <p className="text-[14px] text-gray-500">
          There is the latest update for the last 7 days. check now
        </p>
      </div>

      {/* API Status Banner */}
      {!usingApi && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-[10px] px-4 py-2 mb-3 text-[12px] text-yellow-700">
          ⚠️ Backend not connected — showing demo data. Start the Spring Boot server to enable live data.
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-2">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-[18px] font-semibold text-gray-900">Reports</h2>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search Report.."
                className="pl-4 pr-10 py-2 border border-gray-300 rounded-[10px] text-[14px] w-56 focus:outline-none focus:ring-2 focus:ring-[#4FC3F7] focus:border-transparent"
              />
              <Search
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>

            {/* Filter Icon */}
            <button className="p-2 hover:bg-gray-100 rounded-[10px] transition-colors text-gray-500">
              <SlidersHorizontal size={18} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Name</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">ID</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Phone Number</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Report Type</th>
                <th className="text-left px-6 py-3 text-[14px] font-semibold text-gray-700">Availability Status</th>
                <th className="text-center px-6 py-3 text-[14px] font-semibold text-gray-700">View report</th>
              </tr>
            </thead>
            <tbody>
              {paginatedReports.map((report) => (
                <tr
                  key={report.id}
                  className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-6 py-4 text-[14px] text-gray-800">{report.patientName}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{report.patientId}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{report.phoneNumber}</td>
                  <td className="px-6 py-4 text-[14px] text-gray-600">{report.reportType}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-block px-4 py-1.5 rounded-full text-[12px] font-medium text-white
                        ${report.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#FFA726]"}`}
                    >
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => setViewingReport(report)}
                      className="text-[#4FC3F7] hover:text-[#39B0E6] transition-colors inline-flex"
                      title="View Report"
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {paginatedReports.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-[14px] text-gray-400">
                    No reports found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-end px-6 py-4 border-t border-gray-100 gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-[14px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >
              &lt;
            </button>
            <span className="text-[14px] text-gray-600">
              Page {String(currentPage).padStart(2, "0")}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-[14px] text-gray-500 hover:text-gray-800 disabled:opacity-40 transition-colors"
            >
              &gt;
            </button>
          </div>
        )}
      </div>

      {/* View Report Modal */}
      {viewingReport && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[18px] font-semibold text-gray-900">Report Details</h3>
              <button
                onClick={() => setViewingReport(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3 text-[14px]">
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Patient Name</span>
                <span className="text-gray-900 font-medium">{viewingReport.patientName}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">ID</span>
                <span className="text-gray-900 font-medium">{viewingReport.patientId}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Phone Number</span>
                <span className="text-gray-900 font-medium">{viewingReport.phoneNumber}</span>
              </div>
              <div className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-gray-500">Report Type</span>
                <span className="text-gray-900 font-medium">{viewingReport.reportType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span
                  className={`px-3 py-1 rounded-full text-[12px] font-medium text-white
                    ${viewingReport.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#FFA726]"}`}
                >
                  {viewingReport.status}
                </span>
              </div>
            </div>
            <button
              onClick={() => setViewingReport(null)}
              className="mt-6 w-full px-4 py-2.5 bg-[#4FC3F7] text-white rounded-[10px] text-[14px] font-medium hover:bg-[#39B0E6] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminReportsList;
