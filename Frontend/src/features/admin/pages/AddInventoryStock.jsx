import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, X, Plus, Calendar, Boxes, DollarSign, RefreshCw, Info, Tag, Truck } from "lucide-react";
import Swal from "sweetalert2";
import { getAllInventoryItems, createInventoryItem } from "../../../services/adminService";
import { useMedicines } from "../../pharmacist/context/MedicineContext";

export default function AddInventoryStock() {
  console.log("AddInventoryStock component mounting/rendering!");
  const navigate = useNavigate();
  const { fetchActiveSuppliers } = useMedicines();
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [allItems, setAllItems] = useState([]);
  const [activeSuppliers, setActiveSuppliers] = useState([]);
  const [loadingCodes, setLoadingCodes] = useState(true);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "Consumables",
    sku: "",
    batchId: "",
    stock: "",
    unit: "Units",
    cost: "",
    status: "Active",
    storageLocation: "",
    expirationDate: "",
    supplier: ""
  });

  useEffect(() => {
    const draft = sessionStorage.getItem("addInventoryStockFormDraft");
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        if (parsed) {
          setForm(parsed);
        }
      } catch (e) {
        console.error("Error restoring inventory stock form draft:", e);
      }
      sessionStorage.removeItem("addInventoryStockFormDraft");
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

  const uniqueCategories = useMemo(() => {
    const cats = new Set(["Consumables", "Equipment", "Lab Supplies"]);
    allItems.forEach(item => {
      if (item.category && item.category.trim().toLowerCase() !== "medicines" && item.category.trim().toLowerCase() !== "pharmacy") {
        cats.add(item.category.trim());
      }
    });
    return Array.from(cats);
  }, [allItems]);

  const filteredCategories = useMemo(() => {
    const query = (form.category || "").toLowerCase().trim();
    if (!query) return uniqueCategories;
    return uniqueCategories.filter(cat => cat.toLowerCase().includes(query));
  }, [uniqueCategories, form.category]);

  const handleCategoryChange = (val) => {
    setErrors(prev => ({ ...prev, category: null }));
    const generated = generateAutoCodesForList(allItems, val);
    setForm(prev => ({
      ...prev,
      category: val,
      sku: generated.sku,
      batchId: generated.batchId
    }));
  };

  // Premium Hospital-Themed Alert Mixin
  const HospitalAlert = Swal.mixin({
    width: '320px',
    padding: '1.5rem',
    color: '#0f172a',
    borderRadius: '12px',
    confirmButtonColor: '#061E8A',
    confirmButtonText: 'Continue',
    customClass: {
      popup: 'shadow-2xl border border-gray-100 font-sans',
      title: 'text-lg font-bold tracking-tight',
      htmlContainer: 'text-sm text-gray-500 font-medium'
    },
    buttonsStyling: true,
    showClass: {
      popup: 'animate__animated animate__fadeIn animate__faster'
    },
    hideClass: {
      popup: 'animate__animated animate__fadeOut animate__faster'
    }
  });

  // Auto-generation helpers
  const generateAutoCodesForList = (items, category) => {
    if (!category) return { sku: "", batchId: "" };

    const catPrefix = category.toUpperCase().slice(0, 3);

    const categoryCount = items.filter(item => item.category === category).length;
    let maxBatchNum = 0;

    items.forEach(item => {
      if (item.batchId) {
        const match = item.batchId.match(/\d+/);
        if (match) {
          const num = parseInt(match[0], 10);
          if (num > maxBatchNum) {
            maxBatchNum = num;
          }
        }
      }
    });

    const skuNumber = String(categoryCount + 1).padStart(3, "0");
    const batchNumber = String(maxBatchNum + 1);

    return {
      sku: `SKU-${catPrefix}-${skuNumber}`,
      batchId: `BAT-${batchNumber}`
    };
  };

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const items = await getAllInventoryItems();
        setAllItems(items);

        // Auto-generate codes for initial category
        const generated = generateAutoCodesForList(items, "Consumables");
        setForm(prev => ({
          ...prev,
          sku: generated.sku,
          batchId: generated.batchId
        }));
      } catch (err) {
        console.error("Failed to load inventory for code generation:", err);
      } finally {
        setLoadingCodes(false);
      }
    };
    fetchItems();
  }, []);

  const update = (key) => (e) => {
    setErrors(prev => ({ ...prev, [key]: null }));
    const val = e.target.value;

    if (key === "category") {
      const generated = generateAutoCodesForList(allItems, val);
      setForm(prev => ({
        ...prev,
        category: val,
        sku: generated.sku,
        batchId: generated.batchId
      }));
    } else {
      setForm(prev => ({ ...prev, [key]: val }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Item name is required.";
    if (!form.category) newErrors.category = "Please select a category.";
    if (!form.sku.trim()) newErrors.sku = "SKU catalog number is required.";
    if (!form.batchId.trim()) newErrors.batchId = "Batch ID is required.";
    if (form.stock === "" || Number(form.stock) < 0) newErrors.stock = "Stock must be a positive number.";
    if (form.cost === "" || Number(form.cost) < 0) newErrors.cost = "Unit cost must be a positive number.";

    const today = new Date().toISOString().split("T")[0];
    if (form.expirationDate && form.expirationDate < today) {
      newErrors.expirationDate = "Expiration date cannot be in the past.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const stockVal = Number(form.stock);

      const calculatedStatus = stockVal === 0 ? "CRITICAL" : (stockVal < 100 ? "LOW STOCK" : "Active");

      const newStockItem = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        category: form.category,
        batchId: form.batchId.trim(),
        stock: stockVal,
        unit: form.unit,
        cost: Number(form.cost),
        status: calculatedStatus,
        storageLocation: form.storageLocation.trim() || "N/A",
        expirationDate: form.expirationDate || null,
        supplier: form.supplier || null
      };

      await createInventoryItem(newStockItem);

      HospitalAlert.fire({
        icon: 'success',
        title: 'Stock Item Added',
        text: `"${newStockItem.name}" has been registered successfully.`,
        timer: 1500,
        showConfirmButton: false
      }).then(() => {
        navigate("/admin/inventory-control");
      });
    } catch (err) {
      console.error(err);
      HospitalAlert.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to write stock item to backend database.'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
  const inputErrorCls = "w-full rounded-lg border border-red-500 bg-red-50 px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-red-200 transition-all font-semibold text-red-950";

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">

      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate("/admin/inventory-control")}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#061E8A] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Inventory Control</span>
          </button>
          <h1 className="text-2xl font-extrabold text-[#061E8A] mt-2 tracking-tight">Add New Stock Item</h1>
          <p className="text-[13px] text-gray-500 mt-1">Register new inventory items into the hospital ledger database.</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-12 gap-8">

        {/* Left Column - Form Fields (8 Columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Section 1: Item Info */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-blue-50 text-[#061E8A] rounded-xl"><Boxes size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Item & Classification</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className={labelCls}>Item Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Adrenaline Auto-Injector 0.3mg"
                  value={form.name}
                  onChange={update("name")}
                  className={errors.name ? inputErrorCls : inputCls}
                />
                {errors.name && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.name}</p>}
              </div>

              <div>
                <label className={labelCls}>Category *</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Pharmacy, Consumables"
                    className={errors.category ? inputErrorCls : inputCls}
                    value={form.category}
                    onChange={(e) => {
                      handleCategoryChange(e.target.value);
                      setShowCategoryDropdown(true);
                    }}
                    onFocus={() => setShowCategoryDropdown(true)}
                    onBlur={() => {
                      setTimeout(() => setShowCategoryDropdown(false), 200);
                    }}
                  />
                  {showCategoryDropdown && filteredCategories.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                      {filteredCategories.map((cat, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            handleCategoryChange(cat);
                            setShowCategoryDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {errors.category && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.category}</p>}
              </div>

              <div>
                <label className={labelCls}>Storage Shelf / Location</label>
                <input
                  type="text"
                  placeholder="e.g. Pharmacy Aisle B-12"
                  value={form.storageLocation}
                  onChange={update("storageLocation")}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Stock & Costs */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><DollarSign size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Inventory Numbers & Cost</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className={labelCls}>Stock Level *</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.stock}
                  onChange={update("stock")}
                  className={errors.stock ? inputErrorCls : inputCls}
                />
                {errors.stock && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.stock}</p>}
              </div>

              <div>
                <label className={labelCls}>Unit of Measure *</label>
                <div className="relative">
                  <select
                    value={form.unit}
                    onChange={update("unit")}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="Units">Units</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Packs">Packs</option>
                    <option value="Vials">Vials</option>
                    <option value="Bottles">Bottles</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Unit Cost ($) *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={form.cost}
                    onChange={update("cost")}
                    className={errors.cost ? `${inputErrorCls} pl-7` : `${inputCls} pl-7`}
                  />
                </div>
                {errors.cost && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.cost}</p>}
              </div>
            </div>
          </div>

          {/* Section 3: SKU & Batch IDs */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Tag size={18} /></div>
                <h2 className="text-sm font-extrabold text-[#061E8A]">Batch & Code Tracking</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className={labelCls}>SKU Catalog Code *</label>
                <input
                  type="text"
                  value={loadingCodes ? "Generating..." : form.sku}
                  readOnly
                  className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
                />
              </div>

              {!hideBatchAndExpiry && (
                <div>
                  <label className={labelCls}>Expiration Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={form.expirationDate}
                    onChange={update("expirationDate")}
                    className={errors?.expirationDate ? inputErrorCls : inputCls}
                  />
                  {errors?.expirationDate && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.expirationDate}</p>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Status, Notifications & Actions (4 Columns) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Supplier Information Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 mb-2 pb-2.5 border-b border-slate-50">
              <Truck size={16} className="text-[#061E8A]" />
              <h3 className="font-extrabold text-sm text-[#061E8A]">Supplier Information</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Preferred Vendor</label>
                <div className="relative">
                  <select 
                    className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer bg-white`} 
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
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
                </div>
              </div>

              <button 
                type="button" 
                onClick={() => {
                  sessionStorage.setItem("addInventoryStockFormDraft", JSON.stringify(form));
                  navigate("/admin/inventory-control/suppliers");
                }}
                className="w-full py-2.5 border border-dashed border-slate-300 hover:border-[#061E8A] rounded-xl text-[#061E8A] text-xs font-black hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus size={14} /> ADD NEW SUPPLIER
              </button>
            </div>
          </div>

          {/* Safety Warning Card */}
          <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-5 flex gap-3.5">
            <Info size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-800 font-medium">
              <span className="font-bold">System Directive:</span> Submitting this form registers the item into the global administrative ledger. Low stock alarms will automatically trigger when active stock levels fall below <span className="font-bold text-amber-700">100 units</span>.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-[#061E8A]/15 cursor-pointer disabled:opacity-60 text-xs"
            >
              <Save size={16} /> {isSaving ? "Saving Ledger..." : "Register Stock Item"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/inventory-control")}
              className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer text-xs"
            >
              <X size={16} /> Discard Item
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
