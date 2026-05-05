import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
  Search, Eye, Pencil, Trash2, ChevronDown, ChevronLeft, ChevronRight, PackagePlus,
} from "lucide-react";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function Medicines() {

  const { medicines, groups, deleteMedicine } = useMedicines();
  const totalCount = medicines.length;


  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }

  // We use CSS grid instead of an HTML table to keep columns lined up nicely when the screen size changes.
  const columns = useMemo(() => [
    { key: "name", label: "Medicine Name", width: "2fr" },
    { key: "id", label: "Medicine ID", width: "1.2fr" },
    { key: "group", label: "Group Name", width: "1.5fr" },
    { key: "stock", label: "Stock in Qty", width: "1fr" },
    { key: "action", label: "Action", width: "1.4fr", align: "center" },
  ], []);

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Filter the list directly in the browser so the search feels instant, instead of making a slow API call every time you type.
  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter((x) => {
      const matchQuery = !q || x.name.toLowerCase().includes(q) || String(x.id).includes(q);
      const matchGroup = !group || x.group === group;
      return matchQuery && matchGroup;
    });
  }, [medicines, query, group]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [query, group]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredRows, currentPage]);

  return (
    <div>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <Link to="/inventory" className="text-slate-400 font-extrabold hover:opacity-80">Inventory</Link>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            Medicines <span className="text-slate-900">({totalCount})</span>
          </h1>
        </div>
        <Link
          to="/medicines/new"
          className="rounded-xl bg-[#53B4E4] px-5 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
        >
          + Add New Medicine
        </Link>
      </div>

      <div className="mt-6 flex items-center justify-between gap-6">
        <div className="relative w-[320px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Medicine"
            className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
          />
          <Search size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
        </div>

        <div className="relative w-[260px]">
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="w-full appearance-none rounded-lg bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-card outline-none"
          >
            <option value="">- All Groups -</option>
            {groups.map((g) => (
              <option key={g.id} value={g.groupName}>{g.groupName}</option>
            ))}
          </select>
          <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" />
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-white shadow-card">
        <div className="px-10 py-6">
          <div

            className="grid text-sm font-bold text-slate-800"
            style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
          >
            {columns.map((c) => (
              <div key={c.key} className={c.align === "center" ? "text-center" : ""}>{c.label}</div>
            ))}
          </div>
        </div>

        <div className="px-10 pb-6">

          {filteredRows.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">No medicines found.</p>
          )}
          {paginatedRows.map((r, idx) => (
            <div
              key={`${r.id}-${idx}`}
              className="grid items-center py-5 text-sm text-slate-700 border-t border-slate-100"
              style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
            >
              <div className="font-medium text-slate-800">{r.name}</div>
              <div>{r.id}</div>
              <div>{r.group}</div>
              <div>

                {r.stock}
                {r.expiredStock > 0 && (
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-600 font-semibold">
                    {r.expiredStock} expired
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-4">

                <Link to={`/medicines/${r.id}`} className="text-[#1E40AF] hover:opacity-80" title="View">
                  <Eye size={17} />
                </Link>
                <Link to={`/medicines/${r.id}/add-stock`} className="text-[#10B981] hover:opacity-80" title="Add Stock">
                  <PackagePlus size={17} />
                </Link>
                <Link to={`/medicines/${r.id}/edit`} className="text-[#F59E0B] hover:opacity-80" title="Edit">
                  <Pencil size={17} />
                </Link>
                <PharmacistButton
                  type="button"
                  onClick={() => setDeleteTarget({ id: r.id, name: r.name })}
                  variant="transparent"
                  size="iconSm"
                  className="text-[#DC2626] hover:opacity-80"
                >
                  <Trash2 size={17} />
                </PharmacistButton>
              </div>
            </div>
          ))}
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
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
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
        title="Delete Medicine"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={() => { deleteMedicine(deleteTarget.id); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}