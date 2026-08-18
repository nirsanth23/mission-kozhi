import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Filter,
  Plus,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Trash2,
  FolderHeart,
  Download,
  Inbox
} from "lucide-react";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import { useMedicines } from "../context/MedicineContext.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function MedicineGroups() {
  const { groups, deleteGroup } = useMedicineGroups();
  const { medicines } = useMedicines();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const totalCount = groups.length;

  // Filter Pipeline matching input queries
  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) =>
      (g.groupName || g.name || "").toLowerCase().includes(q)
    );
  }, [groups, query]);

  // Reset pagination to page 1 upon searching
  React.useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredRows.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredRows, currentPage, rowsPerPage]);

  // Compute lookup dictionary to count group capacity efficiently
  const medicineCountByGroup = useMemo(() => {
    const counts = {};
    medicines.forEach((m) => {
      if (m.group) {
        counts[m.group] = (counts[m.group] || 0) + 1;
      }
    });
    return counts;
  }, [medicines]);

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">

      {/* BREADCRUMB HEADER NAV */}
      <Breadcrumbs
        items={[
          { label: "Inventory", to: "/inventory" },
          { label: "Medicine Groups" },
        ]}
      />

      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Medicine Groups</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Categorization and therapeutic partitioning of clinical inventory.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Download size={16} /> Export Metrics
          </button>
          <Link
            to="/medicine-groups/new"
            className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-colors"
          >
            <Plus size={16} /> Add New Group
          </Link>
        </div>
      </div>

      {/* FILTER & TOOLBAR CARD MODULE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#061E8A] bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-lg">
          <FolderHeart size={14} className="text-[#061E8A]" />
          <span>Active Sub-categories:</span>
          <span className="bg-[#061E8A] text-white rounded px-1.5 py-0.5 font-black">{String(totalCount).padStart(2, "0")}</span>
        </div>

        {/* Search Field Box wrapper */}
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search therapeutic categories..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
            />
          </div>
          <button className="flex items-center gap-1.5 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white shadow-sm hover:bg-slate-50">
            <Filter size={14} /> Filter View
          </button>
        </div>
      </div>

      {/* MEDICINE GROUPS LIST DATA SHEET TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
            <tr>
              <th className="px-8 py-4 w-7/12">Group Name</th>
              <th className="px-6 py-4 w-3/12">No. of Associated Medicines</th>
              <th className="px-8 py-4 text-center w-2/12">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">No Groups Found</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">Try altering your search keywords.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((g, idx) => {
                const displayName = g.groupName || g.name;
                const count = medicineCountByGroup[displayName] ?? 0;

                return (
                  <tr key={`${displayName}-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-slate-900 font-bold text-sm">{displayName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded ${count === 0 ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-700'
                        }`}>
                        {String(count).padStart(2, "0")} Medicines
                      </span>
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex items-center justify-center gap-4">
                        <Link
                          to={`/medicine-groups/${encodeURIComponent(displayName)}`}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link
                          to={`/medicine-groups/${g.id}/edit`}
                          className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: g.id, name: displayName })}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Group"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* COMPREHENSIVE PAGINATION FOOTER BLOCK */}
        {filteredRows.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {((currentPage - 1) * rowsPerPage) + 1} to {Math.min(currentPage * rowsPerPage, filteredRows.length)} of {filteredRows.length} categories
            </span>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page
                      ? "bg-[#061E8A] text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"
                      }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CONFIRM SYSTEM DISPATCH DELETE MODAL */}
      <ConfirmDeleteModal
        open={!!deleteTarget}
        title="Delete Medicine Group"
        message={`Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={async () => {
          try {
            await deleteGroup(deleteTarget.id);
          } catch (e) {
            console.error(e);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}