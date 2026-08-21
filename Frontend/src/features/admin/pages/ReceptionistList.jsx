import React, { useState, useEffect, useCallback } from "react";
import { Search, Filter, Loader2, ChevronLeft, ChevronRight, ChevronDown, Plus } from "lucide-react";
import { getAllReceptionists } from "../../../services/adminService";
import { useNavigate, Link } from "react-router-dom";
import Breadcrumbs from "../components/Breadcrumbs";

const ITEMS_PER_PAGE = 7;

const ReceptionistList = () => {
  // State variables for component data
  const [receptionists, setReceptionists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  // Fetch receptionist data from the backend
  const fetchReceptionists = useCallback(async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllReceptionists(q);
      setReceptionists(data);
      setPage(1);
    } catch {
      setError("Could not load receptionists.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial data load
  useEffect(() => { fetchReceptionists(); }, [fetchReceptionists]);

  // Debounce the search input
  useEffect(() => {
    const t = setTimeout(() => fetchReceptionists(search), 350);
    return () => clearTimeout(t);
  }, [search, fetchReceptionists]);

  // Calculate total pages and current page data
  const totalPages = Math.max(1, Math.ceil(receptionists.length / ITEMS_PER_PAGE));
  const paginated = receptionists.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col h-full p-6">
      {/* Page Header section */}
      <Breadcrumbs
        items={[
          { label: "User & Role Management", to: "/admin/management/users" },
          { label: "Receptionists" }
        ]}
      />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#061E8A]">List Receptionists</h1>
          <p className="text-sm text-gray-500 mt-1">Showing all registered receptionists</p>
        </div>
        <button
          onClick={() => navigate("/admin/add-user?role=Receptionist")}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Plus size={14} />
          <span>Add Receptionist</span>
        </button>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col flex-1 overflow-hidden">
        {/* Card Header */}
        <div className="p-5 border-b border-gray-50 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">Receptionists</h2>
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
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">No receptionists found.</div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#F8FAFC]">
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">Name</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">HMS ID</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">NIC</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm whitespace-nowrap">Phone Number</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm text-center whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 text-sm font-medium whitespace-nowrap">
                      <Link
                        to={`/admin/management/user/${r.id}?role=Receptionist&name=${encodeURIComponent(r.name)}`}
                        className="text-gray-700 hover:text-[#4FC3F7] transition-colors font-semibold"
                      >
                        {r.name}
                      </Link>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{r.receptionistId}</td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{r.nic}</td>
                    <td className="py-4 px-6 text-sm text-gray-600 whitespace-nowrap">{r.phoneCode} {r.phone}</td>
                    <td className="py-4 px-6 text-sm text-center">
                      <span className={`inline-block px-6 py-1.5 rounded-md text-white font-medium text-xs w-28 text-center ${r.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#EF5350]"}`}>
                        {r.status}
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
export default ReceptionistList;
