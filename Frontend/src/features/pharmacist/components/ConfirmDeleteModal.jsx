import React from "react";
import { Trash2, X } from "lucide-react";

export default function ConfirmDeleteModal({ open, title, message, onConfirm, onCancel }) {
    // Avoid rendering hidden modal markup so page interactions remain unaffected.
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
            onClick={onCancel}
        >
            {/* Modal Box Canvas container matching premium Figma workspace spec layouts */}
            <div
                className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-100 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200"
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
                <h2 className="mt-4 text-base font-extrabold text-slate-900 tracking-tight">
                    {title || "Confirm Delete"}
                </h2>
                <p className="mt-2 text-xs font-medium text-slate-500 leading-relaxed max-w-[280px]">
                    {message || "Are you sure you want to delete this? This action cannot be undone."}
                </p>

                {/* Operational Confirmation Controls split panel buttons */}
                <div className="mt-6 flex items-center gap-3 w-full border-t border-slate-50 pt-4">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex-grow bg-white border border-slate-200 text-slate-600 py-2 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="flex-grow bg-[#BA1A1A] text-white py-2 rounded-xl text-xs font-bold shadow-md shadow-red-900/10 hover:bg-[#a11616] transition-colors"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}