import React, { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { isValidPriceInput, parseValidatedPrice } from "../utils/medicinePriceValidation.js";
import { isValidStockInput, parseValidatedStock } from "../utils/medicineStockValidation.js";

export default function EditMedicine() {
  const { medicineId } = useParams();
  const navigate = useNavigate();
  const { medicines, groups, updateMedicine } = useMedicines();
  const [error, setError] = useState("");

  // Resolve the medicine once so the form loads the current item without re-lookups on every render.
  const medicine = useMemo(
      () => medicines.find((m) => String(m.id) === String(medicineId)),
      [medicines, medicineId]
  );

  // Load the medicine into the form so edits start with the current database values.
  const [form, setForm] = useState(
      medicine || {
        name: "",
        group: "",
        manufacturer: "",
        dosageForm: "",
        strength: "",
        stock: "",
        price: "",
        manufacturingDate: "",
        expiryDate: "",
        howToUse: "",
        sideEffects: "",
      }
  );

  // Clear stale errors while typing so the user sees fresh feedback for each field change.
  const update = (key) => (e) => {
    setError("");
    const nextValue = e.target.value;

    // Validate price input so the form prevents bad data before submission.
    if (key === "price" && !isValidPriceInput(nextValue)) {
      setError("Price must be a positive number with up to 2 decimals.");
      return;
    }

    // Validate stock input so the form rejects non-numeric quantities early.
    if (key === "stock" && !isValidStockInput(nextValue)) {
      setError("Quantity in number must be a whole number.");
      return;
    }

    // Merge the field change so other form values stay intact.
    setForm((p) => ({ ...p, [key]: nextValue }));
  };

  // Validate and submit the form so updates are saved with normalized data.
  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validate price so only valid numbers reach the backend.
    const priceResult = parseValidatedPrice(form.price);
    if (!priceResult.valid) {
      setError(priceResult.message);
      return;
    }

    // Validate stock so edits use clean integer values.
    const stockResult = parseValidatedStock(form.stock, {
      fieldLabel: "Quantity in number",
      allowZero: true,
    });
    if (!stockResult.valid) {
      setError(stockResult.message);
      return;
    }
    
    await updateMedicine(form.id, {
      ...form,
      stock: stockResult.value,
      price: priceResult.value,
      lastUpdated: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    });
    // Return to the medicine detail page so the user confirms the changes immediately.
    navigate(`/medicines/${form.id}`);
  };

  if (!medicine) return <div>Medicine not found</div>;

  const labelCls = "text-sm font-semibold text-slate-800";
  const inputCls =
      "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4]";
  const textareaCls =
      "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4] resize-none";

  return (
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          <Link to="/inventory" className="text-slate-400 hover:opacity-80">Inventory</Link>
          <span className="text-slate-400"> &nbsp;›&nbsp; </span>
          <Link to="/medicines" className="text-slate-400 hover:opacity-80">Medicines</Link>
          <span className="text-slate-400"> &nbsp;›&nbsp; </span>
          Edit Medicine
        </h1>

        {error && (
          // Display errors near the form so validation issues are easy to spot and fix.
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Keep the edit form compact and direct so the user updates fields without extra steps. */}
        <form onSubmit={onSubmit} className="mt-10">

          {/* Row 1 - Name & Group: core medicine identity fields. */}
          <div className="grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Medicine Name</label>
              <input value={form.name} onChange={update("name")} className={`${inputCls} mt-3`} />
            </div>

            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Medicine Group</label>
              <div className="relative mt-3">
                <select
                    value={form.group || ""}
                    onChange={update("group")}
                    className={`${inputCls} appearance-none pr-10`}
                >
                  <option value="">- Select Group -</option>
                  {groups.map((g) => (
                      <option key={g.id} value={g.groupName}>{g.groupName}</option>
                  ))}
                </select>
                <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
              </div>
            </div>
          </div>

          {/* Row 2 - Manufacturer, Dosage Form, Strength: describe the formulation. */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Manufacturer</label>
              <input value={form.manufacturer || ""} onChange={update("manufacturer")} className={`${inputCls} mt-3`} />
            </div>
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Dosage Form</label>
              <input value={form.dosageForm || ""} onChange={update("dosageForm")} className={`${inputCls} mt-3`} placeholder="e.g. Tablet, Syrup" />
            </div>
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Strength</label>
              <input value={form.strength || ""} onChange={update("strength")} className={`${inputCls} mt-3`} placeholder="e.g. 500mg" />
            </div>
          </div>

          {/* Row 3 - Stock & Price: inventory and revenue fields. */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Quantity in Number</label>
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.stock}
                onChange={update("stock")}
                className={`${inputCls} mt-3`}
                placeholder="e.g. 100"
              />
            </div>
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Price</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={form.price}
                onChange={update("price")}
                className={`${inputCls} mt-3`}
                placeholder="e.g. 150.00"
              />
            </div>
          </div>

          {/* Row 4 - Manufacturing Date & Expiry Date: batch traceability dates. */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Manufacturing Date</label>
              <input
                  type="date"
                  value={form.manufacturingDate || ""}
                  onChange={update("manufacturingDate")}
                  className={`${inputCls} mt-3`}
              />
            </div>
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Expiry Date</label>
              <input
                  type="date"
                  value={form.expiryDate || ""}
                  onChange={update("expiryDate")}
                  className={`${inputCls} mt-3`}
              />
            </div>
          </div>

          {/* How to Use */}
          <div className="mt-8">
            <label className={labelCls}>How to Use</label>
            <textarea rows={4} value={form.howToUse || ""} onChange={update("howToUse")} className={`${textareaCls} mt-3`} />
          </div>

          {/* Side Effects */}
          <div className="mt-8">
            <label className={labelCls}>Side Effects</label>
            <textarea rows={4} value={form.sideEffects || ""} onChange={update("sideEffects")} className={`${textareaCls} mt-3`} />
          </div>

          <div className="mt-10 flex justify-end">
            <PharmacistButton type="submit" variant="primary" size="lg">
              Save Changes
            </PharmacistButton>
          </div>
        </form>
      </div>
  );
}