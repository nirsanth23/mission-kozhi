import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { Truck, Plus, Edit2, Trash2, Search, X } from "lucide-react";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function Suppliers() {
  const navigate = useNavigate();
  const { suppliers = [], fetchSuppliers, updateSupplier, deleteSupplier } = useMedicines();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) =>
      (s.name || "").toLowerCase().includes(q) ||
      (s.contactPerson || "").toLowerCase().includes(q) ||
      (s.email || "").toLowerCase().includes(q) ||
      (s.phone || "").toLowerCase().includes(q)
    );
  }, [suppliers, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const current = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  const openEdit = (supplier) => {
    setEditForm({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      category: supplier.category || "",
      status: supplier.status || "Active",
      notes: supplier.notes || "",
    });
    setEditing(supplier);
  };

  const onEditChange = (k) => (e) => setEditForm((p) => ({ ...p, [k]: e.target.value }));

  const saveEdit = async () => {
    if (!editing) return;
    setIsSaving(true);
    try {
      await updateSupplier(editing.id, { ...editing, ...editForm });
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Failed to update supplier");
    } finally {
      setIsSaving(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchSuppliers?.().catch((err) => {
      console.error("Failed to load suppliers from backend", err);
    });
  }, [fetchSuppliers]);

  const confirmDelete = (supplier) => {
    setDeleteTarget(supplier || null);
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSupplier(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Failed to delete supplier");
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Suppliers</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">Manage supplier records and vendor contacts.</p>
        </div>
        <div className="flex gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search suppliers..."
                className="pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              />
          </div>
          <button
            onClick={() => navigate("/inventory/suppliers/new")}
            className="flex items-center gap-2 bg-[#0F2E6B] px-4 py-2 rounded-lg font-bold text-white text-xs shadow-md hover:bg-[#0A1F4D] transition-colors"
          >
            <Plus size={14} /> Add Supplier
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-6 py-3.5">NAME</th>
              <th className="px-6 py-3.5">CONTACT</th>
              <th className="px-6 py-3.5">EMAIL</th>
              <th className="px-6 py-3.5">PHONE</th>
              <th className="px-6 py-3.5">CATEGORY</th>
              <th className="px-6 py-3.5">STATUS</th>
              <th className="px-6 py-3.5 text-center">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {current.length > 0 ? (
              current.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-3.5">{s.name}</td>
                  <td className="px-6 py-3.5">{s.contactPerson || '-'}</td>
                  <td className="px-6 py-3.5">{s.email || '-'}</td>
                  <td className="px-6 py-3.5">{s.phone || '-'}</td>
                  <td className="px-6 py-3.5">{s.category || '-'}</td>
                  <td className="px-6 py-3.5">{s.status || 'Active'}</td>
                  <td className="px-6 py-3.5 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openEdit(s)} className="p-2 rounded-md bg-white border border-slate-100 hover:bg-slate-50"><Edit2 size={14} /></button>
                      <button onClick={() => confirmDelete(s)} className="p-2 rounded-md bg-white border border-slate-100 hover:bg-slate-50 text-red-600"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="px-6 py-12 text-center">
                  <p className="text-slate-400 font-bold">No suppliers found.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-slate-600">
          Showing {current.length} of {filtered.length} suppliers
        </div>
        <div className="flex items-center gap-2">
          <button disabled={page<=1} onClick={()=>setPage((p)=>Math.max(1,p-1))} className="px-3 py-1 bg-white border rounded">Prev</button>
          <div className="px-3 py-1">
            {page} / {totalPages}
          </div>
          <button disabled={page>=totalPages} onClick={()=>setPage((p)=>Math.min(totalPages,p+1))} className="px-3 py-1 bg-white border rounded">Next</button>
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]" onClick={()=>setEditing(null)}>
          <div className="relative w-full max-w-2xl rounded-2xl bg-white px-8 py-8 shadow-2xl border border-slate-200" onClick={(e)=>e.stopPropagation()}>
            <PharmacistButton onClick={()=>setEditing(null)} variant="transparent" size="iconSm" className="absolute right-5 top-5 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </PharmacistButton>

            <div className="flex items-center gap-4 mb-4">
              <div className="h-14 w-14 flex items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Truck size={22} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Edit Supplier</h2>
                <p className="text-sm text-slate-500">Update supplier contact and procurement details.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.name} onChange={onEditChange('name')} placeholder="Name" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.contactPerson} onChange={onEditChange('contactPerson')} placeholder="Contact Person" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.email} onChange={onEditChange('email')} placeholder="Email" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.phone} onChange={onEditChange('phone')} placeholder="Phone" />
              <input className="col-span-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.address} onChange={onEditChange('address')} placeholder="Address" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.category} onChange={onEditChange('category')} placeholder="Category" />
              <div className="relative">
                <select className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer" value={editForm.status} onChange={onEditChange('status')}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
              <textarea className="col-span-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" rows={3} value={editForm.notes} onChange={onEditChange('notes')} placeholder="Notes" />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <PharmacistButton onClick={()=>setEditing(null)} variant="outline">Cancel</PharmacistButton>
              <PharmacistButton onClick={saveEdit} variant="primary" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Changes'}</PharmacistButton>
            </div>
          </div>
        </div>
      )}
      
      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        open={!!deleteTarget}
        title={deleteTarget ? `Delete ${deleteTarget.name}` : "Delete Supplier"}
        message={deleteTarget ? `Remove “${deleteTarget.name}” from suppliers? This action cannot be undone.` : undefined}
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
