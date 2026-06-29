import React, { useState, useMemo, useEffect } from "react";
import Swal from "sweetalert2";
import { Edit2, Boxes, DollarSign, Tag, Truck, Info, X, Save, ArrowLeft } from "lucide-react";
import { updateInventoryItem, updateAdminInventoryMedicine } from "../../../services/adminService";

export default function EditInventoryModal({
  editingItem,
  setEditingItem,
  activeSuppliers,
  uniqueCategories,
  onSave
}) {
  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    sku: "",
    batchId: "",
    stock: "",
    unit: "Units",
    cost: "",
    storageLocation: "",
    expirationDate: "",
    supplier: ""
  });

  const [showEditCategoryDropdown, setShowEditCategoryDropdown] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setEditForm({
        name: editingItem.name || "",
        category: editingItem.category || "",
        sku: editingItem.sku || "",
        batchId: editingItem.batchId || "",
        stock: editingItem.stock !== undefined ? String(editingItem.stock) : "",
        unit: editingItem.unit || "Units",
        cost: editingItem.cost !== undefined ? String(editingItem.cost) : "",
        storageLocation: editingItem.storageLocation || "",
        expirationDate: editingItem.expirationDate ? editingItem.expirationDate.split("T")[0] : "",
        supplier: editingItem.supplier || ""
      });
    }
  }, [editingItem]);

  const filteredEditCategories = useMemo(() => {
    const query = (editForm.category || "").toLowerCase().trim();
    if (!query) return uniqueCategories;
    return uniqueCategories.filter(cat => cat.toLowerCase().includes(query));
  }, [uniqueCategories, editForm.category]);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) {
      Swal.fire({ icon: "warning", title: "Missing Name", text: "Item name is required." });
      return;
    }
    if (!editForm.category.trim()) {
      Swal.fire({ icon: "warning", title: "Missing Category", text: "Category is required." });
      return;
    }
    if (editForm.stock === "" || Number(editForm.stock) < 0) {
      Swal.fire({ icon: "warning", title: "Invalid Stock", text: "Stock must be a positive number." });
      return;
    }
    if (editForm.cost === "" || Number(editForm.cost) < 0) {
      Swal.fire({ icon: "warning", title: "Invalid Cost", text: "Unit price must be a positive number." });
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    if (editForm.expirationDate && editForm.expirationDate < today) {
      Swal.fire({ icon: "warning", title: "Invalid Expiration Date", text: "Expiration date cannot be in the past." });
      return;
    }

    try {
      const stockVal = Number(editForm.stock);
      const calculatedStatus = stockVal === 0 ? "CRITICAL" : (stockVal < 100 ? "LOW STOCK" : "Active");

      const updatedData = {
        ...editingItem,
        name: editForm.name.trim(),
        category: editForm.category.trim(),
        stock: stockVal,
        unit: editForm.unit,
        cost: Number(editForm.cost),
        storageLocation: editForm.storageLocation.trim() || "N/A",
        expirationDate: editForm.expirationDate || null,
        status: calculatedStatus,
        supplier: editForm.supplier || null
      };

      if (editingItem.isAdminMed) {
        await updateAdminInventoryMedicine(editingItem.rawId || editingItem.id, {
          ...updatedData,
          price: updatedData.cost
        });
      } else {
        await updateInventoryItem(editingItem.id, updatedData);
      }

      Swal.fire({
        icon: "success",
        title: "Item Updated",
        text: `"${updatedData.name}" has been updated successfully.`,
        confirmButtonColor: "#061E8A",
        timer: 1500,
        showConfirmButton: false
      });

      onSave(updatedData);
      setEditingItem(null);
    } catch (err) {
      console.error("Failed to update item:", err);
      Swal.fire({ icon: "error", title: "Update Failed", text: "Failed to update database record." });
    }
  };

  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300 font-sans">

      {/* Navigation Breadcrumb & Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <button
            type="button"
            onClick={() => setEditingItem(null)}
            className="flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-[#061E8A] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Inventory Control</span>
          </button>
          <h1 className="text-2xl font-extrabold text-[#061E8A] mt-2 tracking-tight">Edit Inventory Item</h1>
          <p className="text-[13px] text-gray-500 mt-1">Update database records for {editForm.name || "this item"}.</p>
        </div>
      </div>

      {/* Modal Form */}
      <form onSubmit={handleEditSubmit} className="grid grid-cols-12 gap-8 pb-12">

        {/* Left Column - Form Fields (8 Columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Section 1: Item & Classification */}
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
                  value={editForm.name}
                  onChange={(e) => setEditForm(p => ({ ...p, name: e.target.value }))}
                  className={inputCls}
                  required
                />
              </div>

              <div>
                <label className={labelCls}>Category *</label>
                <div className="relative">
                  <input
                    type="text"
                    value={editForm.category}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditForm(p => ({ ...p, category: val }));
                      setShowEditCategoryDropdown(true);
                    }}
                    onFocus={() => setShowEditCategoryDropdown(true)}
                    onBlur={() => {
                      setTimeout(() => setShowEditCategoryDropdown(false), 200);
                    }}
                    className={inputCls}
                    required
                  />
                  {showEditCategoryDropdown && filteredEditCategories.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1.5 animate-in fade-in duration-200">
                      {filteredEditCategories.map((cat, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setEditForm(p => ({ ...p, category: cat }));
                            setShowEditCategoryDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls}>Storage Shelf / Location</label>
                <input
                  type="text"
                  value={editForm.storageLocation}
                  onChange={(e) => setEditForm(p => ({ ...p, storageLocation: e.target.value }))}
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
                  value={editForm.stock}
                  readOnly
                  className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
                />
              </div>

              <div>
                <label className={labelCls}>Unit of Measure *</label>
                <div className="relative">
                  <select
                    value={editForm.unit}
                    onChange={(e) => setEditForm(p => ({ ...p, unit: e.target.value }))}
                    className={`${inputCls} appearance-none pr-10 h-[42px] cursor-pointer bg-white`}
                  >
                    <option value="Units">Units</option>
                    <option value="Tablet">Tablet</option>
                    <option value="Vials">Vials</option>
                    <option value="Bottles">Bottles</option>
                    <option value="Capsules">Capsules</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Packs">Packs</option>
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
                    min="0"
                    step="0.01"
                    value={editForm.cost}
                    onChange={(e) => setEditForm(p => ({ ...p, cost: e.target.value }))}
                    className={`${inputCls} pl-7`}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: SKU & Batch IDs */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Tag size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Batch & Code Tracking</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className={labelCls}>SKU Catalog Code *</label>
                <input
                  type="text"
                  value={editForm.sku}
                  readOnly
                  className={`${inputCls} bg-slate-100 text-slate-500 font-semibold cursor-not-allowed`}
                />
              </div>

              <div>
                <label className={labelCls}>Expiration Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={editForm.expirationDate}
                  onChange={(e) => setEditForm(p => ({ ...p, expirationDate: e.target.value }))}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

        </div>

        {/* Right Column - Status & Actions (4 Columns) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Supplier Information Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 mb-2 pb-2.5 border-b border-slate-50">
              <Truck size={16} className="text-[#061E8A]" />
              <h3 className="font-extrabold text-sm text-[#061E8A]">Supplier Information</h3>
            </div>

            <div>
              <label className={labelCls}>Preferred Vendor</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer bg-white`}
                  value={editForm.supplier}
                  onChange={(e) => setEditForm(p => ({ ...p, supplier: e.target.value }))}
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
          </div>

          {/* Safety Warning Directive */}
          <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-5 flex gap-3.5">
            <Info size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-800 font-medium">
              <span className="font-bold">System Directive:</span> Submitting this form updates the active database registry. Low stock alarms update dynamically based on the registered stock count.
            </p>
          </div>

          {/* Actions Card */}
          <div className="space-y-3 pt-2">
            <button
              type="submit"
              className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-[#061E8A]/15 cursor-pointer text-xs"
            >
              <Save size={16} /> Save Changes
            </button>
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer text-xs"
            >
              <X size={16} /> Cancel Edit
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
