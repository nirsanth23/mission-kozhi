import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { 
  Pencil, 
  ShoppingCart, 
  TrendingUp, 
  Calendar, 
  AlertCircle, 
  FileText, 
  Download, 
  Filter,
  User,
  ExternalLink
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

    return `LKR ${numericValue.toFixed(2)}`;
};

const formatMedicineSummary = (medicine) => {
    const details = [medicine?.dosageForm, medicine?.group, medicine?.strength]
        .filter(Boolean)
        .join(" • ");

    return details || "Medicine details loaded from the backend";
};

export default function MedicineDetails() {
    const { medicineId } = useParams();
    const { medicines, getMedicine } = useMedicines();
    const [remoteMedicine, setRemoteMedicine] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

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
                if (active) {
                    setRemoteMedicine(data);
                }
            } catch (requestError) {
                if (active) {
                    setRemoteMedicine(null);
                    setError(requestError?.response?.status === 404 ? "Medicine not found" : "Unable to load medicine details.");
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        loadMedicine();

        return () => {
            active = false;
        };
    }, [medicineId, getMedicine]);

    const medicine = remoteMedicine ?? cachedMedicine;
    const stockBatches = Array.isArray(medicine?.stockBatches) ? medicine.stockBatches : [];
    const currentStock = medicine?.activeStock ?? medicine?.stock ?? stockBatches.reduce((sum, batch) => sum + (batch.quantity ?? 0), 0);
    const expiredStock = medicine?.expiredStock ?? 0;
    const nextExpiry = stockBatches
        .map((batch) => batch.expiryDate)
        .filter(Boolean)
        .sort((left, right) => new Date(left) - new Date(right))[0];
    const chartValues = stockBatches.length > 0
        ? stockBatches.map((batch) => batch.quantity ?? 0)
        : [40, 60, 35, 90, 65, 80, 100, 45, 75, 60];

    if (isLoading && !medicine) {
        return <div className="p-8 pt-24 text-slate-500">Loading medicine details...</div>;
    }

    if (!medicine) {
        return <div className="p-8 pt-24 text-slate-500">{error || "Medicine not found"}</div>;
    }

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
            {/* TOP HEADER */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#0F2E6B]">{medicine.name}</h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {formatMedicineSummary(medicine)}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link
                        to={`/medicines/${medicine.id}/edit`}
                        className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-sm shadow-sm"
                    >
                        <Pencil size={18} /> Edit Records
                    </Link>
                    <Link
                        to={`/medicines/${medicine.id}/add-stock`}
                        className="flex items-center gap-2 bg-[#F27405] px-4 py-2 rounded-lg font-bold text-white text-sm shadow-sm hover:bg-[#d66604]"
                    >
                        <ShoppingCart size={18} /> Order Supply
                    </Link>
                </div>
            </div>

            {/* QUICK STATS ROW */}
            <div className="grid grid-cols-3 gap-6 mb-8">
                <StatCard 
                    label="CURRENT STOCK" 
                    value={Number(currentStock ?? 0).toLocaleString()} 
                    unit="units" 
                    subtext={`Expired: ${Number(expiredStock ?? 0).toLocaleString()} units`} 
                    icon={<FileText className="text-slate-300" />}
                />
                <StatCard 
                    label="AVAILABLE BATCHES" 
                    value={stockBatches.length.toString()} 
                    unit="batches" 
                    subtext={medicine.lastUpdated ? `Last updated ${medicine.lastUpdated}` : "Synced from backend"} 
                    icon={<Calendar className="text-slate-300" />}
                />
                <StatCard 
                    label="EXPIRY RISK" 
                    value={Number(expiredStock ?? 0).toLocaleString()} 
                    unit="units" 
                    subtext={nextExpiry ? `Next expiry ${formatDate(nextExpiry)}` : "No batch expiry data"} 
                    isAlert 
                    icon={<AlertCircle className="text-red-200" />}
                />
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* LEFT COLUMN */}
                <div className="col-span-8 space-y-6">
                    {/* Batch distribution chart */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="font-extrabold text-slate-800">Batch Distribution</h3>
                                <p className="text-[10px] font-bold text-slate-400">Live stock batches returned by the backend</p>
                            </div>
                            <div className="flex bg-slate-100 p-1 rounded-lg">
                                <button className="px-3 py-1 text-[10px] font-bold bg-white rounded shadow-sm">LIVE</button>
                                <button className="px-3 py-1 text-[10px] font-bold text-slate-500">BACKEND</button>
                            </div>
                        </div>
                        <div className="h-48 flex items-end justify-between gap-2 px-2">
                            {chartValues.map((h, i) => (
                                <div key={i} className="bg-[#D1DBFF] w-full rounded-t-sm hover:bg-[#0F2E6B] transition-colors" style={{ height: `${h}%` }} />
                            ))}
                        </div>
                    </div>

                    {/* Inventory Log Table */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center">
                            <h3 className="font-extrabold text-slate-400 text-[10px] uppercase tracking-wider">Stock Batches</h3>
                            <div className="flex gap-4">
                                <button className="flex items-center gap-2 text-slate-500 text-[10px] font-bold"><Filter size={14}/> Filter</button>
                                <button className="flex items-center gap-2 text-slate-500 text-[10px] font-bold"><Download size={14}/> Export CSV</button>
                            </div>
                        </div>
                        <table className="w-full text-[11px] text-left">
                            <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase">
                                <tr>
                                    <th className="px-8 py-3">Batch ID</th>
                                    <th className="px-4 py-3">Quantity</th>
                                    <th className="px-4 py-3">Manufactured</th>
                                    <th className="px-4 py-3">Expiry</th>
                                    <th className="px-8 py-3 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                                {stockBatches.length > 0 ? (
                                    stockBatches.map((batch) => (
                                        <BatchRow
                                            key={batch.id}
                                            batchId={`#BT-${batch.id}`}
                                            quantity={batch.quantity ?? 0}
                                            manufacturingDate={formatDate(batch.manufacturingDate)}
                                            expiryDate={formatDate(batch.expiryDate)}
                                            expired={Boolean(batch.expired)}
                                        />
                                    ))
                                ) : (
                                    <tr>
                                        <td className="px-8 py-6 text-slate-400" colSpan="5">No stock batches returned by the backend.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        <button className="w-full py-4 text-[10px] font-bold text-blue-600 hover:bg-slate-50 border-t border-slate-50">
                            View Full Batch History ∨
                        </button>
                    </div>
                </div>

                {/* RIGHT COLUMN */}
                <div className="col-span-4 space-y-6">
                    {/* Medicine profile */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="font-extrabold text-slate-400 text-[10px] uppercase mb-6 tracking-wider">Medicine Profile</h3>
                        <div className="flex items-center gap-4 mb-6">
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100"><TrendingUp size={24} className="text-[#0F2E6B]"/></div>
                            <div>
                                <p className="font-extrabold text-slate-800">{medicine.manufacturer || "Manufacturer not set"}</p>
                                <p className="text-[10px] font-bold text-slate-400">Medicine ID: #{medicine.id}</p>
                            </div>
                        </div>
                        <div className="space-y-3 text-[11px] mb-6">
                            <div className="flex justify-between"><span className="text-slate-400 font-bold">Dosage Form</span><span className="font-extrabold">{medicine.dosageForm || "N/A"}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400 font-bold">Strength</span><span className="font-extrabold">{medicine.strength || "N/A"}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400 font-bold">Unit Price</span><span className="font-extrabold">{formatCurrency(medicine.price)}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400 font-bold">Last Updated</span><span className="font-extrabold">{medicine.lastUpdated || "N/A"}</span></div>
                        </div>
                        <Link
                            to={`/medicines/${medicine.id}/edit`}
                            className="w-full bg-[#0F2E6B] text-white py-2.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-2"
                        >
                            <ExternalLink size={14}/> Open Edit View
                        </Link>
                    </div>

                    {/* Usage notes */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <h3 className="font-extrabold text-slate-400 text-[10px] uppercase mb-6 tracking-wider">Usage Notes</h3>
                        <div className="space-y-6">
                            <CompositionItem label="HOW TO USE" value={medicine.howToUse ? "Available" : "Not set"} color="bg-blue-900" />
                            <CompositionItem label="SIDE EFFECTS" value={medicine.sideEffects ? "Available" : "Not set"} color="bg-orange-400" />
                        </div>
                        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs text-slate-600 leading-6">
                            <div className="flex items-center gap-2 font-bold text-slate-700 mb-2">
                                <User size={14} /> Backend record summary
                            </div>
                            <p>{medicine.howToUse || "No usage instructions were returned by the backend for this medicine."}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ label, value, unit, subtext, isAlert, icon }) {
    return (
        <div className={`p-8 rounded-2xl shadow-sm border ${isAlert ? 'bg-red-50 border-red-100' : 'bg-white border-slate-100'}`}>
            <div className="flex justify-between items-start mb-4">
                <p className={`text-[10px] font-black tracking-wider ${isAlert ? 'text-red-400' : 'text-slate-400'}`}>{label}</p>
                {icon}
            </div>
            <div className="flex items-baseline gap-2">
                <span className={`text-4xl font-black ${isAlert ? 'text-red-500' : 'text-[#0F2E6B]'}`}>{value}</span>
                <span className={`text-xs font-bold ${isAlert ? 'text-red-400' : 'text-slate-400'}`}>{unit}</span>
            </div>
            <p className={`text-[10px] mt-2 font-bold ${isAlert ? 'bg-red-500 text-white inline-block px-2 py-0.5 rounded' : 'text-blue-600'}`}>{subtext}</p>
        </div>
    );
}

function BatchRow({ batchId, quantity, manufacturingDate, expiryDate, expired }) {
    return (
        <tr className="hover:bg-slate-50 transition-colors">
            <td className="px-8 py-4 text-slate-400">{batchId}</td>
            <td className="px-4 py-4">{Number(quantity ?? 0).toLocaleString()}</td>
            <td className="px-4 py-4 text-slate-500">{manufacturingDate}</td>
            <td className="px-4 py-4 text-slate-500">{expiryDate}</td>
            <td className="px-8 py-4 text-right">
                <span className={`px-2 py-0.5 rounded text-[9px] ${expired ? 'bg-red-100 text-red-600' : 'bg-green-50 text-green-600'}`}>
                    {expired ? 'EXPIRED' : 'ACTIVE'}
                </span>
            </td>
        </tr>
    );
}

function CompositionItem({ label, value, color }) {
    return (
        <div>
            <div className="flex justify-between text-[9px] font-black mb-2 tracking-wide uppercase">
                <span className="text-slate-700">{label}</span>
                <span className="text-slate-400">{value}</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full ${color}`} style={{ width: '85%' }} />
            </div>
        </div>
    );
}