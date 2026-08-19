import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import {
  Pill,
  DollarSign,
  Activity,
  Truck
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function EditMedicine() {
  const { medicineId } = useParams();
  const navigate = useNavigate();
  const { medicines, groups, updateMedicine, updateStock, getMedicine, fetchActiveSuppliers } = useMedicines();
  const [remoteMedicine, setRemoteMedicine] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [activeSuppliers, setActiveSuppliers] = useState([]);

  const cachedMedicine = useMemo(
    () => medicines.find((m) => String(m.id) === String(medicineId)),
    [medicines, medicineId]
  );

  // Fetch the medicine from backend on mount
  useEffect(() => {
    let active = true;

    const loadMedicine = async () => {
      if (!medicineId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await getMedicine(medicineId);
        if (active) {
          setRemoteMedicine(data);
        }
      } catch (requestError) {
        if (active) {
          setRemoteMedicine(null);
          setError(requestError?.response?.status === 404 ? "Medicine not found" : "Unable to load medicine details.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadMedicine();

    return () => {
      active = false;
    };
  }, [medicineId, getMedicine]);

  useEffect(() => {
    let active = true;
    if (fetchActiveSuppliers) {
      fetchActiveSuppliers()
        .then((data) => {
          if (active) setActiveSuppliers(data);
        })
        .catch((err) => console.error("Failed to load active suppliers:", err));
    }
    return () => {
      active = false;
    };
  }, [fetchActiveSuppliers]);

  const medicine = remoteMedicine ?? cachedMedicine;
  const firstBatch = Array.isArray(medicine?.stockBatches) && medicine.stockBatches.length > 0 ? medicine.stockBatches[0] : null;
  const [form, setForm] = useState(medicine || {});

  // Sync form state upon data initialization
  useEffect(() => {
    if (medicine) {
      setForm({
        ...medicine,
        stock: medicine.activeStock ?? medicine.stock ?? "",
        expiryDate: medicine.expiryDate || firstBatch?.expiryDate || "",
        manufacturingDate: medicine.manufacturingDate || firstBatch?.manufacturingDate || "",
        supplier: medicine.manufacturer || "",
        specialInstructions: medicine.howToUse || "",
        storage: medicine.storage || {
          refrigerated: false,
          controlled: false,
          flammable: false
        }
      });
    }
  }, [medicine, firstBatch]);

  const update = (key, value) => {
    setError("");
    setForm(p => ({ ...p, [key]: value }));
  };

  const handleStorageChange = (key) => (e) => {
    setForm(p => ({
      ...p,
      storage: { ...p.storage, [key]: e.target.checked }
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");

    const today = new Date().toISOString().split("T")[0];
    if (form.manufacturingDate && form.manufacturingDate > today) {
      setError("Manufacture date cannot be in the future.");
      return;
    }
    if (form.expiryDate && form.expiryDate < today) {
      setError("Expiry date cannot be in the past.");
      return;
    }
    if (form.manufacturingDate && form.expiryDate) {
      if (form.expiryDate <= form.manufacturingDate) {
        setError("Expiry date must be after manufacture date.");
        return;
      }
    }

    const priceVal = Number(form.price ?? 0);
    const contractPriceVal = form.contractPrice === "" || form.contractPrice === null || form.contractPrice === undefined ? null : Number(form.contractPrice);
    if (contractPriceVal !== null && !isNaN(contractPriceVal) && !isNaN(priceVal) && contractPriceVal > priceVal) {
      setError("Contract price cannot exceed the selling price.");
      return;
    }

    setIsSaving(true);

    try {
      const updatedMedicine = await updateMedicine(form.id, {
        ...form,
        name: form.name.trim(),
        group: form.group,
        price: Number(form.price ?? 0),
        contractPrice: form.contractPrice === "" ? null : Number(form.contractPrice),
        manufacturer: form.supplier || "",
        howToUse: form.specialInstructions?.trim() || "",
        refrigerated: form.storage?.refrigerated || false,
        controlled: form.storage?.controlled || false,
        flammable: form.storage?.flammable || false,
      });

      if (firstBatch?.id) {
        await updateStock(form.id, firstBatch.id, {
          quantity: Number(form.stock ?? 0),
          manufacturingDate: form.manufacturingDate,
          expiryDate: form.expiryDate,
        });
      }

      navigate(`/medicines/${updatedMedicine?.id || form.id}`);
    } catch (saveError) {
      setIsSaving(false);
      setError(saveError?.response?.data?.message || "Failed to save medicine changes.");
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  if (isLoading && !medicine) {
    return <div className="p-10 text-slate-500 italic bg-[#F2F4F7] min-h-screen">Loading record parameter grids...</div>;
  }

  if (!medicine) {
    return (
      <div className="bg-[#F2F4F7] min-h-screen flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-2xl shadow-sm text-center max-w-sm border border-slate-100">
          <h2 className="text-xl font-extrabold text-[#061E8A]">{error || "Medicine Record Not Found"}</h2>
          <button onClick={() => navigate(-1)} className="mt-4 text-xs font-bold text-blue-600 underline">Return Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* BREADCRUMB HEADER NAV */}
      <div className="max-w-7xl mx-auto">
        <Breadcrumbs
          items={[
            { label: "Inventory", to: "/inventory" },
            ...(medicine.group
              ? [
                  { label: "Medicine Groups", to: "/medicine-groups" },
                  { label: medicine.group, to: `/medicine-groups/${encodeURIComponent(medicine.group)}` },
                ]
              : [{ label: "Medicines", to: "/inventory" }]),
            { label: medicine.name, to: `/medicines/${medicine.id}` },
            { label: "Edit Record" },
          ]}
        />
      </div>

      {/* HEADER SECTION */}
      <div className="max-w-7xl mx-auto flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight">Edit Medicine Record</h1>
          <p className="text-slate-500 text-xs font-medium">Update clinical data and inventory parameters for {medicine.name}.</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isSaving}
            className="px-6 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50 shadow-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-[#061E8A] text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-900/20 hover:bg-[#04155f] transition-all disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Update Record"}
          </button>
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-5 py-3.5 text-xs font-bold text-red-600 shadow-sm">
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* CORE INPUT SECTION BLUEPRINT */}
      <form onSubmit={handleSave} className="max-w-7xl mx-auto grid grid-cols-12 gap-8">

        {/* EDIT WORKSPACE LEFT CANVAS (8 Columns) */}
        <div className="col-span-8 space-y-6">

          {/* Section 1: Basic Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Pill size={18} /></div>
              <h2 className="text-base font-extrabold text-[#061E8A]">Medicine Specifications</h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className={labelCls}>Medicine Full Name</label>
                <input
                  value={form.name || ""}
                  onChange={(e) => update("name", e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={labelCls}>Medicine ID</label>
                  <input className={`${inputCls} bg-slate-100 text-slate-400 font-bold`} value={form.sku || form.id || ""} readOnly disabled />
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <div className="relative">
                    <select
                      className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer`}
                      value={form.group || ""}
                      onChange={(e) => update("group", e.target.value)}
                    >
                      <option value="">Select Classification</option>
                      {groups && groups.map(g => (
                        <option key={g.id} value={g.groupName}>{g.groupName}</option>
                      ))}
                    </select>
                    <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Inventory & Pricing */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><DollarSign size={18} /></div>
              <h2 className="text-base font-extrabold text-[#061E8A]">Inventory & Pricing</h2>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* CURRENT TOTAL STOCK ROW (Changed to readOnly context view matching request) */}
              <div>
                <label className={labelCls}>Current Stock Level</label>
                <div className="relative">
                  <input
                    type="number"
                    value={form.stock || ""}
                    className="w-full rounded-lg border border-slate-200 bg-slate-100/75 px-4 py-2.5 text-sm outline-none font-bold text-slate-400 cursor-not-allowed select-none"
                    readOnly
                    disabled
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Unit Price (LKR)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">LKR</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price || ""}
                    onChange={(e) => update("price", e.target.value)}
                    className={`${inputCls} pl-14`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Manufacture Date</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  className={inputCls}
                  value={form.manufacturingDate || ""}
                  onChange={(e) => update("manufacturingDate", e.target.value)}
                />
              </div>
            </div>
            <div className="mt-6">
              <label className={labelCls}>Expiry Date</label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                className={inputCls}
                value={form.expiryDate || ""}
                onChange={(e) => update("expiryDate", e.target.value)}
              />
            </div>
          </div>

          {/* Section 3: Storage Requirements */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-pink-50 text-pink-600 rounded-lg"><Activity size={18} /></div>
              <h2 className="text-base font-extrabold text-[#061E8A]">Storage Requirements</h2>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <label className={labelCls}>Dosage Form</label>
                <input
                  value={form.dosageForm || ""}
                  onChange={(e) => update("dosageForm", e.target.value)}
                  placeholder="e.g. Tablet, Capsule, Syrup"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Special Instructions</label>
                <textarea
                  rows={4}
                  className={`${inputCls} resize-none text-xs leading-relaxed`}
                  value={form.specialInstructions || ""}
                  onChange={(e) => update("specialInstructions", e.target.value)}
                  placeholder="Additional storage or handling notes..."
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <Checkbox label="Refrigerated (2°C - 8°C)" checked={form.storage?.refrigerated || false} onChange={handleStorageChange('refrigerated')} />
              <Checkbox label="Controlled Substance" checked={form.storage?.controlled || false} onChange={handleStorageChange('controlled')} />
              <Checkbox label="Flammable Material" checked={form.storage?.flammable || false} onChange={handleStorageChange('flammable')} />
            </div>
          </div>
        </div>

        {/* SIDEBAR LOGISTICS RIGHT COLUMN (4 Columns) */}
        <div className="col-span-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-50">
              <Truck size={16} className="text-slate-500" />
              <h3 className="text-xs font-black text-[#061E8A] uppercase tracking-wider">Supplier Information</h3>
            </div>

            <div>
              <label className={labelCls}>Preferred Vendor</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer`}
                  value={form.supplier || ""}
                  onChange={(e) => update("supplier", e.target.value)}
                >
                  <option value="">Select Supplier</option>
                  {activeSuppliers && activeSuppliers.map(s => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>



            <div>
              <label className={labelCls}>Contract Price (LKR)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">LKR</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.contractPrice || ""}
                  onChange={(e) => update("contractPrice", e.target.value)}
                  className={`${inputCls} pl-14`}
                />
              </div>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="w-4.5 h-4.5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]"
      />
      <span className="text-xs font-bold text-slate-600 group-hover:text-[#061E8A] transition-colors">{label}</span>
    </label>
  );
}
