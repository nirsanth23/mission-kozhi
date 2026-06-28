import React, { useState } from "react";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  Boxes,
  DollarSign,
  Tag,
  Truck,
  Info,
  Edit2,
  Trash2,
  ShoppingCart,
  Filter,
  Download,
  TrendingUp,
  PackagePlus,
  Plus,
  Pencil
} from "lucide-react";
import { updateInventoryItem } from "../../../services/adminService";

export default function InventoryItemDetails({ viewingItem, setViewingItem, handleStartEdit, handleDeleteItem, onUpdate }) {
  if (!viewingItem) return null;

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    quantity: "",
    expiryDate: ""
  });

  const [batches, setBatches] = useState([]);

  // Edit batch modal state
  const [showEditBatchModal, setShowEditBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [editBatchForm, setEditBatchForm] = useState({
    quantity: "",
    expiryDate: ""
  });

  React.useEffect(() => {
    if (viewingItem) {
      setBatches([
        {
          id: 1,
          date: viewingItem.updatedAt ? viewingItem.updatedAt.split("T")[0] : new Date().toISOString().split("T")[0],
          batchId: viewingItem.batchId || "BAT-1",
          quantity: viewingItem.stock
        }
      ]);
    }
  }, [viewingItem?.id]);

  const totalVal = Number(viewingItem.stock || 0) * Number(viewingItem.cost || 0);

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    if (!orderForm.quantity || Number(orderForm.quantity) <= 0) {
      Swal.fire({ icon: "warning", title: "Invalid Quantity", text: "Quantity must be greater than 0." });
      return;
    }
    if (!orderForm.expiryDate) {
      Swal.fire({ icon: "warning", title: "Expiry Date Required", text: "Please enter an expiry date." });
      return;
    }

    try {
      const quantityVal = Number(orderForm.quantity);
      const updatedStock = Number(viewingItem.stock || 0) + quantityVal;
      const calculatedStatus = updatedStock === 0 ? "CRITICAL" : (updatedStock < 100 ? "LOW STOCK" : "Active");

      const currentBatchNum = parseInt((viewingItem.batchId || "1").replace(/\D/g, ""), 10) || 1;
      const nextBatchNum = currentBatchNum + 1;
      const nextBatchId = `BAT-${nextBatchNum}`;

      const updatedData = {
        ...viewingItem,
        stock: updatedStock,
        status: calculatedStatus,
        expirationDate: orderForm.expiryDate,
        batchId: nextBatchId
      };

      await updateInventoryItem(viewingItem.id, updatedData);

      Swal.fire({
        icon: "success",
        title: "Stock Incremented",
        text: `Successfully added ${quantityVal} units to "${viewingItem.name}".`,
        confirmButtonColor: "#061E8A",
        timer: 1500,
        showConfirmButton: false
      });

      setBatches(prev => [
        {
          id: prev.length + 1,
          date: new Date().toISOString().split("T")[0],
          batchId: nextBatchId,
          quantity: quantityVal
        },
        ...prev
      ]);

      setViewingItem(updatedData);
      if (onUpdate) {
        onUpdate(updatedData);
      }
      setShowOrderModal(false);
    } catch (err) {
      console.error("Failed to append stock batch:", err);
      Swal.fire({ icon: "error", title: "Order Failed", text: "Failed to update database record." });
    }
  };

  const handleOpenEditBatch = (batch) => {
    setEditingBatch(batch);
    setEditBatchForm({
      quantity: String(batch.quantity),
      expiryDate: viewingItem.expirationDate ? viewingItem.expirationDate.split("T")[0] : ""
    });
    setShowEditBatchModal(true);
  };

  const handleEditBatchSubmit = async (e) => {
    e.preventDefault();
    if (!editBatchForm.quantity || Number(editBatchForm.quantity) <= 0) {
      Swal.fire({ icon: "warning", title: "Invalid Quantity", text: "Quantity must be greater than 0." });
      return;
    }
    try {
      const newQty = Number(editBatchForm.quantity);
      const totalStock = batches.reduce((sum, b) =>
        b.id === editingBatch.id ? sum + newQty : sum + Number(b.quantity), 0
      );
      const calculatedStatus = totalStock === 0 ? "CRITICAL" : (totalStock < 100 ? "LOW STOCK" : "Active");

      const updatedData = {
        ...viewingItem,
        stock: totalStock,
        status: calculatedStatus,
        expirationDate: editBatchForm.expiryDate
      };

      await updateInventoryItem(viewingItem.id, updatedData);

      Swal.fire({
        icon: "success",
        title: "Batch Updated",
        text: `Batch ${editingBatch.batchId} has been updated successfully.`,
        confirmButtonColor: "#061E8A",
        timer: 1500,
        showConfirmButton: false
      });

      setBatches(prev =>
        prev.map(b => b.id === editingBatch.id ? { ...b, quantity: newQty } : b)
      );

      setViewingItem(updatedData);
      if (onUpdate) onUpdate(updatedData);
      setShowEditBatchModal(false);
      setEditingBatch(null);
    } catch (err) {
      console.error("Failed to update batch:", err);
      Swal.fire({ icon: "error", title: "Update Failed", text: "Failed to update database record." });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300 font-sans">

      {/* Header Group */}
      <div className="space-y-3">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="text-xs font-bold text-gray-400 flex items-center gap-1.5">
            <span
              className="cursor-pointer hover:text-[#061E8A] transition-colors"
              onClick={() => setViewingItem(null)}
            >
              Inventory Control
            </span>
            <span>/</span>
            <span className="text-[#061E8A]">{viewingItem.name}</span>
          </div>

          <button
            onClick={() => setViewingItem(null)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs font-black text-slate-600 transition-all cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Inventory Control</span>
          </button>
        </div>

        {/* Title and Action Buttons Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black tracking-wider uppercase ${viewingItem.status === "Active"
                ? "bg-green-50 text-green-600"
                : viewingItem.status === "LOW STOCK"
                  ? "bg-[#FFF3E0] text-[#EF6C00]"
                  : "bg-[#FFEBEE] text-[#C62828]"
                }`}>
                {viewingItem.status}
              </span>
              <span className="text-xs font-extrabold text-slate-400">• {viewingItem.category || "General"}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-[#061E8A] tracking-tight leading-tight mt-2">{viewingItem.name}</h1>
            <div className="text-[10px] font-black text-slate-400 mt-2.5 tracking-wider flex items-center gap-3">
              <span>ID: <span className="font-['Poppins'] text-slate-600 select-all">{viewingItem.sku || "N/A"}</span></span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStartEdit(viewingItem)}
              className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 rounded-xl text-xs font-black text-slate-700 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Edit2 size={14} />
              <span>Edit Records</span>
            </button>
            <button
              onClick={() => {
                setOrderForm({
                  quantity: "",
                  expiryDate: viewingItem.expirationDate || ""
                });
                setShowOrderModal(true);
              }}
              className="flex items-center gap-2 px-5 py-3 bg-[#F57C00] hover:bg-[#E65100] rounded-xl text-xs font-black text-white shadow-md shadow-[#F57C00]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <ShoppingCart size={14} />
              <span>Order Supply</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content Layout: 2 Columns */}
      <div className="grid grid-cols-12 gap-8">

        {/* Left Column (8 cols): Info Panels */}
        <div className="col-span-12 lg:col-span-8 space-y-6">

          {/* Section 2: Stock & Costs */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><DollarSign size={18} /></div>
              <h2 className="text-sm font-extrabold text-[#061E8A]">Inventory Numbers & Cost</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Stock Level</span>
                <div className="text-xs font-bold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 flex items-center justify-between">
                  <span className="text-sm font-black text-[#061E8A] font-['Poppins']">{viewingItem.stock}</span>
                  <span className="text-[10px] text-slate-400 font-bold">{viewingItem.unit || "Units"}</span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Unit of Measure</span>
                <div className="text-xs font-bold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">
                  {viewingItem.unit || "Units"}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Unit Cost</span>
                <div className="text-xs font-bold text-[#061E8A] bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 font-['Poppins']">
                  LKR {Number(viewingItem.cost || 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Total Asset Valuation Banner */}
            <div className="bg-[#061E8A]/5 p-4 rounded-xl border border-[#061E8A]/10 flex items-center justify-between mt-2">
              <span className="text-xs font-extrabold text-[#061E8A]/80">Total Inventory Asset Value:</span>
              <span className="text-base font-black text-[#061E8A] font-['Poppins']">
                LKR  {totalVal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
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
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">SKU Catalog Code</span>
                <div className="text-xs font-['Poppins'] font-bold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">
                  {viewingItem.sku || "N/A"}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Storage Location</span>
                <div className="text-xs font-bold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 flex items-center gap-2">
                  <Info size={14} className="text-slate-400" />
                  {viewingItem.storageLocation || "N/A"}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Expiration Date</span>
                <div className="text-xs font-bold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 flex items-center justify-between">
                  <span className="font-['Poppins']">{viewingItem.expirationDate || "Never Expires"}</span>
                  {viewingItem.expirationDate && (
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded ${new Date(viewingItem.expirationDate) < new Date()
                      ? "bg-red-50 text-red-600"
                      : "bg-green-50 text-green-600"
                      }`}>
                      {new Date(viewingItem.expirationDate) < new Date() ? "EXPIRED" : "VALID"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Inventory Log Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">INVENTORY LOG</h3>
              <div className="flex items-center gap-4 text-[10px] font-black text-[#061E8A]">
                <span className="flex items-center gap-1 cursor-pointer hover:underline">
                  <Filter size={11} />
                  Filter
                </span>
                <span className="flex items-center gap-1 cursor-pointer hover:underline">
                  <Download size={11} />
                  Export CSV
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs text-slate-700">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase">
                    <th className="py-2.5 px-6">Date</th>
                    <th className="py-2.5 px-6">Batch No</th>
                    <th className="py-2.5 px-6">Batch Balance</th>
                    <th className="py-2.5 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {batches.map((batch, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-6 font-semibold font-['Poppins']">{batch.date}</td>
                      <td className="py-3 px-6 font-semibold text-slate-400 font-['Poppins']">{batch.batchId}</td>
                      <td className="py-3 px-6 font-bold font-['Poppins']">{batch.quantity}</td>
                      <td className="py-3 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEditBatch(batch)}
                            className="p-1.5 text-[#061E8A]/60 hover:text-[#061E8A] hover:bg-blue-50 rounded-lg transition-all cursor-pointer"
                            title="Edit batch"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(viewingItem.id, viewingItem.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {batches.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-400 font-bold">
                        No active stock batches recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column (4 cols): Supplier & Storage Requirements */}
        <div className="col-span-12 lg:col-span-4 space-y-6">

          {/* Supplier Information Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 mb-2 pb-2.5 border-b border-slate-50">
              <Truck size={16} className="text-[#061E8A]" />
              <h3 className="font-extrabold text-sm text-[#061E8A]">Supplier Information</h3>
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Preferred Vendor</span>
                <div className="text-xs font-extrabold text-slate-800 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 flex items-center gap-2">
                  <TrendingUp size={14} className="text-[#061E8A]" />
                  {viewingItem.supplier || "No Preferred Vendor"}
                </div>
              </div>

              {viewingItem.supplier && (
                <button
                  type="button"
                  onClick={() => {
                    Swal.fire({
                      title: "Contact Representative",
                      html: `Contact info for ${viewingItem.supplier}:<br/><br/><strong>Email:</strong> representative@pharmacudo.lk<br/><strong>Phone:</strong> <span style="font-family: Poppins, sans-serif;">+94 (11) 245-6789</span>`,
                      icon: "info",
                      confirmButtonColor: "#061E8A",
                      borderRadius: "12px",
                      customClass: {
                        popup: 'shadow-2xl border border-gray-100 font-sans',
                        title: 'text-lg font-bold tracking-tight text-slate-800',
                        htmlContainer: 'text-sm text-gray-500 font-medium'
                      }
                    });
                  }}
                  className="w-full py-2.5 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-black rounded-xl shadow-md shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-center flex items-center justify-center gap-2"
                >
                  <Truck size={12} /> CONTACT REPRESENTATIVE
                </button>
              )}
            </div>
          </div>

          {/* Safety Warning Directive */}
          <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-5 flex gap-3.5">
            <Info size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-amber-800 font-medium">
              <span className="font-bold">System Directive:</span> This view model corresponds directly with the layout structure of the stock registration form. Values are synchronised in real time with the administrative ledger database.
            </p>
          </div>

          {/* Actions Card */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setViewingItem(null)}
              className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer text-xs"
            >
              <ArrowLeft size={16} /> Back to Control List
            </button>
          </div>

        </div>

      </div>

      {/* Edit Batch Modal */}
      {showEditBatchModal && editingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-50 rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col font-sans">
            {/* Modal Header */}
            <div className="bg-[#061E8A] text-white px-6 py-4 flex items-center justify-between font-sans shadow-sm">
              <div className="flex items-center gap-2">
                <Pencil size={16} />
                <h3 className="font-extrabold text-sm tracking-wide uppercase">Edit Batch / Update Record</h3>
              </div>
              <button
                type="button"
                onClick={() => { setShowEditBatchModal(false); setEditingBatch(null); }}
                className="text-white/80 hover:text-white transition-colors text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditBatchSubmit} className="p-6 space-y-5 bg-white">
              <div>
                <h2 className="text-lg font-extrabold text-[#061E8A] tracking-tight">Edit Stock Batch</h2>
                <p className="text-slate-500 text-xs font-medium mt-0.5">Update quantity or expiry date for batch <span className="font-bold text-[#061E8A] font-['Poppins']">{editingBatch.batchId}</span>.</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Quantity (Units) *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={editBatchForm.quantity}
                    onChange={(e) => setEditBatchForm(p => ({ ...p, quantity: e.target.value }))}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800 font-['Poppins']"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Expiry Date</label>
                  <input
                    type="date"
                    value={editBatchForm.expiryDate}
                    onChange={(e) => setEditBatchForm(p => ({ ...p, expiryDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800 font-['Poppins']"
                  />
                </div>
              </div>

              {/* Info callout */}
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
                <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed text-blue-800 font-medium">
                  <span className="font-bold">Batch Edit Rule:</span> Updating this batch will recalculate the total stock level across all registered batches for this item.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowEditBatchModal(false); setEditingBatch(null); }}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-500 rounded-xl font-bold border border-slate-200 transition-all text-xs cursor-pointer"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl font-bold transition-all shadow-md shadow-[#061E8A]/10 text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Pencil size={14} /> Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-50 rounded-2xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col font-sans">
            {/* Modal Header */}
            <div className="bg-[#061E8A] text-white px-6 py-4 flex items-center justify-between font-sans shadow-sm">
              <div className="flex items-center gap-2">
                <PackagePlus size={16} />
                <h3 className="font-extrabold text-sm tracking-wide uppercase">Order Supply / Add Stock</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOrderModal(false)}
                className="text-white/80 hover:text-white transition-colors text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleOrderSubmit} className="p-6 space-y-5 bg-white">
              <div>
                <h2 className="text-lg font-extrabold text-[#061E8A] tracking-tight">Add New Stock Batch</h2>
                <p className="text-slate-500 text-xs font-medium mt-0.5">Increment inventory logs with clean lot tracking metrics.</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Quantity (Units) *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm(p => ({ ...p, quantity: e.target.value }))}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800 font-['Poppins']"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={orderForm.expiryDate}
                    onChange={(e) => setOrderForm(p => ({ ...p, expiryDate: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800 font-['Poppins']"
                  />
                </div>
              </div>

              {/* Safety notice callout */}
              <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex gap-3">
                <Info size={18} className="text-orange-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed text-orange-800 font-medium">
                  <span className="font-bold">Inventory System Rule:</span> Appending this batch recalculates metrics across the "Pharmacy Intelligence" analytics shelf immediately. Ensure the package match code matches physical items.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-500 rounded-xl font-bold border border-slate-200 transition-all text-xs cursor-pointer"
                >
                  Discard Changes
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl font-bold transition-all shadow-md shadow-[#061E8A]/10 text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={14} /> Append Stock Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
