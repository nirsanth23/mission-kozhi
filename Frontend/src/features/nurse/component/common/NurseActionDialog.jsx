import React, { useEffect, useState } from "react";

/**
 * Nurse Portal dialog — styled overlay matching #061E8A design tokens.
 * Keeps confirm/prompt/select flows inside the nurse module without native popups.
 */
export default function NurseActionDialog({
  isOpen,
  onClose,
  title,
  message = "",
  type = "info",
  defaultValue = "",
  options = [],
  confirmText = "Confirm",
  cancelText = "Cancel",
  multiline = false,
  onConfirm,
}) {
  const [inputValue, setInputValue] = useState(defaultValue);
  const [selectedValue, setSelectedValue] = useState(options[0]?.value ?? "");

  useEffect(() => {
    if (isOpen) {
      setInputValue(defaultValue);
      setSelectedValue(options[0]?.value ?? "");
    }
  }, [isOpen, defaultValue, options]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (type === "prompt") onConfirm?.(inputValue);
    else if (type === "select") onConfirm?.(selectedValue);
    else onConfirm?.(true);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="bg-[#061E8A] text-white px-6 py-4">
          <h3 className="font-bold text-lg">{title}</h3>
        </div>
        <div className="p-6">
          {message && <p className="text-gray-700 mb-4 whitespace-pre-line">{message}</p>}
          {type === "prompt" &&
            (multiline ? (
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-gray-300 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition resize-y"
                autoFocus
              />
            ) : (
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
              />
            ))}
          {type === "select" && (
            <select
              value={selectedValue}
              onChange={(e) => setSelectedValue(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition bg-white"
              autoFocus
            >
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
          {type !== "info" && (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl text-gray-600 text-sm font-bold hover:bg-gray-200 transition"
            >
              {cancelText}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow hover:bg-[#041B83] transition"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
