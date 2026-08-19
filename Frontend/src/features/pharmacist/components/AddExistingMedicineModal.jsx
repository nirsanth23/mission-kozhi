import React, { useEffect, useMemo, useState } from "react";
import { X, Search, CheckCircle2, AlertCircle } from "lucide-react";

export default function AddExistingMedicineModal({
  open,
  onClose,
  onAdd,
  error = "",
  groupName = "",
  medicines = [],
}) {
  const [q, setQ] = useState("");
  const [selectedMedicineId, setSelectedMedicineId] = useState("");

  useEffect(() => {
    // Clear transient input each time the modal reopens for a fresh add flow.
    if (!open) return;
    setQ("");
    setSelectedMedicineId("");
  }, [open]);

  const matchedMedicines = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return [];
    return medicines
      .filter((medicine) => {
        const idText = String(medicine.id ?? "").toLowerCase();
        const nameText = String(medicine.name ?? "").trim().toLowerCase();
        return idText.includes(query) || nameText.includes(query);
      })
      .slice(0, 6);
  }, [medicines, q]);

  const selectedMedicine = useMemo(
    () => medicines.find((medicine) => String(medicine.id ?? "") === String(selectedMedicineId)),
    [medicines, selectedMedicineId]
  );

  const canAdd = useMemo(() => q.trim().length > 0, [q]);

  if (!open) return null;

  return (
    /* Z-index increased to 100 and absolute centering used */
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      
      {/* Backdrop: Solid dark coverage for the entire screen */}
      <div
        className="fixed inset-0 bg-slate-900/60 transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative z-[101] w-full max-w-[600px] mx-4 rounded-[24px] bg-white shadow-2xl overflow-hidden transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Add Medicine
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Adding to <span className="font-semibold text-slate-700">{groupName}</span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-8">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Search Inventory
          </label>

          <div className="relative mt-2">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSelectedMedicineId("");
              }}
              placeholder="Search by Name or ID..."
              className={`w-full rounded-xl bg-slate-50 px-4 py-3.5 pl-11 text-sm text-slate-900 outline-none transition-all ${
                error ? "border border-red-300" : "border border-slate-200 focus:border-[#061E8A]"
              }`}
            />
          </div>

          {error && (
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 border border-red-100">
              <AlertCircle size={16} />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {q.trim() && (
            <div className="mt-4 max-h-[240px] overflow-y-auto rounded-xl border border-slate-100 p-1">
              {matchedMedicines.length > 0 ? (
                matchedMedicines.map((medicine) => {
                  const isSelected = String(medicine.id ?? "") === String(selectedMedicineId);
                  return (
                    <button
                      key={medicine.id}
                      type="button"
                      onClick={() => {
                        setQ(medicine.name);
                        setSelectedMedicineId(medicine.id);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left transition-colors mb-1 ${
                        isSelected ? "bg-blue-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex flex-col">
                        <span className={`text-sm font-semibold ${isSelected ? "text-[#061E8A]" : "text-slate-900"}`}>
                          {medicine.name}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">#{medicine.id}</span>
                      </div>
                      {isSelected && <CheckCircle2 size={18} className="text-[#061E8A]" />}
                    </button>
                  );
                })
              ) : (
                <div className="py-8 text-center text-sm text-slate-400">No results found</div>
              )}
            </div>
          )}

          <div className="mt-8">
            <button
              type="button"
              disabled={!canAdd}
              onClick={() => {
                const valueToSend = selectedMedicine?.id ?? q.trim();
                onAdd?.(valueToSend, groupName).then((res) => res && onClose());
              }}
              style={{ backgroundColor: canAdd ? '#061E8A' : '#E2E8F0' }}
              className="w-full flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-sm font-bold text-white transition-all shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:text-slate-400"
            >
              + Add Existing Medicine
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
