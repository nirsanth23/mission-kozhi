import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { Search, Filter, Eye, ChevronDown, ChevronLeft, ChevronRight, AlertTriangle, Download, Inbox, Layers } from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import usePagination from "../hooks/usePagination.js";
import { SHORTAGE_THRESHOLD } from "../utils/inventoryMetrics.js";

export default function LowStockMedicines() {
    const { medicines } = useMedicines();
    const navigate = useNavigate();

    const [query, setQuery] = useState("");
    const [expand, setExpand] = useState(null);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const lowStockMedicines = useMemo(() => {
        return medicines
            .map((m) => ({
                ...m,
                lowStockBatches: (m.stockBatches ?? []).filter((batch) => !batch.expired),
            }))
            .filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD);
    }, [medicines]);

    const rows = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return lowStockMedicines;
        return lowStockMedicines.filter(
            (m) =>
                m.name.toLowerCase().includes(q) ||
                String(m.id).includes(q) ||
                (m.group ?? "").toLowerCase().includes(q)
        );
    }, [lowStockMedicines, query]);

    const { currentPage, setCurrentPage, totalPages, paginatedItems: paginatedRows } = usePagination(rows, 1, rowsPerPage);

    const totalAlertUnits = useMemo(() => {
        return lowStockMedicines.reduce((a, m) => a + (m.activeStock ?? 0), 0);
    }, [lowStockMedicines]);

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
            
            {/* HEADER SECTION */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Low Stock Shortages</h1>
                    <p className="text-slate-500 mt-1 font-medium text-sm">
                        Critical inventory monitoring for active stock items dropping below threshold limits.
                    </p>
                </div>
                <div className="flex gap-3">
                    <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
                        <Download size={16} /> Export CSV
                    </button>
                </div>
            </div>

            {/* QUICK ALERTS & FILTERS TOOLBAR */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-orange-700 bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg">
                        <AlertTriangle size={14} />
                        <span>Shortage SKUs:</span>
                        <span className="bg-orange-600 text-white rounded px-1.5 py-0.5 font-black">
                            {String(lowStockMedicines.length).padStart(2, "0")}
                        </span>
                    </div>
                    {lowStockMedicines.length > 0 && (
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            {totalAlertUnits} Total Units Left Across Restock Stream
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2 max-w-md w-full">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0F2E6B] transition-colors" size={16} />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
                          placeholder="Search shortages by name, ID or group..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/10 focus:border-[#0F2E6B] transition-all"
                        />
                    </div>
                    <button className="flex items-center gap-1.5 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white shadow-sm hover:bg-slate-50">
                        <Filter size={14} /> Filter View
                    </button>
                </div>
            </div>

            {/* DATA TABLE SHEET */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                        <tr>
                            <th className="px-8 py-4 w-4/12">Medicine Name</th>
                            <th className="px-4 py-4 w-1/12">ID Reference</th>
                            <th className="px-4 py-4 w-2/12">Therapeutic Group</th>
                            <th className="px-4 py-4 w-1.5/12">Low Stock Qty</th>
                            <th className="px-4 py-4 w-1.5/12">Expired Qty</th>
                            <th className="px-4 py-4 text-center w-1.5/12">Active Batches</th>
                            <th className="px-8 py-4 text-right w-0.5/12">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                        {paginatedRows.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-20 text-center">
                                    <div className="flex flex-col items-center justify-center">
                                        <Inbox size={40} className="text-slate-300 mb-2" />
                                        <p className="text-sm font-bold text-slate-800">No Low Stock Shortages</p>
                                        <p className="text-slate-400 text-xs font-normal mt-0.5">All matching active stocks are currently above limits.</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedRows.map((m) => (
                                <React.Fragment key={m.id}>
                                    <tr className={`hover:bg-slate-50/30 transition-colors ${expand === m.id ? 'bg-orange-50/20' : ''}`}>
                                        <td className="px-8 py-4">
                                            <div className="flex items-center gap-3">
                                                <span className="text-slate-900 font-extrabold text-sm">{m.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-slate-400 font-mono">#{m.id}</td>
                                        <td className="px-4 py-4 text-slate-500 font-medium">{m.group || "—"}</td>
                                        <td className="px-4 py-4">
                                            <span className="bg-orange-50 text-orange-600 border border-orange-100 text-[11px] font-black px-2.5 py-0.5 rounded">
                                                {m.activeStock ?? 0} 
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className={`text-[11px] font-black px-2.5 py-0.5 rounded ${
                                                (m.expiredStock ?? 0) > 0 ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-slate-100 text-slate-400'
                                            }`}>
                                                {m.expiredStock ?? 0} 
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => setExpand(expand === m.id ? null : m.id)}
                                                className="inline-flex items-center gap-1.5 border border-slate-200 bg-white shadow-sm px-3 py-1 rounded text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition-all"
                                            >
                                                <span>{m.lowStockBatches.length} Batch{m.lowStockBatches.length !== 1 ? "es" : ""}</span>
                                                <ChevronDown size={12} className={`transition-transform duration-200 ${expand === m.id ? "rotate-180 text-orange-600" : ""}`} />
                                            </button>
                                        </td>
                                        <td className="px-8 py-4 text-right">
                                            <Link
                                                to={`/medicines/${m.id}`}
                                                className="inline-block p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </Link>
                                        </td>
                                    </tr>
                                    
                                    {/* EXPANDED INNER BATCH MATRIX INSIGHTS */}
                                    {expand === m.id && (
                                        <tr>
                                            <td colSpan={7} className="px-8 py-3 bg-orange-50/10 border-t border-b border-orange-100/40">
                                                <div className="rounded-xl border border-orange-200/50 bg-white overflow-hidden shadow-sm">
                                                    <div className="grid grid-cols-4 bg-slate-50/80 px-6 py-2.5 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                                        <div>Batch reference</div>
                                                        <div>Batch Balance</div>
                                                        <div>Manufacturing Date</div>
                                                        <div>Expiry Date</div>
                                                    </div>
                                                    <div className="divide-y divide-slate-50">
                                                        {m.lowStockBatches.map((batch, idx) => (
                                                            <div key={batch.id} className="grid grid-cols-4 px-6 py-3 text-xs text-slate-600 font-bold">
                                                                <div className="font-extrabold text-slate-800">Batch Line {String(idx + 1).padStart(2, "0")}</div>
                                                                <div>{batch.quantity} Units</div>
                                                                <div className="text-slate-400 font-medium">{batch.manufacturingDate || "—"}</div>
                                                                <div className="text-orange-600 font-black">{batch.expiryDate || "—"}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))
                        )}
                    </tbody>
                </table>

                {/* PAGINATION PANEL CONTROLS */}
                {rows.length > 0 && (
                    <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">
                            Showing {((currentPage - 1) * rowsPerPage) + 1} to {Math.min(currentPage * rowsPerPage, rows.length)} of {rows.length} shortages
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
                                        className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${
                                            currentPage === page 
                                                ? "bg-[#0F2E6B] text-white" 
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
        </div>
    );
}