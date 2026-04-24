import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { isValidPriceInput, parseValidatedPrice } from "../utils/medicinePriceValidation.js";
import { isValidStockInput, parseValidatedStock } from "../utils/medicineStockValidation.js";

export default function AddNewMedicine() {
  const navigate = useNavigate();
  const { createMedicine, groups, medicines } = useMedicines();
  const [error, setError] = useState("");

  const [form, setForm] = useState({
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
  });

  const update = (key) => (e) => {
    setError("");

    const nextValue = e.target.value;
    if (key === "price" && !isValidPriceInput(nextValue)) {
      setError("Price must be a positive number with up to 2 decimals.");
      return;
    }

    if (key === "stock" && !isValidStockInput(nextValue)) {
      setError("Initial stock quantity must be a whole number.");
      return;
    }

    setForm((p) => ({ ...p, [key]: nextValue }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name || !form.stock || !form.price || !form.expiryDate || !form.sideEffects) {
      setError("Please fill all required (*) fields.");
      return;
    }

    const priceResult = parseValidatedPrice(form.price);
    if (!priceResult.valid) {
      setError(priceResult.message);
      return;
    }

    const stockResult = parseValidatedStock(form.stock, { fieldLabel: "Initial stock quantity" });
    if (!stockResult.valid) {
      setError(stockResult.message);
      return;
    }

    // Check locally if medicine name already exists before hitting API
    const duplicate = medicines.find(
        (m) => m.name.toLowerCase() === form.name.trim().toLowerCase()
    );
    if (duplicate) {
      setError(`"${duplicate.name}" already exists. To add more stock, use Add Stock instead.`);
      return;
    }

    try {
      await createMedicine({
        name: form.name.trim(),
        group: form.group,
        manufacturer: form.manufacturer.trim(),
        dosageForm: form.dosageForm.trim(),
        strength: form.strength.trim(),
        stock: stockResult.value,
        price: priceResult.value,
        manufacturingDate: form.manufacturingDate,
        expiryDate: form.expiryDate,
        howToUse: form.howToUse.trim(),
        sideEffects: form.sideEffects.trim(),
        lastUpdated: new Date().toLocaleDateString("en-GB", {
          day: "2-digit", month: "long", year: "numeric",
        }),
      });
      navigate("/medicines");
    } catch (err) {
      if (err.response?.status === 409) {
        setError(`"${form.name.trim()}" already exists. To add more stock, use Add Stock instead.`);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  };

  const labelCls = "text-sm font-semibold text-slate-800";
  const reqStar = <span className="text-red-500"> *</span>;
  const inputCls = "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4]";
  const textareaCls = "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4] resize-none";

  // Find duplicate medicine id for the link (if exists)
  const duplicateMedicine = medicines.find(
      (m) => m.name.toLowerCase() === form.name.trim().toLowerCase()
  );

  return (
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          <Link to="/inventory" className="text-slate-400 hover:opacity-80">Inventory</Link>
          <span className="text-slate-400"> &nbsp;›&nbsp; </span>
          <Link to="/medicines" className="text-slate-400 hover:opacity-80">Medicines</Link>
          <span className="text-slate-400"> &nbsp;›&nbsp; </span>
          Add New Medicine
        </h1>

        {/* Error banner */}
        {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              {error}
              {duplicateMedicine && (
                  <Link
                      to={`/medicines/${duplicateMedicine.id}/add-stock`}
                      className="ml-2 font-semibold underline hover:opacity-80"
                  >
                    Go to Add Stock →
                  </Link>
              )}
            </div>
        )}

        <form onSubmit={onSubmit} className="mt-8">

          {/* Row 1 - Name & Group */}
          <div className="grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Medicine Name{reqStar}</label>
              <div className="mt-3">
                <input value={form.name} onChange={update("name")} className={inputCls} />
              </div>
            </div>

            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Medicine Group</label>
              <div className="mt-3 relative">
                <select
                    value={form.group}
                    onChange={update("group")}
                    className={[inputCls, "appearance-none pr-10"].join(" ")}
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

          {/* Row 2 - Manufacturer, Dosage Form, Strength */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Manufacturer</label>
              <div className="mt-3">
                <input value={form.manufacturer} onChange={update("manufacturer")} className={inputCls} />
              </div>
            </div>
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Dosage Form</label>
              <div className="mt-3">
                <input value={form.dosageForm} onChange={update("dosageForm")} className={inputCls} placeholder="e.g. Tablet, Syrup" />
              </div>
            </div>
            <div className="col-span-12 xl:col-span-4">
              <label className={labelCls}>Strength</label>
              <div className="mt-3">
                <input value={form.strength} onChange={update("strength")} className={inputCls} placeholder="e.g. 500mg" />
              </div>
            </div>
          </div>

          {/* Row 3 - Stock & Price */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Initial Stock Quantity{reqStar}</label>
              <div className="mt-3">
                <input
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={update("stock")}
                  className={inputCls}
                  placeholder="e.g. 100"
                />
              </div>
            </div>
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Price{reqStar}</label>
              <div className="mt-3">
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={form.price}
                  onChange={update("price")}
                  className={inputCls}
                  placeholder="e.g. 150.00"
                />
              </div>
            </div>
          </div>

          {/* Row 4 - Manufacturing Date & Expiry Date */}
          <div className="mt-8 grid grid-cols-12 gap-10">
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Manufacturing Date</label>
              <div className="mt-3">
                <input type="date" value={form.manufacturingDate} onChange={update("manufacturingDate")} className={inputCls} />
              </div>
            </div>
            <div className="col-span-12 xl:col-span-6">
              <label className={labelCls}>Expiry Date{reqStar}</label>
              <div className="mt-3">
                <input type="date" value={form.expiryDate} onChange={update("expiryDate")} className={inputCls} />
              </div>
            </div>
          </div>

          {/* How to Use */}
          <div className="mt-8">
            <label className={labelCls}>How to Use</label>
            <div className="mt-3">
              <textarea rows={6} value={form.howToUse} onChange={update("howToUse")} className={textareaCls} />
            </div>
          </div>

          {/* Side Effects */}
          <div className="mt-8">
            <label className={labelCls}>Side Effects{reqStar}</label>
            <div className="mt-3">
              <textarea rows={6} value={form.sideEffects} onChange={update("sideEffects")} className={textareaCls} />
            </div>
          </div>

          <div className="mt-10 flex justify-end">
            <PharmacistButton type="submit" variant="primary" size="lg">
              Save Details
            </PharmacistButton>
          </div>
        </form>
      </div>
  );
}