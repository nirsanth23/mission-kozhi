import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ChevronUp, ChevronDown, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";

export default function MedicineGroups() {
  const navigate = useNavigate(); 
  const lastUpdated = "14 January 2025";
  const { groups } = useMedicineGroups();
  console.log("groups:", groups);

  // (For now hardcoded like figma. Later we can create GroupContext.)
  const data = useMemo(
    () => [
      { name: "Generic Medicine", count: 2 },
      { name: "Diabetes", count: 32 },
      { name: "Pain Relievers", count: 34 },
      { name: "Antibiotics", count: 2 },
      { name: "Antacids", count: 12 },
      { name: "Cholosterol", count: 5 },
      { name: "Capsules", count: 24 },
    ],
    []
  );

  const totalCount = data.length;
  const totalLabel = String(totalCount).padStart(2, "0"); // "07"

  const columns = useMemo(
    () => [
      { key: "name", label: "Group Name", width: "2.2fr" },
      { key: "count", label: "No of Medicines", width: "1.2fr" },
      { key: "action", label: "Action", width: "1.2fr", align: "center" },
    ],
    []
  );

  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((g) => g.name.toLowerCase().includes(q));
  }, [data, query]);

  // small sort icons (visual only like figma)
  const SortIcon = () => (
    <span className="ml-2 inline-flex flex-col leading-none text-slate-500">
      <ChevronUp size={12} className="-mb-[2px]" />
      <ChevronDown size={12} />
    </span>
  );

  return (
    
    <div>
      {/* Title + Add button */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <span className="text-slate-400 font-extrabold">Inventory</span>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            Medicine Groups <span className="text-slate-900">({totalLabel})</span>
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Last Updated on {lastUpdated}
          </p>
        </div>

        <Link
          to="/medicine-groups/new"
          className="rounded-xl bg-[#53B4E4] px-6 py-3 text-white"
        >
          Add New Group
        </Link>
      </div>

      {/* Search */}
      <div className="mt-6 flex items-center justify-between gap-6">
        <div className="relative w-[420px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Medicine Groups.."
            className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
          />
          <Search
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
          />
        </div>

        {/* (Empty right side – matches figma spacing) */}
        <div className="w-[260px]" />
      </div>

      {/* Table */}
      <div className="mt-8 rounded-2xl bg-white shadow-card">
        {/* Header */}
        <div className="px-10 py-6">
          <div
            className="grid text-sm font-bold text-slate-800"
            style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
          >
            {columns.map((c) => (
              <div
                key={c.key}
                className={c.align === "center" ? "text-center" : ""}
              >
                {c.key === "name" ? (
                  <span className="inline-flex items-center">
                    {c.label} <SortIcon />
                  </span>
                ) : c.key === "count" ? (
                  <span className="inline-flex items-center">
                    {c.label} <SortIcon />
                  </span>
                ) : (
                  c.label
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        <div className="px-10 pb-6">
          {groups.map((g, idx) => (
            <div
              key={`${g.name}-${idx}`}
              className="grid items-center py-5 text-sm text-slate-700"
              style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
            >
              <div className="font-medium text-slate-800">{g.name}</div>
              <div>{"00"}</div>                      
              <div className="text-center">
                <Link
                  to={`/medicine-groups/${encodeURIComponent(g.name)}`}
                  className="inline-flex items-center gap-2 font-semibold text-[#53B4E4] hover:opacity-90"
                >
                  View Full Detail <span className="text-lg leading-none">»</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
