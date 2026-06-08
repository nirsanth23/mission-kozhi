import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, Save, X, User, Mail, Phone, MapPin, Tag, Info } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";

export default function AddNewSupplier() {
  const navigate = useNavigate();
  const { createSupplier } = useMedicines();
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    contactPerson: "",
    email: "",
    phone: "",
    address: "",
    category: "Antibiotics",
    status: "Active",
    notes: ""
  });

  const update = (key) => (e) => {
    setError("");
    setForm((p) => ({ ...p, [key]: e.target.value }));
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Supplier / Company name is required.");
      return;
    }

    const email = form.email.trim();
    if (!email) {
      setError("Email address is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    const phone = form.phone.trim();
    if (!phone) {
      setError("Phone number is required.");
      return;
    }
    const phoneRegex = /^\+?[0-9\s\-()]+$/;
    const digitsOnly = phone.replace(/\D/g, "");
    if (!phoneRegex.test(phone) || digitsOnly.length !== 10) {
      setError("Contact number must be exactly 10 digits.");
      return;
    }

    try {
      setIsSaving(true);

      const payload = {
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        category: form.category,
        status: form.status,
        notes: form.notes.trim()
      };

      await createSupplier(payload);
      setIsSaving(false);
      navigate("/inventory");

    } catch (err) {
      const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
      setError(apiMessage || "Failed to register supplier. Please check inputs.");
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <form onSubmit={onSubmit} className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
        {error && (
          <div className="col-span-12 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* MAIN FORM AREA (Left 8 Columns) */}
        <div className="col-span-8 space-y-6">

          {/* Section 1: Basic Supplier Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Truck size={20} /></div>
              <h2 className="text-lg font-extrabold text-[#0F2E6B]">Supplier Registration</h2>
            </div>

            <div className="space-y-6">
              <div>
                <label className={labelCls}>Company / Supplier Name <span className="text-red-500">*</span></label>
                <input
                  placeholder="e.g. Apex Pharmaceuticals Ltd"
                  className={inputCls}
                  value={form.name}
                  onChange={update("name")}
                />
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={labelCls}>Contact Person</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      placeholder="e.g. John Silva"
                      className={`${inputCls} pl-10`}
                      value={form.contactPerson}
                      onChange={update("contactPerson")}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Primary Supply Category</label>
                  <div className="relative">
                    <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      className={`${inputCls} pl-10 pr-10 h-[42px] appearance-none cursor-pointer`}
                      value={form.category}
                      onChange={update("category")}
                    >
                      <option value="Antibiotics">Antibiotics & Antivirals</option>
                      <option value="Cardiology">Cardiovascular Meds</option>
                      <option value="Vaccines">Vaccines & Immunologicals</option>
                      <option value="Tablets">General Oral Tablets</option>
                      <option value="Injections">IV & Injectables</option>
                      <option value="Equipment">Surgicals & Equipment</option>
                    </select>
                    <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Contact Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Mail size={20} /></div>
              <h2 className="text-lg font-extrabold text-[#0F2E6B]">Communication & Address</h2>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className={labelCls}>Email Address <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    placeholder="e.g. supply@apexpharma.lk"
                    className={`${inputCls} pl-10`}
                    value={form.email}
                    onChange={update("email")}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Phone Number <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    placeholder="e.g. 0750937666"
                    className={`${inputCls} pl-10`}
                    value={form.phone}
                    onChange={update("phone")}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6">
              <label className={labelCls}>Full Office/Warehouse Address</label>
              <div className="relative">
                <MapPin size={16} className="absolute left-3 top-4 text-slate-400" />
                <textarea
                  rows={3}
                  placeholder="e.g. 104, Galle Road, Colombo 03, Sri Lanka"
                  className={`${inputCls} pl-10 resize-none`}
                  value={form.address}
                  onChange={update("address")}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SIDEBAR (Right 4 Columns) */}
        <div className="col-span-4 space-y-6">

          {/* Status & Options */}
          <div className="bg-slate-100/50 p-6 rounded-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 uppercase text-[10px] tracking-wider text-slate-400">Supplier Status</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Partnership Status</label>
                <div className="relative">
                  <select
                    className={`${inputCls} pr-10 h-[42px] appearance-none cursor-pointer`}
                    value={form.status}
                    onChange={update("status")}
                  >
                    <option value="Active">Active Supplier</option>
                    <option value="Inactive">On Hold / Inactive</option>
                  </select>
                  <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </div>

              <div>
                <label className={labelCls}>Internal Procurement Notes</label>
                <textarea
                  rows={4}
                  placeholder="Add any specific delivery policies, credit period or notes..."
                  className={`${inputCls} resize-none`}
                  value={form.notes}
                  onChange={update("notes")}
                />
              </div>
            </div>
          </div>

          {/* Safety Alert */}
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
            <Info size={20} className="text-[#0F2E6B] shrink-0 mt-1" />
            <p className="text-[11px] leading-relaxed text-blue-900 font-medium">
              <span className="font-bold">Procurement Protocol:</span> Registering a supplier registers them as an eligible vendor for purchase orders and new batch shipments across all inventory portals.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-[#0F2E6B] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#1a3a7a] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-60"
            >
              <Save size={18} /> {isSaving ? "Registering..." : "Save Supplier Details"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/inventory")}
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
