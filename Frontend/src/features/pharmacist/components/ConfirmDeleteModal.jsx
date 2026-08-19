import React from "react";
import { Trash2, X, AlertTriangle, CheckCircle, AlertOctagon, HelpCircle } from "lucide-react";

export default function ConfirmDeleteModal({
    open,
    title,
    message,
    confirmText = "Delete",
    cancelText = "Cancel",
    confirmColor = "bg-[#BA1A1A] hover:bg-[#a11616] text-white",
    iconType = "danger", // "danger", "success", "warning", "info"
    hideCancel = false,
    onConfirm,
    onCancel
}) {
    if (!open) return null;

    const getIcon = () => {
        switch (iconType) {
            case "success":
                return (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100/50 mt-2">
                        <CheckCircle size={22} />
                    </div>
                );
            case "warning":
                return (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100/50 mt-2">
                        <AlertOctagon size={22} />
                    </div>
                );
            case "info":
                return (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#061E8A] border border-blue-100/50 mt-2">
                        <HelpCircle size={22} />
                    </div>
                );
            case "danger":
            default:
                return (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#BA1A1A] border border-red-100/50 mt-2">
                        <Trash2 size={22} />
                    </div>
                );
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
            onClick={onCancel}
        >
            <div
                className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-100 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onCancel}
                    className="absolute right-4 top-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                    title="Close"
                >
                    <X size={16} />
                </button>

                {/* Icon */}
                {getIcon()}

                {/* Title */}
                <h2 className="mt-4 text-base font-extrabold text-slate-900 tracking-tight">
                    {title || "Confirm Action"}
                </h2>

                {/* Message */}
                <p className="mt-2 text-xs font-medium text-slate-500 leading-relaxed max-w-[280px]">
                    {message || "Are you sure you want to proceed?"}
                </p>

                {/* Buttons */}
                <div className={`mt-6 flex items-center gap-3 w-full border-t border-slate-50 pt-4 ${hideCancel ? "justify-center" : ""}`}>
                    {!hideCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex-grow bg-white border border-slate-200 text-slate-600 py-2.5 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            {cancelText}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={`${hideCancel ? "w-full" : "flex-grow"} py-2.5 rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer ${confirmColor}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
