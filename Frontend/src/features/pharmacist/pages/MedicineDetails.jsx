import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search, Pencil, Trash2, PackagePlus } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function MedicineDetails() {
    const { medicineId } = useParams();
    const navigate = useNavigate();
    const { medicines, deleteMedicine, deleteStock } = useMedicines();
    const [q, setQ] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    // deleteTarget shape:
    //   { type: "medicine" }
    //   { type: "batch", batchId, batchIndex }

    const medicine = useMemo(
        () => medicines.find((m) => String(m.id) === String(medicineId)),
        [medicines, medicineId]
    );

    if (!medicine) {
        return (
            <div className="rounded-2xl bg-white shadow-card p-8">
                <h2 className="text-xl font-extrabold text-slate-900">Medicine not found</h2>
                <p className="mt-2 text-sm text-slate-600">The medicine you are trying to view does not exist.</p>
                <Link to="/medicines" className="mt-6 inline-flex rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90">
                    Back to Medicines
                </Link>
            </div>
        );
    }

    const hasExpired = (medicine.expiredStock ?? 0) > 0;

    const leftStats = [
        { value: medicine.id,           label: "Medicine ID"    },
        { value: medicine.group || "-", label: "Medicine Group" },
        { value: medicine.price || "-", label: "Price"          },
    ];

    const inventoryStats = [
        { value: medicine.stock        ?? 0, label: "Total Stock",   color: "text-slate-900"                               },
        { value: medicine.activeStock  ?? 0, label: "Active Stock",  color: "text-green-600"                               },
        { value: medicine.expiredStock ?? 0, label: "Expired Stock", color: hasExpired ? "text-red-500" : "text-slate-900" },
    ];

    const detailStats = [
        { value: medicine.manufacturer || "-", label: "Manufacturer" },
        { value: medicine.dosageForm   || "-", label: "Dosage Form"  },
        { value: medicine.strength     || "-", label: "Strength"     },
    ];

    const infoBlocks = [
        { title: "How to Use",   text: medicine.howToUse    || "-" },
        { title: "Side Effects", text: medicine.sideEffects || "-" },
    ];

    // Confirm modal props derived from deleteTarget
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
        <div>
            {/* Header */}
            <div className="flex items-start justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">
                        <Link to="/inventory" className="text-slate-400 hover:opacity-80">Inventory</Link>
                        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
                        <Link to="/medicines" className="text-slate-400 hover:opacity-80">Medicines</Link>
                        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
                        {medicine.name}
                    </h1>
                    <p className="mt-2 text-sm text-slate-700">Last Updated on {medicine.lastUpdated || "-"}</p>
                    {hasExpired && (
                        <span className="mt-2 inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-600">
                            ⚠ This medicine has expired batches
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        to={`/medicines/${medicine.id}/add-stock`}
                        className="flex items-center gap-2 rounded-xl bg-[#10B981] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
                    >
                        <PackagePlus size={16} />
                        Add Stock
                    </Link>
                    <Link
                        to={`/medicines/${medicine.id}/edit`}
                        className="flex items-center gap-2 rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
                    >
                        <Pencil size={16} />
                        Edit Details
                    </Link>
                </div>
            </div>

            {/* Search */}
            <div className="mt-6">
                <div className="relative w-[340px]">
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search in Medicine Details"
                        className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
                    />
                    <Search size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700" />
                </div>
            </div>

            {/* Top Cards */}
            <div className="mt-8 grid grid-cols-12 gap-6 items-start">
                <section className="col-span-12 xl:col-span-7">
                    <div className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h2 className="text-lg font-extrabold text-slate-900">Medicine</h2>
                        <div className="mt-8 grid grid-cols-3 gap-8">
                            {leftStats.map((s) => (
                                <div key={s.label}>
                                    <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
                                    <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="col-span-12 xl:col-span-5">
                    <div className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h2 className="text-lg font-extrabold text-slate-900">Inventory in Qty</h2>
                        <div className="mt-8 grid grid-cols-3 gap-8">
                            {inventoryStats.map((s) => (
                                <div key={s.label}>
                                    <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
                                    <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>

            {/* Medicine Details */}
            <div className="mt-6 rounded-2xl bg-white shadow-card px-10 py-8">
                <h2 className="text-lg font-extrabold text-slate-900">Medicine Details</h2>
                <div className="mt-8 grid grid-cols-3 gap-8">
                    {detailStats.map((s) => (
                        <div key={s.label}>
                            <p className="text-base font-extrabold text-slate-900">{s.value}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Stock Batches */}
            {medicine.stockBatches && medicine.stockBatches.length > 0 && (
                <div className="mt-6 rounded-2xl bg-white shadow-card px-10 py-8">
                    <h2 className="text-lg font-extrabold text-slate-900">Stock Batches</h2>
                    <div className="mt-6">
                        {/* Table header — 5 columns now */}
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

                                {/* Delete batch button */}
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
            )}

            {/* How to use + Side effects */}
            <div className="mt-6 space-y-6">
                {infoBlocks.map((b) => (
                    <div key={b.title} className="rounded-2xl bg-white shadow-card px-10 py-8">
                        <h3 className="text-lg font-extrabold text-slate-900">{b.title}</h3>
                        <p className="mt-5 text-sm leading-7 text-slate-800">{b.text}</p>
                    </div>
                ))}
            </div>

            {/* Delete Medicine */}
            <div className="mt-10 flex justify-end">
                <PharmacistButton
                    type="button"
                    onClick={() => setDeleteTarget({ type: "medicine" })}
                    variant="danger"
                >
                    <Trash2 size={16} />
                    Delete Medicine
                </PharmacistButton>
            </div>

            {/* Shared confirm modal for both batch and medicine delete */}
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