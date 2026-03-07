import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function Medicines() {
  const { medicines , deleteMedicine } = useMedicines();
  const totalCount = medicines.length;
  const lastUpdated = "14 January 2025";

  // "" = placeholder like figma
  const groups = useMemo(() => ["", "Generic Medicine", "Diabetes"], []);

  const columns = useMemo(
    () => [
      { key: "name", label: "Medicine Name", width: "2.2fr" },
      { key: "id", label: "Medicine ID", width: "1.7fr" },
      { key: "group", label: "Group Name", width: "1.7fr" },
      { key: "stock", label: "Stock in Qty", width: "1fr" },
      { key: "action", label: "Action", width: "1fr", align: "center" },
    ],
    []
  );

  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter((x) => {
      const matchQuery =
        !q ||
        x.name.toLowerCase().includes(q) ||
        x.id.toLowerCase().includes(q);

      const matchGroup = !group || x.group === group;

      return matchQuery && matchGroup;
    });
  }, [medicines, query, group]);

  return (
    <div>
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <span className="text-slate-400 font-extrabold">Inventory</span>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            Medicines <span className="text-slate-900">({totalCount})</span>
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Last Updated on {lastUpdated}
          </p>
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
          <Search
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
          />
        </div>

        <div className="relative w-[260px]">
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="w-full appearance-none rounded-lg bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-card outline-none"
          >
            {groups.map((g) => (
              <option key={g || "all"} value={g}>
                {g === "" ? "- Select Group -" : g}
              </option>
            ))}
          </select>

          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-600"
          />
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-white shadow-card">
        <div className="px-10 py-6">
          <div
            className="grid text-sm font-bold text-slate-800"
            style={{
              gridTemplateColumns: columns.map((c) => c.width).join(" "),
            }}
          >
            {columns.map((c) => (
              <div
                key={c.key}
                className={c.align === "center" ? "text-center" : ""}
              >
                {c.label}
              </div>
            ))}
          </div>
        </div>

        <div className="px-10 pb-6">
          {rows.map((r, idx) => (
            <div
              key={`${r.id}-${idx}`}
              className="grid items-center py-5 text-sm text-slate-700"
              style={{
                gridTemplateColumns: columns.map((c) => c.width).join(" "),
              }}
            >
              <div className="font-medium text-slate-800">{r.name}</div>
              <div>{r.id}</div>
              <div>{r.group}</div>
              <div>{r.stock}</div>

              <div className="flex items-center justify-center gap-6">
                <Link
                  to={`/medicines/${r.id}`}
                  className="text-[#1E40AF] hover:opacity-80"
                >
                  <Eye size={18} />
                </Link>

                <Link to={`/medicines/${r.id}/edit`} className="text-[#F59E0B] hover:opacity-80">
                <Pencil size={18} />
                </Link>


              <button
                type="button"
                onClick={() => {
                  const confirmDelete = window.confirm(
                    "Are you sure you want to delete this medicine?"
                  );

                  if (confirmDelete) {
                    deleteMedicine(r.id);
                  }
                }}
                className="text-[#DC2626] hover:opacity-80"
              >
                <Trash2 size={18} />
              </button>

              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-700">
          Showing 1 - {Math.min(8, rows.length)} results of {totalCount}
        </p>

        <div className="flex items-center gap-3">
          <button className="h-10 w-10 rounded-lg bg-white shadow-card flex items-center justify-center hover:opacity-90">
            <ChevronLeft size={18} />
          </button>

          <div className="flex items-center gap-2 rounded-lg bg-white shadow-card px-4 py-2">
            <span className="text-sm font-semibold text-slate-700">Page 01</span>
            <ChevronDown size={16} className="text-slate-600" />
          </div>

          <button className="h-10 w-10 rounded-lg bg-white shadow-card flex items-center justify-center hover:opacity-90">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
