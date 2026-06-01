import React, { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { Layers, Plus, Calendar, ShieldAlert, PackagePlus, X, Info } from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { isValidStockInput, parseValidatedStock } from "../utils/medicineStockValidation.js";

export default function AddMedicineStock() {
    const { medicineId } = useParams();
    const navigate = useNavigate();
    const { medicines, addStock } = useMedicines();
    const [error, setError] = useState("");

    const medicine = useMemo(
        () => medicines.find((m) => String(m.id) === String(medicineId)),
        [medicines, medicineId]
    );

    const [form, setForm] = useState({
        quantity: "",
        manufacturingDate: "",
        expiryDate: "",
    });

    const update = (key) => (e) => {
        setError("");
        const nextValue = e.target.value;
        if (key === "quantity" && !isValidStockInput(nextValue)) {
            setError("Quantity must be a whole number.");
            return;
        }
        setForm((p) => ({ ...p, [key]: nextValue }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.quantity || !form.expiryDate) {
            setError("Quantity and Expiry Date are required parameters.");
            return;
        }

        const quantityResult = parseValidatedStock(form.quantity, { fieldLabel: "Quantity" });
        if (!quantityResult.valid) {
            setError(quantityResult.message);
            return;
        }

        try {
            await addStock(Number(medicineId), {
                quantity: quantityResult.value,
                manufacturingDate: form.manufacturingDate,
                expiryDate: form.expiryDate,
            });
            navigate(`/medicines/${medicineId}`);
        } catch (err) {
            setError("Failed to append batch to system records. Please try again.");
        }
    };

    if (!medicine) {
        return (
            <div className="bg-[#F2F4F7] min-h-screen flex items-center justify-center p-6">
                <div className="bg-white p-10 rounded-2xl shadow-sm text-center border border-slate-100 max-w-sm">
                    <h2 className="text-xl font-extrabold text-[#0F2E6B]">Medicine Record Not Found</h2>
                    <Link to="/inventory" className="mt-4 inline-block text-xs font-bold text-blue-600 hover:underline">
                        Return to Inventory
                    </Link>
                </div>
            </div>
        );
    }

    const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
    const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all font-semibold text-slate-800";

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
            <div className="max-w-7xl mx-auto">
                
                {/* BREADCRUMB NAVIGATION */}
                <div className="text-xs font-bold text-slate-400 mb-4 flex items-center gap-2">
                    <Link to="/inventory" className="hover:text-slate-600">Inventory</Link>
                    <span>/</span>
                    <Link to="/inventory" className="hover:text-slate-600">Medicines</Link>
                    <span>/</span>
                    <Link to={`/medicines/${medicine.id}`} className="hover:text-slate-600 truncate max-w-[150px]">{medicine.name}</Link>
                    <span>/</span>
                    <span className="text-[#0F2E6B]">Add Stock Batch</span>
                </div>

                {/* HEADER TITLES */}
                <div className="mb-6">
                    <h1 className="text-2xl font-extrabold text-[#0F2E6B] tracking-tight">Add New Stock Batch</h1>
                    <p className="text-slate-500 text-xs font-medium mt-0.5">Increment inventory logs with clean lot tracking metrics.</p>
                </div>

                {error && (
                    <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-5 py-3.5 text-xs font-bold text-red-600 flex items-center gap-2 shadow-sm">
                        <span>⚠️ {error}</span>
                    </div>
                )}

                {/* MAIN CONTENT MASTER CONTAINER GRID */}
                <form onSubmit={onSubmit} className="grid grid-cols-12 gap-8">
                    
                    {/* LEFT CONTAINER COMPONENT (8 COLUMNS): Form Inputs */}
                    <div className="col-span-12 lg:col-span-8 bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><PackagePlus size={18}/></div>
                            <h2 className="text-sm font-extrabold text-[#0F2E6B]">Batch Tracking Parameters</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div>
                                <label className={labelCls}>Quantity (Units) <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        inputMode="numeric"
                                        value={form.quantity}
                                        onChange={update("quantity")}
                                        placeholder="0"
                                        className={inputCls}
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[9px] font-black text-slate-400 uppercase tracking-wider">units</span>
                                </div>
                            </div>

                            <div>
                                <label className={labelCls}>Manufacturing Date</label>
                                <input
                                    type="date"
                                    value={form.manufacturingDate}
                                    onChange={update("manufacturingDate")}
                                    className={inputCls}
                                />
                            </div>

                            <div>
                                <label className={labelCls}>Expiry Date <span className="text-red-500">*</span></label>
                                <input
                                    type="date"
                                    value={form.expiryDate}
                                    onChange={update("expiryDate")}
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        {/* SAFETY NOTICE SUBTEXT ALERT */}
                        <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex gap-3 mt-4">
                            <Info size={18} className="text-orange-600 shrink-0 mt-0.5" />
                            <p className="text-[11px] leading-relaxed text-orange-800 font-medium">
                                <span className="font-bold">Inventory System Rule:</span> Appending this batch recalculates metrics across the "Pharmacy Intelligence" analytics shelf immediately. Ensure the package match code matches physical items.
                            </p>
                        </div>
                    </div>

                    {/* RIGHT CONTAINER SIDEBAR (4 COLUMNS): Target Info Panel */}
                    <div className="col-span-12 lg:col-span-4 space-y-6">
                        
                        {/* Target Product Summary Sheet */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="text-[11px] font-black text-[#0F2E6B] uppercase tracking-widest mb-4">Target Formula Summary</h3>
                            
                            <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-50">
                                <div className="bg-blue-50 text-[#0F2E6B] p-2.5 rounded-xl border border-blue-100/50"><Layers size={18} /></div>
                                <div className="truncate">
                                    <p className="text-xs font-black text-slate-800 truncate">{medicine.name}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">ID: #{medicine.id}</p>
                                </div>
                            </div>

                            <div className="space-y-3 text-[11px] font-bold text-slate-500">
                                <div className="flex justify-between"><span>Therapeutic Group</span><span className="text-slate-800 font-extrabold">{medicine.group || "—"}</span></div>
                                <div className="flex justify-between"><span>Total Logged Stock</span><span className="text-slate-800 font-extrabold">{medicine.stock ?? 0} Units</span></div>
                                <div className="flex justify-between"><span>Active System Stock</span><span className="text-green-600 font-extrabold">{medicine.activeStock ?? 0} Units</span></div>
                            </div>
                        </div>

                        {/* ACTION CONTROLS ALIGNED DOWN THE RIGHT COLUMN RAIL */}
                        <div className="space-y-3">
                            <button 
                                type="submit"
                                className="w-full bg-[#0F2E6B] text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 hover:bg-[#1a3a7a] transition-all shadow-lg shadow-blue-900/10 text-xs"
                            >
                                <Plus size={16} /> Append Stock Batch
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/medicines/${medicineId}`)}
                                className="w-full bg-white text-slate-500 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border border-slate-200 hover:bg-slate-50 transition-all text-xs shadow-sm"
                            >
                                <X size={16} /> Discard Changes
                            </button>
                        </div>

                    </div>
                </form>

            </div>
        </div>
    );
}