import React, { useState, useEffect, useCallback } from "react";
import { Search, Filter, Loader2, ChevronLeft, ChevronRight, ChevronDown, Plus } from "lucide-react";
import { getAllLabTechnicians } from "../../../services/adminService";
import { useNavigate, Link } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumbs";

const ITEMS_PER_PAGE = 7;

const LabTechnicianList = () => {
  // State variables for component data
  const [labTechs, setLabTechs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  // Fetch lab technician data from the backend
  const fetchLabTechs = useCallback(async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllLabTechnicians(q);
      setLabTechs(data);
      setPage(1);
    } catch {
      setError("Could not load lab technicians.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data load
  useEffect(() => { fetchLabTechs(); }, [fetchLabTechs]);

  // Debounce the search input
  useEffect(() => {
    const t = setTimeout(() => fetchLabTechs(search), 350);
    return () => clearTimeout(t);
  }, [search, fetchLabTechs]);

  // Calculate total pages and current page data
  const totalPages = Math.max(1, Math.ceil(labTechs.length / ITEMS_PER_PAGE));
  const paginated = labTechs.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col h-full p-6">
      {/* Page Header section */}
      <Breadcrumbs
        items={[
          { label: "User & Role Management", to: "/admin/management/users" },
          { label: "Lab Technicians" }
        ]}
      />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#061E8A]">List Lab Technicians</h1>
          <p className="text-sm text-gray-500 mt-1">Showing all registered lab technicians</p>
        </div>
        <button
          onClick={() => navigate("/admin/add-user?role=Lab%20Technician")}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Plus size={14} />
          <span>Add Lab Tech</span>
        </button>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col flex-1 overflow-hidden">
        {/* Card Header */}
        <div className="p-5 border-b border-gray-50 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">Lab Technicians</h2>
          <div className="flex items-center gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by Name or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-4 pr-10 py-1.5 w-64 bg-gray-50 border border-gray-200 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-[#4FC3F7]"
              />
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
            <button className="p-1.5 hover:bg-gray-100 rounded-md text-gray-600 transition-colors">
              <Filter size={18} />
            </button>
          </div>
        </div>

        {/* Table section */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-gray-400">
              <Loader2 className="animate-spin mr-2" size={20} /> Loading…
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-40 text-red-500 text-sm">{error}</div>
          ) : paginated.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">No lab technicians found.</div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#F8FAFC]">
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">Name</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">HMS ID</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">NIC</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">Assigned Lab</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">Phone Number</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm text-center whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((ct) => (
                  <tr key={ct.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 text-sm font-medium whitespace-nowrap">
                      <Link
                        to={`/admin/management/user/${ct.id}?role=Lab Technician&name=${encodeURIComponent(ct.name)}`}
                        className="text-gray-700 hover:text-[#4FC3F7] transition-colors font-semibold"
                      >
                        {ct.name}
                      </Link>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{ct.labTechId}</td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{ct.nic}</td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{ct.assignedLab}</td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{ct.phoneCode} {ct.phone}</td>
                    <td className="py-4 px-6 text-sm text-center">
                      <span className={`inline-block px-6 py-1.5 rounded-md text-white font-medium text-xs w-28 text-center ${ct.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#EF5350]"}`}>
                        {ct.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination controls */}
        <div className="p-4 border-t border-gray-100 flex justify-end items-center gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1 border border-gray-200 rounded text-gray-500 hover:bg-gray-50 disabled:opacity-40"><ChevronLeft size={16} /></button>
          <div className="flex items-center border border-gray-200 rounded px-3 py-1 bg-white text-sm text-gray-700 gap-1">
            <span>Page {String(page).padStart(2, "0")} / {totalPages}</span><ChevronDown size={14} className="text-gray-500" />
          </div>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1 border border-gray-200 rounded text-gray-500 hover:bg-gray-50 disabled:opacity-40"><ChevronRight size={16} /></button>
        </div>
      </div>
    </div>
  );
};
export default LabTechnicianList;
