import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, X, Plus, Calendar, Boxes, DollarSign, RefreshCw, Info, Tag } from "lucide-react";
import Swal from "sweetalert2";
import { getAllInventoryItems, createInventoryItem } from "../../../services/adminService";

export default function AddInventoryStock() {
  console.log("AddInventoryStock component mounting/rendering!");
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [allItems, setAllItems] = useState([]);
  const [loadingCodes, setLoadingCodes] = useState(true);

  const [form, setForm] = useState({
    name: "",
    category: "Pharmacy",
    sku: "",
    batchId: "",
    stock: "",
    unit: "Units",
    cost: "",
    status: "OPTIMAL",
    storageLocation: "",
    expirationDate: ""
  });

  // Premium Hospital-Themed Alert Mixin
  const HospitalAlert = Swal.mixin({
    width: '320px',
    padding: '1.5rem',
    color: '#0f172a',
    borderRadius: '12px',
    confirmButtonColor: '#0B2265',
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
        const match = item.batchId.match(/^BAT-(\d{3})$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxBatchNum) {
            maxBatchNum = num;
          }
        }
      }
    });
    
    const skuNumber = String(categoryCount + 1).padStart(3, "0");
    const batchNumber = String(maxBatchNum + 1).padStart(3, "0");
    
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
        const generated = generateAutoCodesForList(items, "Pharmacy");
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
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const stockVal = Number(form.stock);
      
      let calculatedStatus = form.status;
      if (stockVal === 0) {
        calculatedStatus = "CRITICAL";
      } else if (stockVal < 100) {
        calculatedStatus = "LOW STOCK";
      } else if (calculatedStatus === "CRITICAL" || calculatedStatus === "LOW STOCK") {
        calculatedStatus = "OPTIMAL";
      }
      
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
        expirationDate: form.expirationDate || null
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
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0B2265] focus:bg-white transition-all font-semibold text-slate-800";
  const inputErrorCls = "w-full rounded-lg border border-red-500 bg-red-50 px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-red-200 transition-all font-semibold text-red-950";

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <div>
          <button 
            onClick={() => navigate("/admin/inventory-control")}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#0B2265] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Inventory Control</span>
          </button>
          <h1 className="text-2xl font-extrabold text-[#0B2265] mt-2 tracking-tight">Add New Stock Item</h1>
          <p className="text-[13px] text-gray-500 mt-1">Register new inventory items into the hospital ledger database.</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-12 gap-8">
        
        {/* Left Column - Form Fields (8 Columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {/* Section 1: Item Info */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-blue-50 text-[#0B2265] rounded-xl"><Boxes size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#0B2265]">Item & Classification</h2>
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
                  <select
                    value={form.category}
                    onChange={update("category")}
                    className={errors.category ? `${inputErrorCls} appearance-none pr-10` : `${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="">Select Category</option>
                    <option value="Pharmacy">Pharmacy</option>
                    <option value="Consumables">Consumables</option>
                    <option value="Equipment">Equipment</option>
                    <option value="Lab Supplies">Lab Supplies</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                  </div>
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
              <h2 className="text-sm font-extrabold text-[#0B2265]">Inventory Numbers & Cost</h2>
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
                <h2 className="text-sm font-extrabold text-[#0B2265]">Batch & Code Tracking</h2>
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

              <div>
                <label className={labelCls}>Batch / Lot ID *</label>
                <input
                  type="text"
                  value={loadingCodes ? "Generating..." : form.batchId}
                  readOnly
                  className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
                />
              </div>

              <div>
                <label className={labelCls}>Expiration Date</label>
                <input
                  type="date"
                  value={form.expirationDate}
                  onChange={update("expirationDate")}
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Status, Notifications & Actions (4 Columns) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          
          {/* Status Settings Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-[11px] font-black text-[#0B2265] uppercase tracking-widest border-b border-slate-50 pb-2">Status Settings</h3>
            
            <div>
              <label className={labelCls}>Administrative Status</label>
              <div className="relative">
                <select
                  value={form.status}
                  onChange={update("status")}
                  className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                >
                  <option value="OPTIMAL">OPTIMAL</option>
                  <option value="LOW STOCK">LOW STOCK</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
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
              className="w-full bg-[#0B2265] hover:bg-[#081a4d] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-[#0B2265]/15 cursor-pointer disabled:opacity-60 text-xs"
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
