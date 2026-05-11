import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye, Pencil, Trash2 } from "lucide-react";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import { useMedicines } from "../context/MedicineContext.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function MedicineGroups() {
  const { groups, deleteGroup } = useMedicineGroups();
  const { medicines } = useMedicines();


  const [deleteTarget, setDeleteTarget] = useState(null);

  const totalCount = groups.length;
  const totalLabel = String(totalCount).padStart(2, "0");

  const columns = useMemo(() => [
    { key: "name", label: "Group Name", width: "2.2fr" },
    { key: "count", label: "No of Medicines", width: "1.2fr" },
    { key: "action", label: "Action", width: "1.2fr", align: "center" },
  ], []);

  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;


  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) =>
      (g.groupName || g.name || "").toLowerCase().includes(q)
    );
  }, [groups, query]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredRows, currentPage]);

  // Count how many medicines are in each group here so we don't have to recalculate it for every single row in the table.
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
    <div>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <Link to="/inventory" className="text-slate-400 font-extrabold hover:opacity-80">Inventory</Link>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            Medicine Groups <span className="text-slate-900">({totalLabel})</span>
          </h1>
        </div>
        <Link
          to="/medicine-groups/new"
          className="rounded-xl bg-[#0F2E6B] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
        >
          + Add New Group
        </Link>
      </div>

      <div className="mt-6 flex items-center gap-6">
        <div className="relative w-[420px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Medicine Groups.."
            className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#0F2E6B]"
          />
          <Search size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
        </div>
      </div>

      <div className="mt-8 rounded-2xl bg-white shadow-card">
        <div className="px-10 py-6">
          <div

            className="grid text-sm font-bold text-slate-800"
            style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
          >
            {columns.map((c) => (
              <div key={c.key} className={c.align === "center" ? "text-center" : ""}>
                {c.label}
              </div>
            ))}
          </div>
        </div>

        <div className="px-10 pb-6">
          {paginatedRows.map((g, idx) => {
            const displayName = g.groupName || g.name;
            const count = medicineCountByGroup[displayName] ?? 0;
            return (
              <div
                key={`${displayName}-${idx}`}
                className="grid items-center py-5 text-sm text-slate-700 border-t border-slate-100"
                style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
              >
                <div className="font-medium text-slate-800">{displayName}</div>
                <div className="font-medium text-slate-800">
                  {String(count).padStart(2, "0")}
                </div>
                <div className="flex items-center justify-center gap-6">
                  <Link
                    to={`/medicine-groups/${encodeURIComponent(displayName)}`}
                    className="text-[#1E40AF] hover:opacity-80"
                  >
                    <Eye size={18} />
                  </Link>
                  <Link
                    to={`/medicine-groups/${g.id}/edit`}
                    className="text-[#F59E0B] hover:opacity-80"
                  >
                    <Pencil size={18} />
                  </Link>
                  <PharmacistButton
                    type="button"
                    onClick={() => setDeleteTarget({ id: g.id, name: displayName })}
                    variant="transparent"
                    size="iconSm"
                    className="text-[#DC2626] hover:opacity-80"
                  >
                    <Trash2 size={18} />
                  </PharmacistButton>
                </div>
              </div>
            );
          })}
          {filteredRows.length === 0 && (
            <div className="py-8 text-center text-sm text-slate-500">No medicine groups found.</div>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-700">
          Showing {filteredRows.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredRows.length)} of {filteredRows.length} results
        </p>
        <div className="flex items-center gap-3">
          <PharmacistButton
            variant="iconSolid"
            size="squareMd"
            // p - previous page 
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className={currentPage === 1 ? "opacity-50 cursor-not-allowed" : ""}
          >
            <ChevronLeft size={18} />
          </PharmacistButton>
          <div className="flex items-center gap-2 rounded-lg bg-white shadow-card px-4 py-2">
            <span className="text-sm font-semibold text-slate-700">
              Page {String(currentPage).padStart(2, '0')} of {String(totalPages).padStart(2, '0')}
            </span>
          </div>
          <PharmacistButton
            variant="iconSolid"
            size="squareMd"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className={currentPage === totalPages ? "opacity-50 cursor-not-allowed" : ""}
          >
            <ChevronRight size={18} />
          </PharmacistButton>
        </div>
      </div>

      <ConfirmDeleteModal
        open={!!deleteTarget}
        title="Delete Medicine Group"
        message={`Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`}
        // Close the delete popup after trying to delete, even if it failed.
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