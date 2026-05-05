import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search, Pencil, Trash2, PackagePlus, Info } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function MedicineDetails() {
    const { medicineId } = useParams();
    const navigate = useNavigate();
    const { medicines, deleteMedicine, deleteStock } = useMedicines();
    const [q, setQ] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);

    const medicine = useMemo(
        () => medicines.find((m) => String(m.id) === String(medicineId)),
        [medicines, medicineId]
    );

    if (!medicine) {
        return (
            <div className="rounded-2xl bg-white shadow-card p-8">
                <h2 className="text-xl font-extrabold text-slate-900">Medicine not found</h2>
                <p className="mt-2 text-sm text-slate-600">The medicine you are trying to view does not exist.</p>
            </div>
        );
    }

    const hasExpired = (medicine.expiredStock ?? 0) > 0;

    const leftStats = [
        { value: medicine.id, label: "Medicine ID" },
        { value: medicine.group || "-", label: "Medicine Group" },
        { value: medicine.price || "-", label: "Price" },
    ];

    const inventoryStats = [
        { value: medicine.stock ?? 0, label: "Total Stock", color: "text-slate-900" },
        { value: medicine.activeStock ?? 0, label: "Active Stock", color: "text-green-600" },
        { value: medicine.expiredStock ?? 0, label: "Expired Stock", color: hasExpired ? "text-red-500" : "text-slate-900" },
    ];

    const detailStats = [
        { value: medicine.manufacturer || "-", label: "Manufacturer" },
        { value: medicine.dosageForm || "-", label: "Dosage Form" },
        { value: medicine.strength || "-", label: "Strength" },
    ];

    const infoBlocks = [
        { title: "How to Use", text: medicine.howToUse || "-" },
        { title: "Side Effects", text: medicine.sideEffects || "-" },
    ];

    const modalTitle = deleteTarget?.type === "medicine"
        ? "Delete Medicine"
        : `Delete Batch ${deleteTarget?.batchIndex}`;

    const modalMessage = deleteTarget?.type === "medicine"
        ? `Are you sure you want to delete "${medicine.name}"? This action cannot be undone.`
        : `Are you sure you want to delete Batch ${deleteTarget?.batchIndex}? This will reduce the total stock accordingly.`;

    const handleConfirm = async () => {
        if (deleteTarget?.type === "medicine") {
            await deleteMedicine(medicine.id);
            navigate("/medicines");
        } else {
            await deleteStock(medicine.id, deleteTarget.batchId);
        }
        setDeleteTarget(null);
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 mb-2">
                            <Link to="/inventory" className="hover:text-slate-600 transition-colors">Inventory</Link>
                            <span>›</span>
                            <Link to="/medicines" className="hover:text-slate-600 transition-colors">Medicines</Link>
                        </div>

                        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                            {medicine.name}
                        </h1>

                        <p className="mt-2 text-sm text-slate-500 font-medium italic">
                            Last Updated on {medicine.lastUpdated || "-"}
                        </p>

                        {hasExpired && (
                            <div className="mt-4 border-l-4 border-red-100 pl-4 py-1">
                                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-red-600">
                                    <Info size={14} /> This medicine has expired batches
                                </span>
                            </div>
                        )}

                        {(medicine.activeStock < 100) && (
                            <div className="mt-4 border-l-4 border-yellow-100 pl-4 py-1">
                                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-yellow-800">
                                    <Info size={14} /> This medicine has low stock
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <Link
                            to={`/medicines/${medicine.id}/add-stock`}
                            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                        >
                            <PackagePlus size={16} />
                            Add Stock
                        </Link>
                        <Link
                            to={`/medicines/${medicine.id}/edit`}
                            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                        >
                            <Pencil size={16} />
                            Edit Details
                        </Link>
                    </div>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-12 gap-6 items-start">
                <section className="col-span-12 xl:col-span-7">
                    <div className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h2 className="text-lg font-extrabold text-slate-900">Medicine</h2>
                        {/* UPDATED: Added responsive grid and min-w-0 to prevent overlap shown in Screenshot 2026-05-01 at 09.23.19.jpg */}
                        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
                            {leftStats.map((s) => (
                                <div key={s.label} className="min-w-0">
                                    <p className="text-2xl font-extrabold text-slate-900 break-words leading-tight">
                                        {s.value}
                                    </p>
                                    <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="col-span-12 xl:col-span-5">
                    <div className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h2 className="text-lg font-extrabold text-slate-900">Inventory in Qty</h2>
                        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
                            {inventoryStats.map((s) => (
                                <div key={s.label} className="min-w-0">
                                    <p className={`text-2xl font-extrabold ${s.color} break-words`}>{s.value}</p>
                                    <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>

            <div className="mt-6 rounded-2xl bg-white shadow-card px-10 py-8">
                <h2 className="text-lg font-extrabold text-slate-900">Medicine Details</h2>
                <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
                    {detailStats.map((s) => (
                        <div key={s.label} className="min-w-0">
                            <p className="text-base font-extrabold text-slate-900 break-words">{s.value}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            {medicine.stockBatches && medicine.stockBatches.length > 0 && (
                <div className="mt-6 rounded-2xl bg-white shadow-card px-10 py-8">
                    <h2 className="text-lg font-extrabold text-slate-900">Stock Batches</h2>
                    <div className="mt-6 overflow-x-auto">
                        <div className="min-w-[600px]">
                            <div className="grid grid-cols-5 text-sm font-bold text-slate-700 border-b border-slate-200 pb-3">
                                <div>Batch</div>
                                <div>Quantity</div>
                                <div>Mfg. Date</div>
                                <div>Expiry Date</div>
                                <div className="text-center">Action</div>
                            </div>

                            {medicine.stockBatches.map((batch, idx) => (
                                <div
                                    key={batch.id}
                                    className={`grid grid-cols-5 items-center text-sm py-4 border-b border-slate-100 ${batch.expired ? "bg-red-50" : ""}`}
                                >
                                    <div className="font-medium text-slate-800">
                                        Batch {idx + 1}
                                        {batch.expired && (
                                            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-600 font-semibold">
                                                Expired
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-slate-700">{batch.quantity}</div>
                                    <div className="text-slate-700">{batch.manufacturingDate || "-"}</div>
                                    <div className={batch.expired ? "text-red-500 font-semibold" : "text-slate-700"}>
                                        {batch.expiryDate || "-"}
                                    </div>

                                    <div className="flex justify-center">
                                        <PharmacistButton
                                            type="button"
                                            onClick={() => setDeleteTarget({ type: "batch", batchId: batch.id, batchIndex: idx + 1 })}
                                            variant="transparent"
                                            size="iconSm"
                                            className="text-[#E14B4B] hover:opacity-80"
                                            title="Delete batch"
                                        >
                                            <Trash2 size={16} />
                                        </PharmacistButton>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="mt-6 space-y-6">
                {infoBlocks.map((b) => (
                    <div key={b.title} className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h3 className="text-lg font-extrabold text-slate-900">{b.title}</h3>
                        <p className="mt-5 text-sm leading-7 text-slate-800 whitespace-pre-line">{b.text}</p>
                    </div>
                ))}
            </div>

            <div className="mt-10 flex justify-end">
                <PharmacistButton
                    type="button"
                    onClick={() => setDeleteTarget({ type: "medicine" })}
                    variant="danger"
                    size="lg"
                    className="flex items-center gap-2 rounded-xl font-bold"
                >
                    <Trash2 size={16} />
                    Delete Medicine
                </PharmacistButton>
            </div>

            <ConfirmDeleteModal
                open={!!deleteTarget}
                title={modalTitle}
                message={modalMessage}
                onConfirm={handleConfirm}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}