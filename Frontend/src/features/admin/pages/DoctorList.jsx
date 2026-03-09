import React, { useState, useEffect, useCallback } from "react";
import {
  Plus, Search, Filter, Edit, Trash2,
  ChevronLeft, ChevronRight, ChevronDown, X, Loader2,
} from "lucide-react";
import {
  getDoctors, addDoctor, updateDoctor, deleteDoctor,
} from "../services/doctorService";

// ── Blank form used for Add / Edit ─────────────────────────────────────────
const EMPTY_FORM = {
  name: "", doctorId: "", department: "", phone: "", status: "Available",
};

// ── Small reusable labeled input ────────────────────────────────────────────
function Field({ label, name, value, onChange, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        name={name}
        value={value}
        onChange={onChange}
        className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#4FC3F7]"
        required={required}
      />
    </div>
  );
}

// ── Add / Edit Modal ────────────────────────────────────────────────────────
function DoctorModal({ doctor, onClose, onSaved }) {
  const isEdit = Boolean(doctor?.id);
  const [form, setForm] = useState(doctor ?? EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = isEdit
        ? await updateDoctor(form.id, form)
        : await addDoctor(form);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X size={18} />
        </button>
        <h2 className="text-lg font-semibold text-gray-800 mb-5">
          {isEdit ? "Edit Doctor" : "Add New Doctor"}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Full Name" name="name" value={form.name} onChange={handleChange} required />
          <Field label="Doctor ID" name="doctorId" value={form.doctorId} onChange={handleChange} required />
          <Field label="Department" name="department" value={form.department} onChange={handleChange} required />
          <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} required />

          {/* Status select */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#4FC3F7]"
            >
              <option value="Available">Available</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-200 rounded-md py-2 text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 bg-[#4FC3F7] hover:bg-sky-400 text-white rounded-md py-2 text-sm font-medium disabled:opacity-60">
              {saving ? "Saving…" : isEdit ? "Update" : "Add Doctor"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main DoctorList page ────────────────────────────────────────────────────
const ITEMS_PER_PAGE = 7;

const DoctorList = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | "add" | { ...doctor }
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
    setModal(null);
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
          onClick={() => setModal("add")}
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
                    <td className="py-4 px-6 text-sm text-gray-700 font-medium">{doc.name}</td>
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
                          onClick={() => setModal(doc)}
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

      {/* ── Add / Edit Modal ─────────────────────────────────────────────── */}
      {modal && (
        <DoctorModal
          doctor={modal === "add" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}

      {/* ── Delete Confirmation ───────────────────────────────────────────── */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-base font-semibold text-gray-800 mb-2">Delete Doctor?</h3>
            <p className="text-sm text-gray-500 mb-5">
              This action cannot be undone. Are you sure you want to delete this doctor?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 border border-gray-200 rounded-md py-2 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-md py-2 text-sm font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorList;
