import React from "react";
import { Trash2, X } from "lucide-react";

/**
 * Reusable delete confirmation modal.
 *
 * Props:
 *   open        — boolean, whether to show the modal
 *   title       — string, e.g. "Delete Medicine"
 *   message     — string, e.g. "Are you sure you want to delete Paracetamol?"
 *   onConfirm   — function called when user clicks Delete
 *   onCancel    — function called when user clicks Cancel or X
 */
export default function ConfirmDeleteModal({ open, title, message, onConfirm, onCancel }) {
    if (!open) return null;

    return (
        // Backdrop
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={onCancel}
        >
            {/* Modal box */}
            <div
                className="relative w-full max-w-md rounded-2xl bg-white px-8 py-8 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button */}
                <button
                    onClick={onCancel}
                    className="absolute right-5 top-5 text-slate-400 hover:text-slate-600"
                >
                    <X size={20} />
                </button>

                {/* Icon */}
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
                    <Trash2 size={26} className="text-[#E14B4B]" />
                </div>

                {/* Text */}
                <h2 className="mt-5 text-xl font-extrabold text-slate-900">
                    {title || "Confirm Delete"}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {message || "Are you sure you want to delete this? This action cannot be undone."}
                </p>

                {/* Buttons */}
                <div className="mt-8 flex items-center gap-4">
                    <button
                        onClick={onCancel}
                        className="flex-1 rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 rounded-xl bg-[#E14B4B] py-3 text-sm font-semibold text-white hover:opacity-90"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}