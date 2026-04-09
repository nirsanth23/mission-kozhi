import React, { useMemo, useState } from "react";
import { X, Search } from "lucide-react";
import PharmacistButton from "./PharmacistButton.jsx";

export default function AddExistingMedicineModal({
  open,
  onClose,
  onAdd,
  groupName = "",
}) {
  const [q, setQ] = useState("");

  // (UI only for now — later we can show dropdown suggestions from MedicineContext)
  const canAdd = useMemo(() => q.trim().length > 0, [q]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="absolute left-1/2 top-1/2 w-[680px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2">
        <div className="rounded-2xl bg-white shadow-[0_18px_45px_rgba(0,0,0,0.18)]">
          {/* Header */}
          <div className="flex items-start justify-between px-10 pt-9">
            <div>
              <h2 className="text-3xl font-extrabold text-slate-900">
                Add Medicine
              </h2>
            </div>

            <PharmacistButton
              type="button"
              onClick={onClose}
              variant="icon"
              size="iconSm"
              className="rounded-full"
              aria-label="Close"
            >
              <X size={22} />
            </PharmacistButton>
          </div>

          {/* Body */}
          <div className="px-10 pb-10 pt-6">
            <label className="text-sm font-semibold text-slate-800">
              Medicine
            </label>

            <div className="relative mt-3 w-[420px] max-w-full">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Enter Medicine Name or Medicine ID"
                className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
              />
              <Search
                size={18}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
              />
            </div>

            <PharmacistButton
              type="button"
              disabled={!canAdd}
              onClick={() => {
                onAdd?.(q.trim(), groupName);
                setQ("");
                onClose?.();
              }}
              className={[
                "mt-8",
                canAdd
                  ? ""
                  : "bg-slate-300",
              ].join(" ")}
            >
              + Add Existing Medicine
            </PharmacistButton>
          </div>
        </div>
      </div>
    </div>
  );
}
