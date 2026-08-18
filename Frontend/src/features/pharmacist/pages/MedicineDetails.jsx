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
    Info,
    Clock
} from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import ConfirmDisposalModal from "../components/ConfirmDisposalModal.jsx";
import Swal from "sweetalert2";
import { SHORTAGE_THRESHOLD } from "../utils/inventoryMetrics.js";
import { usePendingRequests, findPendingRequestForMedicine } from "../utils/pendingRequestsHelper.js";

import Breadcrumbs from "../components/Breadcrumbs.jsx";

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
    const { medicines, getMedicine, updateStock, deleteStock, getMedicineUsage } = useMedicines();
    const [remoteMedicine, setRemoteMedicine] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingBatch, setEditingBatch] = useState(null);
    const [batchForm, setBatchForm] = useState({
        quantity: "",
        manufacturingDate: "",
        expiryDate: "",
    });
    const [batchError, setBatchError] = useState("");
    const [isSavingBatch, setIsSavingBatch] = useState(false);
    const [deleteBatchTarget, setDeleteBatchTarget] = useState(null);

    const [timeframe, setTimeframe] = useState("DAILY");
    const [usageData, setUsageData] = useState([]);
    const [isUsageLoading, setIsUsageLoading] = useState(false);
    const [usageError, setUsageError] = useState("");

    const cachedMedicine = useMemo(
        () => medicines.find((m) =>
            String(m.id) === String(medicineId) ||
            (m.sku && m.sku.toLowerCase() === String(medicineId).toLowerCase()) ||
            (m.name && m.name.toLowerCase().trim() === decodeURIComponent(String(medicineId)).toLowerCase().trim())
        ),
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
                // If medicineId is numeric, fetch by ID directly
                const targetId = cachedMedicine?.id || (Number.isFinite(Number(medicineId)) ? medicineId : null);
                if (targetId) {
                    const data = await getMedicine(targetId);
                    if (active) setRemoteMedicine(data);
                } else if (cachedMedicine) {
                    if (active) setRemoteMedicine(cachedMedicine);
                }
            } catch (requestError) {
                if (active) {
                    setRemoteMedicine(cachedMedicine || null);
                    if (!cachedMedicine) {
                        setError(requestError?.response?.status === 404 ? "Medicine not found" : "Unable to load medicine details.");
                    }
                }
            } finally {
                if (active) setIsLoading(false);
            }
        };
        loadMedicine();
        return () => { active = false; };
    }, [medicineId, getMedicine, cachedMedicine]);

    useEffect(() => {
        let active = true;
        const loadUsage = async () => {
            if (!medicineId) return;
            setIsUsageLoading(true);
            setUsageError("");
            try {
                const data = await getMedicineUsage(medicineId, timeframe);
                if (active) {
                    setUsageData(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                if (active) {
                    setUsageData([]);
                }
            } finally {
                if (active) {
                    setIsUsageLoading(false);
                }
            }
        };
        loadUsage();
        return () => { active = false; };
    }, [medicineId, timeframe, getMedicineUsage]);

    const maxUsageQty = useMemo(() => {
        if (!usageData || usageData.length === 0) return 0;
        return Math.max(...usageData.map((d) => d.quantity ?? 0), 0);
    }, [usageData]);

    const medicine = remoteMedicine ?? cachedMedicine;
    const stockBatches = Array.isArray(medicine?.stockBatches) ? medicine.stockBatches.filter(b => (b.quantity ?? 0) > 0) : [];
    const firstBatch = stockBatches[0] || null;
    const medicineCode = medicine?.sku || `SKU-${medicine?.id || medicineId}`;
    const currentStock = medicine?.activeStock ?? medicine?.stock ?? stockBatches.reduce((sum, batch) => sum + (batch.quantity ?? 0), 0);
    const expiredStock = medicine?.expiredStock ?? 0;

    const allPendingRequests = usePendingRequests();
    const pendingRequest = useMemo(
        () => findPendingRequestForMedicine(allPendingRequests, medicine?.id, medicine?.name),
        [allPendingRequests, medicine]
    );

    const sortedStockBatches = useMemo(() => {
        return [...stockBatches].sort((a, b) => (a.id || 0) - (b.id || 0));
    }, [stockBatches]);

    const targetBatchCode = useMemo(() => {
        if (!deleteBatchTarget) return "";
        const idx = sortedStockBatches.findIndex(b => b.id === deleteBatchTarget.id);
        const seq = idx !== -1 ? idx + 1 : 1;
        return `${medicineCode}-B${seq}`;
    }, [deleteBatchTarget, sortedStockBatches, medicineCode]);

    const editingBatchCode = useMemo(() => {
        if (!editingBatch) return "";
        if (editingBatch.batchNumber) return editingBatch.batchNumber;
        if (editingBatch.batchNo) return editingBatch.batchNo;
        if (editingBatch.batchCode) return editingBatch.batchCode;
        const idx = sortedStockBatches.findIndex(b => b.id === editingBatch.id);
        const seq = idx !== -1 ? idx + 1 : 1;
        return `${medicineCode}-B${seq}`;
    }, [editingBatch, sortedStockBatches, medicineCode]);

    const batchesMissingExpiry = useMemo(() => {
        return sortedStockBatches.filter(b => (b.quantity ?? 0) > 0 && (!b.expiryDate || b.expiryDate === "N/A" || b.expiryDate === ""));
    }, [sortedStockBatches]);

    useEffect(() => {
        if (!editingBatch) {
            return;
        }

        setBatchForm({
            quantity: editingBatch.quantity ?? "",
            manufacturingDate: editingBatch.manufacturingDate || "",
            expiryDate: editingBatch.expiryDate || "",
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
                lastUpdated: new Date().toISOString(),
            });
            setRemoteMedicine(updated);
            setEditingBatch(null);
        } catch (saveError) {
            setBatchError(saveError?.response?.data?.message || "Failed to update stock batch.");
        } finally {
            setIsSavingBatch(false);
        }
    };

    const promptDeleteBatch = (batch) => {
        if (!batch) return;
        setDeleteBatchTarget(batch);
    };

    if (isLoading && !medicine) {
        return <div className="p-8 text-slate-500 italic bg-[#F2F4F7] min-h-screen">Loading component tracking records...</div>;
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

            {/* BREADCRUMB HEADER NAV TRACK */}
            <Breadcrumbs
                items={[
                    { label: "Inventory", to: "/inventory" },
                    ...(medicine.group
                        ? [
                            { label: "Medicine Groups", to: "/medicine-groups" },
                            { label: medicine.group, to: `/medicine-groups/${encodeURIComponent(medicine.group)}` },
                        ]
                        : [{ label: "Medicines", to: "/inventory" }]),
                    { label: medicine.name },
                ]}
            />

            {/* TOP ACTIONS CONTROL HEADER ROW */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">{medicine.name}</h1>
                        {(currentStock ?? 0) < SHORTAGE_THRESHOLD && (
                            <span className="bg-orange-50 text-orange-600 border border-orange-200 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-sm animate-pulse">
                                Low Stock
                            </span>
                        )}
                    </div>
                    <p className="text-slate-500 font-medium text-xs mt-1">
                        {formatMedicineSummary(medicine)}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-2">
                        Medicine ID: {medicineCode}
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
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs shadow-md transition-all ${pendingRequest
                            ? "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20"
                            : "bg-[#F27405] hover:bg-[#d66604] text-white shadow-orange-500/10"
                            }`}
                    >
                        <ShoppingCart size={14} /> {pendingRequest ? "Order Supply (Pending)" : "Order Supply"}
                    </Link>
                </div>
            </div>

            {/* PENDING STOCK REQUEST ALERT BANNER */}
            {pendingRequest && (
                <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-sm animate-in fade-in flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl shrink-0 mt-0.5 shadow-sm">
                            <Clock size={20} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm font-extrabold text-amber-900">
                                    Stock replenishment request is pending Admin approval
                                </h3>
                                <span className="bg-amber-200/80 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider">
                                    {pendingRequest.id}
                                </span>
                            </div>
                            <p className="text-xs font-medium text-amber-800 mt-1 leading-relaxed">
                                A request for <span className="font-extrabold">{pendingRequest.requestedQty || (pendingRequest.items && pendingRequest.items[0]?.qty) || "stock"} units</span> was submitted on <span className="font-extrabold">{pendingRequest.requestedOn}</span>. Request status is currently pending in Hospital Administration.
                            </p>
                        </div>
                    </div>
                    <div className="shrink-0">
                        <span className="inline-flex items-center gap-2 bg-amber-100/80 text-amber-800 text-xs font-bold px-3.5 py-1.5 rounded-xl border border-amber-200">
                            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                            Request Pending
                        </span>
                    </div>
                </div>
            )}

            {/* CLINICAL QUICK STATS SUMMARY PANEL BLOCKS */}
            <div className="grid grid-cols-4 gap-6 mb-8">
                <StatCard
                    label="CURRENT STOCK"
                    value={Number(currentStock ?? 0).toLocaleString()}
                    unit="units"
                    variant={(currentStock ?? 0) < SHORTAGE_THRESHOLD ? "warning" : "default"}
                    subtext={
                        (currentStock ?? 0) === 0
                            ? "OUT OF STOCK"
                            : (currentStock ?? 0) < SHORTAGE_THRESHOLD
                                ? "LOW STOCK: RESTOCK"
                                : "STOCK LEVEL OK"
                    }
                    icon={
                        (currentStock ?? 0) < SHORTAGE_THRESHOLD ? (
                            <AlertCircle className="text-orange-300" />
                        ) : (
                            <FileText className="text-slate-300" />
                        )
                    }
                />
                <StatCard
                    label="SELLING UNIT PRICE"
                    value={formatCurrency(medicine.price)}
                    unit=""
                    subtext="RETAIL PRICE"
                    icon={<DollarSign className="text-slate-300" />}
                />
                <StatCard
                    label="DOSAGE FORM"
                    value={medicine.dosageForm || "N/A"}
                    unit=""
                    subtext="PHYSICAL FORM"
                    icon={<FileText className="text-slate-300" />}
                />
                <StatCard
                    label="EXPIRY RISK"
                    value={Number(expiredStock ?? 0).toLocaleString()}
                    unit="units"
                    variant={expiredStock > 0 ? "danger" : "success"}
                    subtext={expiredStock > 0 ? "DISPOSE EXPIRED STOCK" : "NO EXPIRED STOCK"}
                    icon={<Calendar className={expiredStock > 0 ? "text-red-200" : "text-green-200"} />}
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
                                <p className="text-[10px] font-bold text-slate-400">
                                    {timeframe === "DAILY" ? "30-day" : "12-week"} clinical consumption trend profile
                                </p>
                            </div>
                            <div className="flex bg-slate-100 p-1 rounded-lg text-[9px] font-black tracking-wider">
                                <button
                                    type="button"
                                    onClick={() => setTimeframe("DAILY")}
                                    className={`px-3 py-1 rounded transition-all ${timeframe === "DAILY" ? "bg-white shadow-sm text-slate-800 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                                >
                                    DAILY
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTimeframe("WEEKLY")}
                                    className={`px-3 py-1 rounded transition-all ${timeframe === "WEEKLY" ? "bg-white shadow-sm text-slate-800 font-bold" : "text-slate-400 hover:text-slate-600"}`}
                                >
                                    WEEKLY
                                </button>
                            </div>
                        </div>
                        <div className="h-44 flex items-end justify-between gap-1 px-2 relative">
                            {isUsageLoading ? (
                                <div className="absolute inset-0 flex items-center justify-center bg-white/60">
                                    <span className="text-xs font-bold text-slate-400 animate-pulse">Loading trend records...</span>
                                </div>
                            ) : usageError ? (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-xs font-bold text-red-400">{usageError}</span>
                                </div>
                            ) : usageData.length === 0 ? (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-xs font-bold text-slate-400 italic">No consumption records found.</span>
                                </div>
                            ) : (
                                usageData.map((d, i) => {
                                    const heightPct = maxUsageQty > 0 ? ((d.quantity ?? 0) / maxUsageQty) * 100 : 0;
                                    return (
                                        <div key={i} className="group relative flex-1 flex flex-col items-center h-full justify-end">
                                            {/* Tooltip */}
                                            <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center pointer-events-none z-10">
                                                <div className="bg-slate-800 text-white text-[10px] rounded-lg py-1.5 px-2.5 shadow-lg whitespace-nowrap text-center font-bold">
                                                    <p className="text-[9px] text-slate-300">{d.label}</p>
                                                    <p className="mt-0.5 text-white">Qty: {d.quantity} units</p>
                                                    <p className="text-slate-300">Prescriptions: {d.count}</p>
                                                </div>
                                                <div className="w-1.5 h-1.5 bg-slate-800 rotate-45 -mt-1" />
                                            </div>

                                            {/* Bar */}
                                            <div
                                                className="bg-[#D1DBFF] w-full rounded-t-sm hover:bg-[#061E8A] transition-all duration-200"
                                                style={{ height: `${Math.max(heightPct, 3)}%` }}
                                            />
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Stock Batches breakdown ledger data table sheet section */}
                    {batchesMissingExpiry.length > 0 && (
                        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 shadow-sm animate-in fade-in flex items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-amber-100 text-amber-700 rounded-xl shrink-0 mt-0.5">
                                    <AlertCircle size={18} />
                                </div>
                                <div>
                                    <h4 className="text-xs font-extrabold text-amber-900">Action Required: Missing Expiry Dates</h4>
                                    <p className="text-[11px] font-medium text-amber-800 mt-0.5">
                                        {batchesMissingExpiry.length} stock batch(es) for this medicine do not have an expiry date recorded. Please set an expiry date for inventory safety.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingBatch(batchesMissingExpiry[0])}
                                className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition-all"
                            >
                                Add Expiry Date
                            </button>
                        </div>
                    )}

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <div className="px-8 py-5 border-b border-slate-50 flex justify-between items-center bg-slate-50/20">
                            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider">Inventory Log</h3>
                            <div className="flex gap-4 text-[10px] font-black tracking-wide text-slate-400 uppercase">
                                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600"><Filter size={12} /> Filter</button>
                                <button type="button" className="flex items-center gap-1.5 hover:text-slate-600"><Download size={12} /> Export CSV</button>
                            </div>
                        </div>
                        <table className="w-full text-[11px] text-left">
                            <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 text-[10px]">
                                <tr>
                                    <th className="px-8 py-3.5">Batch No</th>
                                    <th className="px-4 py-3.5">Manufactured</th>
                                    <th className="px-4 py-3.5">Disposal Due Expiry</th>
                                    <th className="px-8 py-3.5 text-right">Batch Balance</th>
                                    <th className="px-6 py-3.5 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                                {sortedStockBatches.length > 0 ? (
                                    sortedStockBatches.map((batch, bi) => {
                                        const batchCode = batch.batchNumber || batch.batchNo || batch.batchCode || `${medicineCode}-B${bi + 1}`;
                                        return (
                                            <BatchRow
                                                key={batch.id || bi}
                                                stockNo={bi + 1}
                                                batchCode={batchCode}
                                                quantity={batch.quantity ?? 0}
                                                manufacturingDate={formatDate(batch.manufacturingDate)}
                                                expiryDate={formatDate(batch.expiryDate)}
                                                rawExpiryDate={batch.expiryDate}
                                                expired={Boolean(batch.expired) || (batch.expiryDate && new Date(batch.expiryDate) < new Date())}
                                                batch={batch}
                                                onEdit={() => setEditingBatch(batch)}
                                                onDelete={() => promptDeleteBatch(batch)}
                                            />
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-8 py-6 text-center text-slate-400 font-semibold italic">
                                            No active stock batches recorded.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* RIGHT SIDEBAR MODULE DATA DESK TRACK (4 COLUMNS) */}
                <div className="col-span-4 space-y-6">

                    {/* Primary Supplier vendor monitoring footprint parameters */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="font-black text-slate-400 text-[10px] uppercase mb-6 tracking-wider">Primary Supplier</h3>
                        <div className="flex items-center gap-4 mb-5">
                            <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100/50"><TrendingUp size={22} className="text-[#061E8A]" /></div>
                            <div>
                                <p className="font-extrabold text-slate-800 text-sm">{medicine.manufacturer || "PharmaCorp Logistics"}</p>
                                <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase">Verified Partner</span>
                            </div>
                        </div>
                        <div className="space-y-2.5 text-[11px] font-bold text-slate-500 mb-5 border-b border-slate-50 pb-4">
                            <div className="flex justify-between"><span>Contract Price</span><span className="font-extrabold text-slate-800">LKR {formatCurrency(medicine.contractPrice)}</span></div>
                        </div>
                    </div>

                    {/* Storage Requirements Container */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                        <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-wider mb-2">Storage Requirements</h3>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-500">Refrigerated (2°C - 8°C)</span>
                                <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${medicine.refrigerated ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                                    {medicine.refrigerated ? "Yes" : "No"}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-500">Controlled Substance</span>
                                <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${medicine.controlled ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                                    {medicine.controlled ? "Yes" : "No"}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-500">Flammable Material</span>
                                <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black tracking-wide ${medicine.flammable ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-50 text-slate-400'}`}>
                                    {medicine.flammable ? "Yes" : "No"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Usage notes summary metadata logs wrapper */}
                    {medicine.howToUse && medicine.howToUse.trim() && (
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="font-black text-slate-400 text-[10px] uppercase mb-4 tracking-wider flex items-center gap-1.5">
                                <Info size={14} /> Clinical Usage Notes
                            </h3>
                            <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs font-medium text-slate-600 leading-relaxed">
                                <div className="flex items-center gap-2 font-bold text-slate-700 mb-2 uppercase tracking-wide text-[9px] text-slate-400">
                                    <User size={12} /> System administration details
                                </div>
                                <p className="text-xs font-semibold leading-relaxed text-slate-600">
                                    {medicine.howToUse}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

            </div>

            {editingBatch && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
                        <div className="flex items-start justify-between gap-4 mb-6">
                            <div>
                                <h3 className="text-lg font-extrabold text-[#061E8A]">Edit Stock Row</h3>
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

                        {!batchForm.expiryDate && (
                            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 flex items-start gap-2.5 shadow-sm">
                                <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                                <div>
                                    <span className="font-extrabold text-amber-950 block">Expiry Date Missing</span>
                                    <span>Please set an expiry date for this batch to ensure safety monitoring and compliance.</span>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleEditBatch} className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Batch No</label>
                                <input className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#061E8A] font-mono" value={editingBatchCode} readOnly />
                            </div>

                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Quantity</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                                    value={batchForm.quantity}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, quantity: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Manufactured</label>
                                <input
                                    type="date"
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                                    value={batchForm.manufacturingDate}
                                    onChange={(e) => setBatchForm((prev) => ({ ...prev, manufacturingDate: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block flex items-center justify-between">
                                    <span>Expiry Date</span>
                                    {!batchForm.expiryDate && <span className="text-amber-600 font-extrabold text-[10px] uppercase">Required</span>}
                                </label>
                                <input
                                    type="date"
                                    className={`w-full rounded-lg border px-4 py-2.5 text-sm outline-none transition-all ${
                                        !batchForm.expiryDate
                                            ? "border-amber-400 bg-amber-50/50 text-amber-950 font-semibold focus:border-amber-600 focus:bg-white"
                                            : "border-slate-200 bg-slate-50 focus:border-[#061E8A] focus:bg-white"
                                    }`}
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
                                    className="px-4 py-2 rounded-lg bg-[#061E8A] text-white text-xs font-bold hover:bg-[#04155f] transition-colors disabled:opacity-60"
                                >
                                    {isSavingBatch ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirm Disposal Modal */}
            <ConfirmDisposalModal
                open={!!deleteBatchTarget}
                title="Dispose Stock Batch"
                message={`Are you sure you want to dispose stock batch ${targetBatchCode}? This action will soft-delete the record and log it in the Disposal Report.`}
                type="medicine"
                onConfirm={async (reason) => {
                    if (!deleteBatchTarget) return;
                    try {
                        const updated = await deleteStock(medicine.id, deleteBatchTarget.id, reason);
                        setRemoteMedicine(updated);
                        Swal.fire({
                            toast: true,
                            position: "top-end",
                            icon: "success",
                            title: `Stock batch disposed successfully.`,
                            showConfirmButton: false,
                            timer: 2000
                        });
                    } catch (deleteError) {
                        setError(deleteError?.response?.data?.message || "Failed to delete stock batch.");
                    } finally {
                        setDeleteBatchTarget(null);
                    }
                }}
                onCancel={() => setDeleteBatchTarget(null)}
            />

            {/* GLOBAL ACTIONS DISPATCH FOOTER SHEET SECTION */}
            {/* Actions Card */}
            <div className="space-y-3 pt-2">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="w-full bg-white hover:bg-slate-50 text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer text-xs"
                >
                    <ArrowLeft size={16} /> Back to Inventory List
                </button>
            </div>
        </div>
    );
}

// Global nested subcomponents configured strictly for premium styling alignment metrics
function StatCard({ label, value, unit, subtext, isAlert, variant, icon }) {
    let cardClass = "bg-white border-slate-100";
    let labelClass = "text-slate-400";
    let valueClass = "text-[#061E8A]";
    let unitClass = "text-slate-400";
    let subtextClass = "text-blue-600";

    const activeVariant = variant || (isAlert ? "danger" : "default");

    if (activeVariant === "danger") {
        cardClass = "bg-red-50/50 border-red-100";
        labelClass = "text-red-400";
        valueClass = "text-red-500";
        unitClass = "text-red-400";
        subtextClass = "bg-red-500 text-white inline-block px-2 py-0.5 rounded";
    } else if (activeVariant === "success") {
        cardClass = "bg-green-50/50 border-green-100";
        labelClass = "text-green-600";
        valueClass = "text-green-700";
        unitClass = "text-green-500";
        subtextClass = "bg-green-600 text-white inline-block px-2 py-0.5 rounded";
    } else if (activeVariant === "warning") {
        cardClass = "bg-orange-50/50 border-orange-100";
        labelClass = "text-orange-600";
        valueClass = "text-orange-700";
        unitClass = "text-orange-500";
        subtextClass = "bg-orange-500 text-white inline-block px-2 py-0.5 rounded";
    }

    return (
        <div className={`p-6 rounded-2xl shadow-sm border transition-all text-left ${cardClass}`}>
            <div className="flex justify-between items-start mb-4">
                <p className={`text-[10px] font-black tracking-wider ${labelClass}`}>{label}</p>
                {icon}
            </div>
            <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black ${valueClass}`}>{value}</span>
                <span className={`text-xs font-bold ${unitClass}`}>{unit}</span>
            </div>
            <p className={`text-[10px] mt-2 font-bold ${subtextClass}`}>{subtext}</p>
        </div>
    );
}

function BatchRow({ stockNo, batchCode, quantity, manufacturingDate, expiryDate, rawExpiryDate, expired, onEdit, onDelete }) {
    const textClass = expired ? "text-red-600 font-extrabold" : "text-slate-500 font-medium";
    const qtyClass = expired ? "text-red-600 font-black" : "text-slate-900 font-black";
    const isMissingExpiry = !rawExpiryDate || expiryDate === "N/A" || expiryDate === "";

    return (
        <tr className={`hover:bg-slate-50/50 transition-colors ${expired ? 'bg-red-50/30' : isMissingExpiry ? 'bg-amber-50/20' : ''}`}>
            <td className="px-8 py-4">
                <div className="text-[#061E8A] font-black font-mono text-xs">{batchCode}</div>
                <div className="text-[10px] text-slate-400 font-bold mt-0.5">Stock #{stockNo}</div>
            </td>
            <td className="px-4 py-4 text-slate-500 font-medium">{manufacturingDate}</td>
            <td className={`px-4 py-4 ${textClass}`}>
                {isMissingExpiry ? (
                    <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex items-center gap-1.5 bg-amber-100/80 text-amber-900 border border-amber-300 px-2.5 py-1 rounded-lg text-[10px] font-black hover:bg-amber-200 transition-all shadow-sm group cursor-pointer"
                        title="Click to set expiry date for this batch"
                    >
                        <AlertCircle size={13} className="text-amber-600 group-hover:scale-110 transition-transform" />
                        <span>Add Expiry Date</span>
                    </button>
                ) : (
                    <>
                        {expiryDate} {expired && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[9px] font-black uppercase tracking-wider">Expired</span>}
                    </>
                )}
            </td>
            <td className={`px-8 py-4 text-right ${qtyClass}`}>{Number(quantity ?? 0).toLocaleString()} Units</td>
            <td className="px-6 py-4 text-center">
                <div className="flex items-center justify-center gap-2">
                    <button
                        type="button"
                        onClick={onEdit}
                        className={`p-1.5 rounded-lg transition-colors ${isMissingExpiry ? 'text-amber-600 bg-amber-100/60 hover:bg-amber-200' : 'text-slate-400 hover:text-orange-500 hover:bg-orange-50'}`}
                        title={isMissingExpiry ? "Add Expiry Date to Batch" : "Edit batch row"}
                    >
                        <PencilLine size={15} />
                    </button>
                    <button
                        type="button"
                        onClick={onDelete}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete batch row"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            </td>
        </tr>
    );
}

function MockTableRow({ stockNo, op, mfg, exp, qty, isOut }) {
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