import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { 
  Pencil, 
  ShoppingCart, 
  TrendingUp, 
  Calendar, 
  AlertCircle, 
  FileText, 
  Download, 
  Filter,
    DollarSign,
    PencilLine,
    Trash2,
  User,
  ArrowLeft,
  Info
} from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";

const formatDate = (value) => {
    if (!value) return "N/A";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;

    return parsed.toLocaleDateString("en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") return "N/A";
    const numericValue = Number.parseFloat(value);
    if (Number.isNaN(numericValue)) return value;

    return `${numericValue.toFixed(2)}`;
};

const formatMedicineSummary = (medicine) => {
    const details = [medicine?.dosageForm, medicine?.group, medicine?.strength]
        .filter(Boolean)
        .join(" • ");
    return details || "Capsule • Broad-spectrum Penicillin Antibiotic";
};

export default function MedicineDetails() {
    const { medicineId } = useParams();
    const navigate = useNavigate();
    const { medicines, getMedicine, updateStock, deleteStock } = useMedicines();
    const [remoteMedicine, setRemoteMedicine] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingBatch, setEditingBatch] = useState(null);
    const [batchForm, setBatchForm] = useState({
        quantity: "",
        manufacturingDate: "",
        expiryDate: "",
        vendorBatchId: "",
    });
    const [batchError, setBatchError] = useState("");
    const [isSavingBatch, setIsSavingBatch] = useState(false);

    const cachedMedicine = useMemo(
        () => medicines.find((m) => String(m.id) === String(medicineId)),
        [medicines, medicineId]
    );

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
                if (active) setRemoteMedicine(data);
            } catch (requestError) {
                if (active) {
                    setRemoteMedicine(null);
                    setError(requestError?.response?.status === 404 ? "Medicine not found" : "Unable to load medicine details.");
                }
            } finally {
                if (active) setIsLoading(false);
            }
        };
        loadMedicine();
        return () => { active = false; };
    }, [medicineId, getMedicine]);

    const medicine = remoteMedicine ?? cachedMedicine;
    const stockBatches = Array.isArray(medicine?.stockBatches) ? medicine.stockBatches : [];
    const firstBatch = stockBatches[0] || null;
    const medicineCode = medicine?.sku || `SKU-${medicine?.id || medicineId}`;
    const vendorBatchCode = medicine?.vendorBatchId || firstBatch?.vendorBatchId || "N/A";
    const currentStock = medicine?.activeStock ?? medicine?.stock ?? stockBatches.reduce((sum, batch) => sum + (batch.quantity ?? 0), 0);
    const expiredStock = medicine?.expiredStock ?? 0;
    const nextExpiry = stockBatches
        .map((batch) => batch.expiryDate)
        .filter(Boolean)
        .sort((left, right) => new Date(left) - new Date(right))[0];
    const chartValues = [40, 60, 35, 90, 65, 80, 100, 45, 75, 60];

    useEffect(() => {
        if (!editingBatch) {
            return;
        }

        setBatchForm({
            quantity: editingBatch.quantity ?? "",
            manufacturingDate: editingBatch.manufacturingDate || "",
            expiryDate: editingBatch.expiryDate || "",
            vendorBatchId: editingBatch.vendorBatchId || "",
        });
        setBatchError("");
    }, [editingBatch]);

    const handleEditBatch = async (event) => {
        event.preventDefault();
        if (!editingBatch) {
            return;
        }

        setBatchError("");
        setIsSavingBatch(true);

        try {
            const updated = await updateStock(medicine.id, editingBatch.id, {
                quantity: Number(batchForm.quantity ?? 0),
                manufacturingDate: batchForm.manufacturingDate,
                expiryDate: batchForm.expiryDate,
                vendorBatchId: batchForm.vendorBatchId,
                lastUpdated: new Date().toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                }),
            });
            setRemoteMedicine(updated);
            setEditingBatch(null);
        } catch (saveError) {
            setBatchError(saveError?.response?.data?.message || "Failed to update stock batch.");
        } finally {
            setIsSavingBatch(false);
        }
    };

    const handleDeleteBatch = async (batch) => {
        const confirmed = window.confirm(`Delete stock row ${batch.vendorBatchId || batch.id}?`);
        if (!confirmed) {
            return;
        }

        try {
            const updated = await deleteStock(medicine.id, batch.id);
            setRemoteMedicine(updated);
        } catch (deleteError) {
            setError(deleteError?.response?.data?.message || "Failed to delete stock batch.");
        }
    };

    if (isLoading && !medicine) {
        return <div className="p-8 pt-24 text-slate-500 italic bg-[#F2F4F7] min-h-screen">Loading component tracking records...</div>;
    }

    if (!medicine) {
        return (
            <div className="bg-[#F2F4F7] min-h-screen flex items-center justify-center p-6">
                <div className="bg-white p-10 rounded-2xl shadow-sm text-center max-w-sm border border-slate-100">
                    <h2 className="text-xl font-extrabold text-[#0F2E6B]">{error || "Medicine Record Not Found"}</h2>
                    <button onClick={() => navigate(-1)} className="mt-4 text-xs font-bold text-blue-600 underline">Return Back</button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
            
            {/* BREADCRUMB HEADER NAV TRACK */}
            <div className="text-xs font-bold text-slate-400 mb-4 flex items-center gap-2">
                <Link to="/inventory" className="hover:text-slate-600">Inventory</Link>
                <span>/</span>
                <span className="text-[#0F2E6B]">Medicine Details</span>
            </div>

            {/* TOP ACTIONS CONTROL HEADER ROW */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">{medicine.name}</h1>
                    <p className="text-slate-500 font-medium text-xs mt-1">
                        {formatMedicineSummary(medicine)}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-2">
                        Medicine ID: {medicineCode} <span className="mx-2">•</span> Vendor Batch ID: {vendorBatchCode}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link
                        to={`/medicines/${medicine.id}/edit`}
                        className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors"
                    >
                        <Pencil size={14} /> Edit Records
                    </Link>
                    <Link
                        to={`/medicines/${medicine.id}/add-stock`}
                        className="flex items-center gap-2 bg-[#F27405] px-4 py-2 rounded-lg font-bold text-white text-xs shadow-md shadow-orange-500/10 hover:bg-[#d66604] transition-all"
                    >
                        <ShoppingCart size={14} /> Order Supply
                    </Link>
                </div>
            </div>

            {/* CLINICAL QUICK STATS SUMMARY PANEL BLOCKS */}
            <div className="grid grid-cols-4 gap-6 mb-8">
                <StatCard 
                    label="CURRENT STOCK" 
                    value={Number(currentStock ?? 0).toLocaleString()} 
                    unit="units" 
                    subtext="8% ABOVE PAR" 
                    icon={<FileText className="text-slate-300" />}
                />
                <StatCard 
                    label="SELLING UNIT PRICE" 
                    value={formatCurrency(medicine.price)} 
                    unit="" 
                    subtext="RETAIL PRICE" 
                    icon={<DollarSign className="text-slate-300" />}
                />
                <StatCard 
                    label="AVG. DAILY USAGE" 
                    value="142" 
                    unit="units" 
                    subtext={medicine.lastUpdated ? `Last restock ${medicine.lastUpdated}` : "Synced from backend"} 
                    icon={<Calendar className="text-slate-300" />}
                />
                <StatCard 
                    label="EXPIRY RISK" 
                    value={Number(expiredStock ?? 0).toLocaleString()} 
                    unit="units" 
                    subtext={nextExpiry ? `DUE: ${formatDate(nextExpiry).toUpperCase()}` : "NO BATCH DATA"} 
                    isAlert 
                    icon={<Calendar className="text-red-200" />}
                />
            </div>

            {/* MASTER SYSTEM DASHBOARD CONTENT SPLIT GRID */}
            <div className="grid grid-cols-12 gap-6">
                
                {/* LEFT SYSTEM WORKSPACE CANVAS (8 COLUMNS) */}
                <div className="col-span-8 space-y-6">
                    
                    {/* Usage Intensity real-time charting analytical container */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="font-extrabold text-slate-800 text-sm">Usage Intensity</h3>
                                <p className="text-[10px] font-bold text-slate-400">30-day clinical consumption trend profile</p>
                            </div>
                            <div className="flex bg-slate-100 p-1 rounded-lg text-[9px] font-black tracking-wider">
                                <button type="button" className="px-3 py-1 bg-white rounded shadow-sm text-slate-800">DAILY</button>
                                <button type="button" className="px-3 py-1 text-slate-400">WEEKLY</button>
                            </div>
                        </div>
                        <div className="h-44 flex items-end justify-between gap-2 px-2">
                            {chartValues.map((h, i) => (
                                <div key={i} className="bg-[#D1DBFF] w-full rounded-t-sm hover:bg-[#0F2E6B] transition-colors" style={{ height: `${h}%` }} />
                            ))}
                        </div>
                    </div>

                    {/* Stock Batches breakdown ledger data table sheet section */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <div className="px-8 py-5 border-b border-slate-50 flex justify-between items-center bg-slate-50/20">
                            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider">Inventory Log</h3>
                            <div className="flex gap-4 text-[10px] font-black tracking-wide text-slate-400 uppercase">
                                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600"><Filter size={12}/> Filter</button>
                                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600"><Download size={12}/> Export CSV</button>
                            </div>
                        </div>
                        <table className="w-full text-[11px] text-left">
                            <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 text-[10px]">
                                <tr>
                                    <th className="px-8 py-3.5">Stock No</th>
                                    <th className="px-4 py-3.5">Manufactured</th>
                                    <th className="px-4 py-3.5">Disposal Due Expiry</th>
                                    <th className="px-8 py-3.5 text-right">Batch Balance</th>
                                    <th className="px-6 py-3.5 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                                {stockBatches.length > 0 ? (
                                    stockBatches.map((batch, bi) => (
                                        <BatchRow
                                            key={batch.id || bi}
                                            stockNo={bi + 1}
                                            batchId={`#BT-${batch.id || String(10221 + bi)}`}
                                            quantity={batch.quantity ?? 0}
                                            manufacturingDate={formatDate(batch.manufacturingDate)}
                                            expiryDate={formatDate(batch.expiryDate)}
                                            expired={Boolean(batch.expired)}
                                            batch={batch}
                                            onEdit={() => setEditingBatch(batch)}
                                            onDelete={() => handleDeleteBatch(batch)}
                                        />
                                    ))
                                ) : (
                                    /* Populating structural testing data matching figma precisely if no dynamic batches live in state */
                                    <>
                                        <MockTableRow stockNo={1} date="#BT-90221" op="DISPENSED" mfg="Oct 24, 2023" exp="09:45 AM" qty="2,450" isOut />
                                        <MockTableRow stockNo={2} date="#BT-10221" op="RESTOCK" mfg="Oct 24, 2023" exp="08:30 AM" qty="2,465" />
                                        <MockTableRow stockNo={3} date="#BT-89012" op="DISPENSED" mfg="Oct 23, 2023" exp="04:15 PM" qty="1,965" isOut />
                                    </>
                                )}
                            </tbody>
                        </table>
                        <button type="button" className="w-full py-3.5 text-[10px] font-black uppercase text-blue-600 hover:bg-slate-50/50 border-t border-slate-50 tracking-wider">
                            View Full 90-Day History ∨
                        </button>
                    </div>
                </div>

                {/* RIGHT SIDEBAR MODULE DATA DESK TRACK (4 COLUMNS) */}
                <div className="col-span-4 space-y-6">
                    
                    {/* Primary Supplier vendor monitoring footprint parameters */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="font-black text-slate-400 text-[10px] uppercase mb-6 tracking-wider">Primary Supplier</h3>
                        <div className="flex items-center gap-4 mb-5">
                            <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100/50"><TrendingUp size={22} className="text-[#0F2E6B]"/></div>
                            <div>
                                <p className="font-extrabold text-slate-800 text-sm">{medicine.manufacturer || "PharmaCorp Logistics"}</p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">Vendor Batch ID: {vendorBatchCode}</p>
                            </div>
                        </div>
                        <div className="space-y-2.5 text-[11px] font-bold text-slate-500 mb-5 border-b border-slate-50 pb-4">
                            <div className="flex justify-between"><span>Lead Delivery Time</span><span className="font-extrabold text-slate-800">48 Hours</span></div>
                            <div className="flex justify-between"><span>Min. Order Quantity</span><span className="font-extrabold text-slate-800">500 units</span></div>
                            <div className="flex justify-between"><span>Contract Price</span><span className="font-extrabold text-slate-800">{formatCurrency(medicine.contractPrice)}</span></div>
                        </div>
                        <button type="button" className="w-full bg-[#0F2E6B] text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm shadow-blue-900/10 hover:bg-opacity-95 transition-all">
                            Contact Representative
                        </button>
                    </div>

                    {/* Chemical Composition formula metric profiles container */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-5">
                        <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider mb-2">Chemical Composition</h3>
                        <CompositionItem label="AMOXICILLIN TRIHYDRATE" value="500mg" color="bg-blue-900" />
                        <CompositionItem label="EXCIPIENTS" value="45mg" color="bg-orange-400" />
                    </div>

                    {/* Usage notes summary metadata logs wrapper */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="font-black text-slate-400 text-[10px] uppercase mb-4 tracking-wider flex items-center gap-1.5">
                            <Info size={14}/> Clinical Usage Notes
                        </h3>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs font-medium text-slate-600 leading-relaxed">
                            <div className="flex items-center gap-2 font-bold text-slate-700 mb-2 uppercase tracking-wide text-[9px] text-slate-400">
                                <User size={12} /> System administration details
                            </div>
                            <p className="text-xs font-semibold leading-relaxed text-slate-600">
                                {medicine.howToUse || "Protect from light and moisture. Stable for 14 days when refrigerated after reconstitution for pediatric suspension."}
                            </p>
                        </div>
                    </div>
                </div>

            </div>

            {editingBatch && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
                        <div className="flex items-start justify-between gap-4 mb-6">
                            <div>
                                <h3 className="text-lg font-extrabold text-[#0F2E6B]">Edit Stock Row</h3>
                                <p className="text-xs text-slate-500 font-medium mt-1">Update the batch details and save to the backend.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingBatch(null)}
                                className="text-slate-400 hover:text-slate-600 text-xl font-bold"
                            >
                                ×
                            </button>
                        </div>

                        {batchError && (
                            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {batchError}
                            </div>
                        )}

                        <form onSubmit={handleEditBatch} className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Stock No</label>
                                <input className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700" value={editingBatch.id} readOnly />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Vendor Batch ID</label>
                                <input
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
                                    value={batchForm.vendorBatchId}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, vendorBatchId: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Quantity</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
                                    value={batchForm.quantity}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, quantity: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Manufactured</label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
                                    value={batchForm.manufacturingDate}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, manufacturingDate: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Expiry Date</label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
                                    value={batchForm.expiryDate}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, expiryDate: e.target.value }))}
                                />
                            </div>
                            <div className="col-span-2 flex justify-end gap-3 mt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingBatch(null)}
                                    className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingBatch}
                                    className="px-4 py-2 rounded-lg bg-[#0F2E6B] text-white text-xs font-bold hover:bg-[#1a3a7a] transition-colors disabled:opacity-60"
                                >
                                    {isSavingBatch ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* GLOBAL ACTIONS DISPATCH FOOTER SHEET SECTION */}
            <div className="mt-8 flex justify-start bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                <button 
                    type="button"
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-1.5 border border-slate-200 px-4 py-2 bg-white rounded-xl text-xs font-bold text-slate-600 shadow-sm hover:bg-slate-50 transition-colors"
                >
                    <ArrowLeft size={16} /> Back to Inventory List
                </button>
            </div>
        </div>
    );
}

// Global nested subcomponents configured strictly for premium styling alignment metrics
function StatCard({ label, value, unit, subtext, isAlert, icon }) {
    return (
        <div className={`p-6 rounded-2xl shadow-sm border transition-all text-left ${isAlert ? 'bg-red-50/50 border-red-100' : 'bg-white border-slate-100'}`}>
            <div className="flex justify-between items-start mb-4">
                <p className={`text-[10px] font-black tracking-wider ${isAlert ? 'text-red-400' : 'text-slate-400'}`}>{label}</p>
                {icon}
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black ${isAlert ? 'text-red-500' : 'text-[#0F2E6B]'}`}>{value}</span>
                <span className={`text-xs font-bold ${isAlert ? 'text-red-400' : 'text-slate-400'}`}>{unit}</span>
            </div>
            <p className={`text-[10px] mt-2 font-bold ${isAlert ? 'bg-red-500 text-white inline-block px-2 py-0.5 rounded' : 'text-blue-600'}`}>{subtext}</p>
        </div>
    );
}

function BatchRow({ stockNo, batchId, quantity, manufacturingDate, expiryDate, expired, onEdit, onDelete }) {
    return (
        <tr className="hover:bg-slate-50/50 transition-colors">
            <td className="px-8 py-4 text-slate-800 font-extrabold">{stockNo}</td>
            <td className="px-4 py-4 text-slate-500 font-medium">{manufacturingDate}</td>
            <td className="px-4 py-4 text-slate-500 font-medium">{expiryDate}</td>
            <td className="px-8 py-4 text-right text-slate-900 font-black">{Number(quantity ?? 0).toLocaleString()} Units</td>
            <td className="px-6 py-4 text-center">
                <div className="flex items-center justify-center gap-2">
                    <button
                        type="button"
                        onClick={onEdit}
                        className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Edit stock row"
                    >
                        <PencilLine size={15} />
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete stock row"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            </td>
        </tr>
    );
}

function MockTableRow({ stockNo, date, op, mfg, exp, qty, isOut }) {
    return (
        <tr className="hover:bg-slate-50/50 transition-colors">
            <td className="px-8 py-4 text-slate-500 font-medium">{stockNo}</td>
            <td className="px-4 py-4">
                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${isOut ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>{op}</span>
            </td>
            <td className="px-4 py-4 text-slate-500 font-medium">{mfg}</td>
            <td className="px-4 py-4 text-slate-400 font-normal">{exp}</td>
            <td className="px-8 py-4 text-right text-slate-900 font-black">{qty} Units</td>
            <td className="px-6 py-4 text-center text-slate-300">—</td>
        </tr>
    );
}

function CompositionItem({ label, value, color }) {
    return (
        <div>
            <div className="flex justify-between text-[9px] font-black mb-2 tracking-wide uppercase">
                <span className="text-slate-700">{label}</span>
                <span className="text-slate-400 font-extrabold">{value}</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: value.includes('500') ? '85%' : '15%' }} />
            </div>
        </div>
    );
}