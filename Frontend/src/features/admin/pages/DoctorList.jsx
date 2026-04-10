import React, { useState, useEffect, useCallback } from "react";
import {
  Plus, Search, Filter, Edit, Trash2,
  ChevronLeft, ChevronRight, ChevronDown, X, Loader2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  getDoctors, addDoctor, updateDoctor, deleteDoctor,
} from "../services/doctorService";

// ── Main DoctorList page ────────────────────────────────────────────────────
const ITEMS_PER_PAGE = 7;

const DoctorList = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null); // id to delete

  // ── Fetch from backend ──────────────────────────────────────────────────
  const fetchDoctors = useCallback(async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const data = await getDoctors(q);
      setDoctors(data);
      setPage(1);
    } catch {
      setError("Could not load doctors. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDoctors(); }, [fetchDoctors]);

  // ── Search with small debounce ──────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => fetchDoctors(search), 350);
    return () => clearTimeout(t);
  }, [search, fetchDoctors]);

  // ── After Add or Edit, update local list ───────────────────────────────
  function handleSaved(saved, isEdit) {
    setDoctors((prev) =>
      isEdit ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved]
    );
  }

  // ── Confirm delete ──────────────────────────────────────────────────────
  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteDoctor(deleteTarget);
      setDoctors((prev) => prev.filter((d) => d.id !== deleteTarget));
    } catch {
      alert("Failed to delete doctor.");
    } finally {
      setDeleteTarget(null);
    }
  }

  // ── Pagination ──────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(doctors.length / ITEMS_PER_PAGE));
  const paginated = doctors.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="flex flex-col h-full -mt-2">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">List Doctors</h1>
          <p className="text-sm text-gray-500 mt-1">
            Showing the latest updated doctors. Check now
          </p>
        </div>
        <button
          onClick={() => navigate("/admin/add-user?role=Doctor")}
          className="flex items-center gap-2 bg-[#4FC3F7] hover:bg-sky-400 text-white px-4 py-2 rounded-md font-medium transition-colors"
        >
          <Plus size={18} />
          <span>Add Doctor</span>
        </button>
      </div>

      {/* ── Main Card ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col flex-1 overflow-hidden">
        {/* Card header */}
        <div className="p-5 border-b border-gray-50 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">Doctors</h2>
          <div className="flex items-center gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search Doctor.."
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

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-gray-400">
              <Loader2 className="animate-spin mr-2" size={20} /> Loading…
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-40 text-red-500 text-sm px-6 text-center">
              {error}
            </div>
          ) : paginated.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">
              No doctors found.
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#F8FAFC]">
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm w-[15%]">Name</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm w-[18%]">ID</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm w-[22%]">Department</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm w-[18%]">Phone Number</th>
                  <th className="py-3 px-6 font-semibold text-gray-700 text-sm text-center w-[20%]">
                    Availability Status
                  </th>
                  <th className="py-3 px-6 text-sm w-[7%]" />
                </tr>
              </thead>
              <tbody>
                {paginated.map((doc) => (
                  <tr key={doc.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 text-sm font-medium">
                      <Link
                        to={`/admin/management/user/${doc.id}?role=Doctor&name=${encodeURIComponent(doc.name)}`}
                        className="text-gray-700 hover:text-[#4FC3F7] transition-colors font-semibold"
                      >
                        {doc.name}
                      </Link>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600">{doc.doctorId}</td>
                    <td className="py-4 px-6 text-sm text-gray-600">{doc.department}</td>
                    <td className="py-4 px-6 text-sm text-gray-600">{doc.phone}</td>
                    <td className="py-4 px-6 text-sm text-center">
                      <span
                        className={`inline-block px-6 py-1.5 rounded-md text-white font-medium text-xs w-28 text-center ${doc.status === "Available" ? "bg-[#4FC3F7]" : "bg-[#EF5350]"
                          }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-4">
                        <button
                          onClick={() => navigate(`/admin/add-user?edit=${doc.id}&role=Doctor`)}
                          className="text-yellow-500 hover:text-yellow-600 transition-colors"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(doc.id)}
                          className="text-red-500 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-gray-100 flex justify-end items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-1 border border-gray-200 rounded text-gray-500 hover:bg-gray-50 disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center border border-gray-200 rounded px-3 py-1 bg-white text-sm text-gray-700 gap-1">
            <span>Page {String(page).padStart(2, "0")}</span>
            <ChevronDown size={14} className="text-gray-500" />
          </div>

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-1 border border-gray-200 rounded text-gray-500 hover:bg-gray-50 disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

    </div>
  );
};

export default DoctorList;
