import React, { useState, useEffect } from "react";
import { Trash2, X, AlertTriangle } from "lucide-react";

export default function ConfirmDisposalModal({ open, title, message, type = "medicine", onConfirm, onCancel }) {
    const [reason, setReason] = useState("");
    const [customReason, setCustomReason] = useState("");
    const [error, setError] = useState("");

    const optionsMap = {
        medicine: [
            { value: "Expired", label: "Expired Stock" },
            { value: "Damaged", label: "Damaged / Broken Packaging" },
            { value: "Recalled", label: "Manufacturer Recall" },
            { value: "Written Off", label: "Written Off / Waste" },
            { value: "Incorrect Entry", label: "Incorrect Entry" },
            { value: "Other", label: "Other (Specify...)" }
        ],
        asset: [
            { value: "Damaged/Broken", label: "Damaged / Broken" },
            { value: "Expired", label: "Expired / Obsolete" },
            { value: "Written Off", label: "Written Off" },
            { value: "Dispatched to Ward", label: "Dispatched to Ward" },
            { value: "Transferred", label: "Transferred to Facility" },
            { value: "Incorrect Entry", label: "Incorrect Entry" },
            { value: "Other", label: "Other (Specify...)" }
        ],
        prescription: [
            { value: "Patient Request", label: "Patient Request" },
            { value: "Doctor Recalled", label: "Doctor Recalled / Revised" },
            { value: "Duplicate Entry", label: "Duplicate / Incorrect Entry" },
            { value: "Out of Stock", label: "Medicines Out of Stock" },
            { value: "Other", label: "Other (Specify...)" }
        ]
    };

    const options = optionsMap[type] || optionsMap.medicine;

    useEffect(() => {
        if (open) {
            setReason("");
            setCustomReason("");
            setError("");
        }
    }, [open]);

    if (!open) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!reason) {
            setError("Please select a reason.");
            return;
        }
        if (reason === "Other" && !customReason.trim()) {
            setError("Please specify the custom reason.");
            return;
        }
        
        const finalReason = reason === "Other" ? customReason.trim() : reason;
        onConfirm(finalReason);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
            onClick={onCancel}
        >
            {/* Modal Box Canvas container matching premium Figma workspace spec layouts */}
            <div
                className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-100 flex flex-col items-center animate-in fade-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Absolute top right close trigger tool */}
                <button
                    type="button"
                    onClick={onCancel}
                    className="absolute right-4 top-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors"
                    title="Close"
                >
                    <X size={16} />
                </button>

                {/* Soft semantic hazard round background badge indicator box */}
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#BA1A1A] border border-red-100/50 mt-2">
                    <Trash2 size={20} />
                </div>

                {/* Content Headings & Labels blocks matching typography grids */}
                <h2 className="mt-4 text-base font-extrabold text-slate-900 tracking-tight text-center">
                    {title || "Confirm Disposal & Delete"}
                </h2>
                <p className="mt-2 text-xs font-medium text-slate-500 leading-relaxed text-center max-w-[280px]">
                    {message || "Are you sure you want to proceed? This will soft-delete the record and log it in the Disposal Report."}
                </p>

                {/* Reason Selection Form */}
                <form onSubmit={handleSubmit} className="mt-5 w-full space-y-4 text-left">
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">
                            Select Reason <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={reason}
                            onChange={(e) => {
                                setReason(e.target.value);
                                setError("");
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#BA1A1A] focus:bg-white transition-all text-slate-700 h-[38px]"
                            required
                        >
                            <option value="">-- Select Reason for Disposal --</option>
                            {options.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {reason === "Other" && (
                        <div className="animate-in fade-in duration-200">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">
                                Custom Reason <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Specify custom reason..."
                                value={customReason}
                                onChange={(e) => {
                                    setCustomReason(e.target.value);
                                    setError("");
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#BA1A1A] focus:bg-white transition-all text-slate-700 h-[38px]"
                                required
                            />
                        </div>
                    )}

                    {error && (
                        <div className="flex items-center gap-1.5 text-red-600 text-[10px] font-bold mt-1 bg-red-50 p-2 rounded-lg border border-red-100">
                            <AlertTriangle size={12} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Operational Confirmation Controls split panel buttons */}
                    <div className="mt-6 flex items-center gap-3 w-full border-t border-slate-100 pt-4">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex-grow bg-white border border-slate-200 text-slate-600 py-2 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-grow bg-[#BA1A1A] text-white py-2 rounded-xl text-xs font-bold shadow-md shadow-red-900/10 hover:bg-[#a11616] transition-colors"
                        >
                            Confirm Disposal
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
