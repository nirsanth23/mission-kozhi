import React, { useState, useEffect } from "react";
import { X, AlertTriangle, CheckCircle, AlertOctagon, HelpCircle } from "lucide-react";

export default function DoctorConfirmModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmColor = "bg-[#061E8A] hover:bg-[#0A2BA8] focus:ring-blue-500/20",
  iconType = "info", // "danger", "success", "warning", "info"
  hideCancel = false, // newly added for simple alerts
  showReason = false,
  reasonPlaceholder = "-- Select Reason --",
  reasons = [], // Array of { value, label }
  showInputTextarea = false,
  textareaPlaceholder = "Enter observations and notes...",
  onConfirm,
  onCancel,
  width = "400px"
}) {
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [textareaValue, setTextareaValue] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setCustomReason("");
      setTextareaValue("");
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

    if (showInputTextarea) {
      if (!textareaValue.trim()) {
        setError("This field is required.");
        return;
      }
    }

    const finalReason = showReason
      ? (reason === "Other" ? customReason.trim() : reason)
      : (showInputTextarea ? textareaValue.trim() : "");
    
    if (onConfirm) onConfirm(finalReason);
  };

  const getIcon = () => {
    switch (iconType) {
      case "success":
        return (
          <div className="w-12 h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mb-4 shrink-0">
            <CheckCircle size={20} className="text-green-500" />
          </div>
        );
      case "warning":
        return (
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mb-4 shrink-0">
            <AlertOctagon size={20} className="text-amber-500" />
          </div>
        );
      case "danger":
      case "error":
        return (
          <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mb-4 shrink-0">
            <AlertTriangle size={20} className="text-red-500" />
          </div>
        );
      case "info":
      default:
        return (
          <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mb-4 shrink-0">
            <HelpCircle size={20} className="text-[#061E8A]" />
          </div>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px] p-4"
      style={{ zIndex: 9999 }}
      onClick={hideCancel ? handleSubmit : onCancel}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl flex flex-col items-center justify-center py-10 px-8 transform transition-all animate-in fade-in zoom-in duration-200 relative mt-[-10vh]"
        style={{ width: width, maxWidth: '95vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        {!hideCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="absolute right-4 top-4 p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
            title="Close"
          >
            <X size={16} />
          </button>
        )}

        {/* Icon */}
        {getIcon()}

        {/* Title & Message */}
        <h2 className="text-gray-900 text-[20px] font-extrabold tracking-tight mb-2 text-center w-full truncate px-2" title={title}>
          {title}
        </h2>
        <div 
          className="text-gray-400 text-[13.5px] mb-8 text-center leading-relaxed font-semibold px-2 w-full"
          dangerouslySetInnerHTML={{ __html: message }}
        />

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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]"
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

          {showInputTextarea && (
            <div className="w-full">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 block">
                Observations / Notes <span className="text-red-500">*</span>
              </label>
              <textarea
                placeholder={textareaPlaceholder}
                value={textareaValue}
                onChange={(e) => {
                  setTextareaValue(e.target.value);
                  setError("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[13px] font-medium outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 min-h-[120px] resize-y"
                required
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-2 flex items-center justify-center gap-3 w-full">
            {!hideCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 w-[140px] py-2.5 rounded-xl font-bold text-[14px] transition-colors shadow-sm outline-none cursor-pointer"
              >
                {cancelText}
              </button>
            )}
            <button
              type="submit"
              className={`${confirmColor || 'bg-[#061E8A] hover:bg-[#0A2BA8]'} text-white ${hideCancel ? 'w-[180px]' : 'w-[140px]'} py-2.5 rounded-xl font-bold text-[14px] transition-colors shadow-sm outline-none cursor-pointer`}
            >
              {confirmText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
