import React, { useState, useEffect } from "react";
import { X, AlertTriangle, CheckCircle, AlertOctagon } from "lucide-react";

export default function NurseConfirmModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmColor = "bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20",
  iconType = "danger", // "danger", "success", "warning", "info"
  hideCancel = false,
  showReason = false,
  reasonPlaceholder = "-- Select Reason --",
  reasons = [], // Array of { value, label }
  isLoading = false,
  onConfirm,
  onCancel
}) {
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [error, setError] = useState("");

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
    if (showReason) {
      if (!reason) {
        setError("Please select a reason.");
        return;
      }
      if (reason === "Other" && !customReason.trim()) {
        setError("Please specify the custom reason.");
        return;
      }
    }

    const finalReason = showReason
      ? (reason === "Other" ? customReason.trim() : reason)
      : "";
    onConfirm(finalReason);
  };

  const getIcon = () => {
    switch (iconType) {
      case "success":
        return (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100/50 mt-2">
            <CheckCircle size={20} />
          </div>
        );
      case "warning":
        return (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100/50 mt-2">
            <AlertOctagon size={20} />
          </div>
        );
      case "danger":
      default:
        return (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#BA1A1A] border border-red-100/50 mt-2">
            <AlertTriangle size={20} />
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl border border-slate-100 flex flex-col items-center animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="absolute right-4 top-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          title="Close"
        >
          <X size={16} />
        </button>

        {/* Icon */}
        {getIcon()}

        {/* Title & Message */}
        <h2 className="mt-4 text-base font-extrabold text-slate-900 tracking-tight text-center w-full truncate px-2" title={title}>
          {title}
        </h2>
        <p className="mt-2 text-xs font-medium text-slate-500 leading-relaxed text-center max-w-[280px]">
          {message}
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 w-full space-y-4 text-left">
          {showReason && (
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
                disabled={isLoading}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                required
              >
                <option value="">{reasonPlaceholder}</option>
                {reasons.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showReason && reason === "Other" && (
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
                disabled={isLoading}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] disabled:opacity-50 disabled:cursor-not-allowed"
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

          {/* Action Buttons */}
          <div className="mt-6 flex items-center gap-3 w-full border-t border-slate-100 pt-4">
            {!hideCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                className="flex-grow bg-white border border-slate-200 text-slate-600 py-2 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cancelText}
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className={`flex-grow text-white py-2 rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${confirmColor}`}
            >
              {isLoading && (
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              {confirmText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
