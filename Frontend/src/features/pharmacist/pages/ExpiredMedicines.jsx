import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
    Search, Eye, ChevronDown, ChevronLeft, ChevronRight, AlertTriangle,
} from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function ExpiredMedicines() {
    const { medicines } = useMedicines();

    const [query, setQuery]   = useState("");
    const [expand, setExpand] = useState(null); // medicine id whose batches are shown

    // Flatten: only medicines that have at least one expired batch
    const expiredMedicines = useMemo(() => {
        return medicines
            .map((m) => ({
                ...m,
                expiredBatches: (m.stockBatches ?? []).filter((b) => b.expired),
            }))
            .filter((m) => m.expiredBatches.length > 0);
    }, [medicines]);

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return expiredMedicines;
        return expiredMedicines.filter(
            (m) =>
                m.name.toLowerCase().includes(q) ||
                String(m.id).includes(q) ||
                (m.group ?? "").toLowerCase().includes(q)
        );
    }, [expiredMedicines, query]);

    const columns = [
        { key: "name",          label: "Medicine Name",   width: "2fr"   },
        { key: "id",            label: "Medicine ID",      width: "1fr"   },
        { key: "group",         label: "Group",            width: "1.4fr" },
        { key: "expiredStock",  label: "Expired Qty",      width: "1fr"   },
        { key: "activeStock",   label: "Active Qty",       width: "1fr"   },
        { key: "batches",       label: "Expired Batches",  width: "1fr",  align: "center" },
        { key: "action",        label: "Action",           width: "0.8fr", align: "center" },
    ];

    const gridCols = columns.map((c) => c.width).join(" ");

    return (
        <div>
            {/* Header */}
            <div className="flex items-start justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">
                        <Link to="/inventory" className="text-slate-400 font-extrabold hover:opacity-80">Inventory</Link>
                        <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
                        Expired Medicines{" "}
                        <span className="text-slate-900">({expiredMedicines.length})</span>
                    </h1>
                </div>

                {/* Summary pill */}
                {expiredMedicines.length > 0 && (
                    <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-5 py-3">
                        <AlertTriangle size={16} className="text-red-500" />
                        <span className="text-sm font-semibold text-red-600">
              {expiredMedicines.reduce((a, m) => a + m.expiredStock, 0)} units expired across{" "}
                            {expiredMedicines.length} medicine{expiredMedicines.length !== 1 ? "s" : ""}
            </span>
                    </div>
                )}
            </div>

            {/* Search */}
            <div className="mt-6">
                <div className="relative w-[320px]">
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search by name, ID or group"
                        className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
                    />
                    <Search size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
                </div>
            </div>

            {/* Table */}
            <div className="mt-6 rounded-2xl bg-white shadow-card">
                {/* Column headers */}
                <div className="px-10 py-6">
                    <div
                        className="grid text-sm font-bold text-slate-800"
                        style={{ gridTemplateColumns: gridCols }}
                    >
                        {columns.map((c) => (
                            <div key={c.key} className={c.align === "center" ? "text-center" : ""}>
                                {c.label}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Rows */}
                <div className="px-10 pb-6">
                    {rows.length === 0 && (
                        <div className="py-16 text-center">
                            <p className="text-sm font-semibold text-slate-500">
                                {query ? "No matching expired medicines found." : "No expired medicines found!"}
                            </p>
                        </div>
                    )}

                    {rows.map((m) => (
                        <React.Fragment key={m.id}>
                            {/* Medicine row */}
                            <div
                                className="grid items-center py-5 text-sm text-slate-700 border-t border-slate-100"
                                style={{ gridTemplateColumns: gridCols }}
                            >
                                <div className="font-medium text-slate-800">{m.name}</div>
                                <div>{m.id}</div>
                                <div>{m.group || "-"}</div>

                                {/* Expired qty */}
                                <div>
                  <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-600">
                    {m.expiredStock}
                  </span>
                                </div>

                                {/* Active qty */}
                                <div>
                  <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                          m.activeStock > 0
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {m.activeStock}
                  </span>
                                </div>

                                {/* Expand batches toggle */}
                                <div className="flex justify-center">
                                    <PharmacistButton
                                        type="button"
                                        onClick={() => setExpand(expand === m.id ? null : m.id)}
                                        variant="outline"
                                        size="sm"
                                        className="border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-600 hover:bg-red-100"
                                    >
                                        {m.expiredBatches.length} batch{m.expiredBatches.length !== 1 ? "es" : ""}
                                        <ChevronDown
                                            size={14}
                                            className={`transition-transform duration-200 ${expand === m.id ? "rotate-180" : ""}`}
                                        />
                                    </PharmacistButton>
                                </div>

                                {/* View action */}
                                <div className="flex justify-center">
                                    <Link
                                        to={`/medicines/${m.id}`}
                                        className="text-[#1E40AF] hover:opacity-80"
                                        title="View Medicine"
                                    >
                                        <Eye size={17} />
                                    </Link>
                                </div>
                            </div>

                            {/* Expanded batch rows */}
                            {expand === m.id && (
                                <div className="mb-4 ml-6 rounded-xl border border-red-100 bg-red-50 overflow-hidden">
                                    {/* Batch header */}
                                    <div className="grid grid-cols-4 px-6 py-3 text-xs font-bold text-slate-600 border-b border-red-100">
                                        <div>Batch</div>
                                        <div>Quantity</div>
                                        <div>Mfg. Date</div>
                                        <div>Expiry Date</div>
                                    </div>

                                    {m.expiredBatches.map((batch, idx) => (
                                        <div
                                            key={batch.id}
                                            className="grid grid-cols-4 px-6 py-3 text-xs text-slate-700 border-b border-red-100 last:border-0"
                                        >
                                            <div className="font-semibold text-slate-800">Batch {idx + 1}</div>
                                            <div>{batch.quantity}</div>
                                            <div>{batch.manufacturingDate || "-"}</div>
                                            <div className="font-semibold text-red-500">{batch.expiryDate || "-"}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </React.Fragment>
                    ))}
                </div>
            </div>

            {/* Pagination */}
            <div className="mt-6 flex items-center justify-between">
                <p className="text-sm text-slate-700">
                    Showing {rows.length} of {expiredMedicines.length} results
                </p>
                <div className="flex items-center gap-3">
                    <PharmacistButton variant="iconSolid" size="squareMd">
                        <ChevronLeft size={18} />
                    </PharmacistButton>
                    <div className="flex items-center gap-2 rounded-lg bg-white shadow-card px-4 py-2">
                        <span className="text-sm font-semibold text-slate-700">Page 01</span>
                        <ChevronDown size={16} className="text-slate-600" />
                    </div>
                    <PharmacistButton variant="iconSolid" size="squareMd">
                        <ChevronRight size={18} />
                    </PharmacistButton>
                </div>
            </div>
        </div>
    );
}