import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Save, X, Pill, DollarSign, Activity, Truck, Info } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import { parseValidatedPrice, isValidPriceInput } from "../utils/medicinePriceValidation.js";
import { parseValidatedStock, isValidStockInput } from "../utils/medicineStockValidation.js";
import Swal from "sweetalert2";
import { notifyRequestsUpdated } from "../utils/pendingRequestsHelper.js";
import { getAdminInventoryMedicines, createStockMovement } from "../../../services/adminService.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";


const _generateCode = (prefix) => {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${stamp}-${random}`;
};

export default function AddNewMedicine() {
  const navigate = useNavigate();
  const { createMedicine, groups, medicines, fetchActiveSuppliers } = useMedicines();
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [activeSuppliers, setActiveSuppliers] = useState([]);

  const [form, setForm] = useState({
    name: "",
    group: "",
    sku: "",
    contractPrice: "",
    manufactureDate: "",
    stock: "",
    price: "",
    expiryDate: "",
    specialInstructions: "",
    supplier: "",
    storage: {
      refrigerated: false,
      controlled: false,
      flammable: false
    }
  });

  useEffect(() => {
    const draft = sessionStorage.getItem("addNewMedicineFormDraft");
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        if (parsed) {
          setForm(parsed);
        }
      } catch (e) {
        console.error("Error restoring medicine form draft:", e);
      }
      sessionStorage.removeItem("addNewMedicineFormDraft");
    }
  }, []);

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

  const handleAddNewSupplier = () => {
    sessionStorage.setItem("addNewMedicineFormDraft", JSON.stringify(form));
    navigate("/inventory/suppliers/new");
  };

  const update = (key) => (e) => {
    setError("");
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;

    if ((key === "price" || key === "contractPrice") && !isValidPriceInput(value)) {
      setError(`${key === "price" ? "Price" : "Contract price"} must be a positive number with up to 2 decimals.`);
      return;
    }

    if (key === "stock" && !isValidStockInput(value)) {
      setError("Stock must be a whole number.");
      return;
    }

    setForm((p) => ({ ...p, [key]: value }));
  };

  const handleStorageChange = (key) => (e) => {
    setForm(p => ({
      ...p,
      storage: { ...p.storage, [key]: e.target.checked }
    }));
  };

  const [adminMedsList, setAdminMedsList] = useState([]);

  useEffect(() => {
    getAdminInventoryMedicines()
      .then((data) => setAdminMedsList(data || []))
      .catch((err) => console.error("Failed to load admin medicines:", err));
  }, []);

  const nextSku = useMemo(() => {
    let maxNum = 0;
    const combined = [...(medicines || []), ...(adminMedsList || [])];
    combined.forEach(m => {
      const match = (m.sku || "").match(/(?:SKU-MED|SKU|MED|ADM-MED)-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `SKU-MED-${maxNum + 1}`;
  }, [medicines, adminMedsList]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      sku: nextSku,
    }));
  }, [nextSku]);

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Medicine name is required.");
      return;
    }



    const stockResult = parseValidatedStock(form.stock, {
      fieldLabel: "Stock",
      allowZero: true,
    });
    if (!stockResult.valid) {
      setError(stockResult.message);
      return;
    }

    const priceResult = parseValidatedPrice(form.price);
    if (!priceResult.valid) {
      setError(priceResult.message);
      return;
    }

    const contractPriceResult = parseValidatedPrice(form.contractPrice);
    if (!contractPriceResult.valid) {
      setError(contractPriceResult.message.replace("Price", "Contract price"));
      return;
    }

    if (Number(contractPriceResult.value) > Number(priceResult.value)) {
      setError("Contract price cannot exceed the selling price.");
      return;
    }

    const today = new Date().toISOString().split("T")[0];

    if (form.manufactureDate && form.manufactureDate > today) {
      setError("Manufacture date cannot be in the future.");
      return;
    }

    if (!form.expiryDate) {
      setError("Expiry date is required.");
      return;
    }

    if (form.expiryDate < today) {
      setError("Expiry date cannot be in the past.");
      return;
    }

    if (form.manufactureDate && form.expiryDate) {
      const mfg = new Date(form.manufactureDate);
      const exp = new Date(form.expiryDate);
      if (exp <= mfg) {
        setError("Expiry date must be after manufacture date.");
        return;
      }
    }

    const payload = {
      name: form.name.trim(),
      sku: form.sku || nextSku,
      group: form.group,
      price: priceResult.value,
      stock: stockResult.value,
      expiryDate: form.expiryDate,
      manufacturingDate: form.manufactureDate,
      contractPrice: contractPriceResult.value,
      lastUpdated: new Date().toISOString(),
      howToUse: form.specialInstructions?.trim() || "",
      sideEffects: "",
      manufacturer: form.supplier || "",
      dosageForm: form.dosageForm?.trim() || "",
      strength: "",
      refrigerated: form.storage?.refrigerated || false,
      controlled: form.storage?.controlled || false,
      flammable: form.storage?.flammable || false,
    };

    try {
      setIsSaving(true);
      const created = await createMedicine(payload);

      try {
        const createdStock = Number(created?.stock ?? payload?.stock ?? 0);
        const now = new Date();
        const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const movementEntry = {
          dateTime: formattedDate,
          item: created?.name || payload.name,
          category: created?.group || payload.group || "Medicines",
          batchNo: created?.vendorBatchId || (created?.sku ? `${created.sku}-B1` : "N/A"),
          type: "OUT",
          qty: -Math.abs(createdStock),
          sourceTarget: "Pharmacy Catalog",
          user: "Pharmacist"
        };
        try {
          await createStockMovement(movementEntry);
        } catch (dbErr) {
          console.error("Failed to post stock movement to database:", dbErr);
        }

        try {
          const savedMovements = localStorage.getItem("hms_stock_movements");
          const movementList = savedMovements ? JSON.parse(savedMovements) : [];
          localStorage.setItem("hms_stock_movements", JSON.stringify([movementEntry, ...movementList]));
        } catch (locErr) {
          console.error("Failed to save local stock movement:", locErr);
        }

        window.dispatchEvent(new Event("stock_movements_updated"));
        window.dispatchEvent(new Event("storage"));
      } catch (e) {
        console.error("Failed to record stock movement ledger entry:", e);
      }

      await Swal.fire({
        icon: 'success',
        title: 'Medicine Added',
        text: `"${created.name}" has been registered successfully.`,
        timer: 1800,
        showConfirmButton: false,
        confirmButtonColor: '#061E8A'
      });

      navigate(`/medicines/${created.id}`);
    } catch (err) {
      const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
      setError(apiMessage || "Failed to add medicine. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <div className="max-w-7xl mx-auto mb-4">
        <Breadcrumbs
          items={[
            { label: "Inventory", to: "/inventory" },
            { label: "Medicines", to: "/inventory" },
            { label: "Add New Medicine" },
          ]}
        />
      </div>
      <form onSubmit={onSubmit} className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
        {error && (
          <div className="col-span-12 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}
        
        {/* MAIN FORM AREA (Left 8 Columns) */}
        <div className="col-span-8 space-y-6">
          
          {/* Section 1: Basic Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Pill size={20}/></div>
              <h2 className="text-lg font-extrabold text-[#061E8A]">Add Medicine</h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className={labelCls}>Medicine Full Name <span className="text-red-500">*</span></label>
                <input 
                  placeholder="e.g. Amoxicillin Clavulanate 500mg/125mg" 
                  className={inputCls}
                  value={form.name}
                  onChange={update("name")}
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={labelCls}>Medicine ID</label>
                  <input className={`${inputCls} bg-slate-100 text-slate-700 font-semibold`} value={form.sku || nextSku} readOnly />
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <div className="relative">
                    <select className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer`} value={form.group} onChange={update("group")}>
                      <option value="">Select Classification</option>
                      {groups.map(g => <option key={g.id} value={g.groupName}>{g.groupName}</option>)}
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
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><DollarSign size={20}/></div>
              <h2 className="text-lg font-extrabold text-[#061E8A]">Inventory & Pricing</h2>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div>
                <label className={labelCls}>Stock Level (Units) <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  placeholder="0"
                  className={inputCls}
                  value={form.stock}
                  onChange={update("stock")}
                />
              </div>
              <div>
                <label className={labelCls}>Unit Price (LKR) <span className="text-red-500">*</span></label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">
                    LKR
                  </span>
                  <input
                    type="number"
                    placeholder="0.00"
                    className={inputCls + " pl-16"}
                    value={form.price}
                    onChange={update("price")}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Manufacture Date</label>
                <input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  className={inputCls}
                  value={form.manufactureDate}
                  onChange={update("manufactureDate")}
                />
              </div>
            </div>
            <div className="mt-6">
              <label className={labelCls}>Expiry Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                min={new Date().toISOString().split("T")[0]} 
                className={inputCls} 
                value={form.expiryDate} 
                onChange={update("expiryDate")} 
              />
            </div>
          </div>

          {/* Section 3: Storage */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-pink-50 text-pink-600 rounded-lg"><Activity size={20}/></div>
              <h2 className="text-lg font-extrabold text-[#061E8A]">Storage Requirements</h2>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <label className={labelCls}>Dosage Form</label>
                <input
                  type="text"
                  placeholder="e.g. Tablet, Capsule, Syrup"
                  className={inputCls}
                  value={form.dosageForm || ""}
                  onChange={update("dosageForm")}
                />
              </div>
              <div>
                <label className={labelCls}>Special Instructions</label>
                <textarea 
                  rows={4} 
                  placeholder="Additional storage or handling notes..." 
                  className={inputCls + " resize-none"}
                  value={form.specialInstructions}
                  onChange={update("specialInstructions")}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6">
              <Checkbox label="Refrigerated (2°C - 8°C)" checked={form.storage.refrigerated} onChange={handleStorageChange('refrigerated')} />
              <Checkbox label="Controlled Substance" checked={form.storage.controlled} onChange={handleStorageChange('controlled')} />
              <Checkbox label="Flammable Material" checked={form.storage.flammable} onChange={handleStorageChange('flammable')} />
            </div>
          </div>
        </div>

        {/* SIDEBAR (Right 4 Columns) */}
        <div className="col-span-4 space-y-6">
          
          {/* Supplier Info */}
          <div className="bg-slate-100/50 p-6 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <Truck size={18} className="text-slate-600" />
              <h3 className="font-bold text-slate-800">Supplier Information</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Preferred Vendor</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer`} 
                    value={form.supplier || ""} 
                    onChange={update("supplier")}
                  >
                    <option value="">Select Supplier</option>
                    {activeSuppliers.map(s => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                  <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </div>

              <div>
                <label className={labelCls}>Contract Price (LKR) <span className="text-red-500">*</span></label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">
                    LKR
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className={inputCls + " pl-16"}
                    value={form.contractPrice}
                    onChange={update("contractPrice")}
                  />
                </div>
              </div>
              <button 
                type="button" 
                onClick={handleAddNewSupplier}
                className="w-full py-2 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 text-xs font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
              >
                <Plus size={14} /> ADD NEW SUPPLIER
              </button>
            </div>
          </div>

          {/* Safety Alert */}
          <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex gap-3">
            <Info size={20} className="text-orange-600 shrink-0 mt-1" />
            <p className="text-[11px] leading-relaxed text-orange-800 font-medium">
              <span className="font-bold">Safety Protocol:</span> Once saved, this medicine will be visible to all pharmacists for dispensing. Please verify the Dosage Form matches the clinical name.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#061E8A] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#04155f] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-60"
            >
              <Save size={18} /> {isSaving ? "Saving..." : "Save Medicine"}
            </button>
            <button 
              type="button"
              onClick={() => {
                sessionStorage.removeItem("addNewMedicineFormDraft");
                navigate("/inventory");
              }}
              className="w-full bg-white text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 transition-all"
            >
              <X size={18} /> Discard
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <input 
        type="checkbox" 
        checked={checked} 
        onChange={onChange}
        className="w-5 h-5 rounded border-slate-300 text-[#061E8A] focus:ring-[#061E8A]" 
      />
      <span className="text-sm font-semibold text-slate-600 group-hover:text-[#061E8A] transition-colors">{label}</span>
    </label>
  );
}