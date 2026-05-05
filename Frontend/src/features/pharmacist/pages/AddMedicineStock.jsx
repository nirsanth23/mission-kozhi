import React, { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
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
            setError("Quantity and Expiry Date are required.");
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
            setError("Failed to add stock. Please try again.");
        }
    };

    if (!medicine) {
        return (
            <div className="rounded-2xl bg-white shadow-card p-8">
                <h2 className="text-xl font-extrabold text-slate-900">Medicine not found</h2>
                <Link to="/medicines" className="mt-4 inline-block text-sm text-[#53B4E4] underline">
                    Back to Medicines
                </Link>
            </div>
        );
    }

    const labelCls = "text-sm font-semibold text-slate-800";
    const reqStar = <span className="text-red-500"> *</span>;
    const inputCls = "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4]";

    return (
        <div>
            <h1 className="text-3xl font-extrabold text-slate-900">
                <Link to="/inventory" className="text-slate-400 hover:opacity-80">Inventory</Link>
                <span className="text-slate-400"> &nbsp;›&nbsp; </span>
                <Link to="/medicines" className="text-slate-400 hover:opacity-80">Medicines</Link>
                <span className="text-slate-400"> &nbsp;›&nbsp; </span>
                <Link to={`/medicines/${medicine.id}`} className="text-slate-400 hover:opacity-80">
                    {medicine.name}
                </Link>
                <span className="text-slate-400"> &nbsp;›&nbsp; </span>
                Add Stock
            </h1>

            {/* Medicine summary */}
            <div className="mt-6 rounded-2xl bg-white shadow-card px-8 py-6">
                <div className="grid grid-cols-4 gap-6 text-sm">
                    <div>
                        <p className="font-semibold text-slate-500">Medicine</p>
                        <p className="mt-1 font-extrabold text-slate-900">{medicine.name}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-500">Group</p>
                        <p className="mt-1 font-extrabold text-slate-900">{medicine.group || "-"}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-500">Current Stock</p>
                        <p className="mt-1 font-extrabold text-slate-900">{medicine.stock ?? 0}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-500">Active Stock</p>
                        <p className="mt-1 font-extrabold text-green-600">{medicine.activeStock ?? 0}</p>
                    </div>
                </div>
            </div>

            {error && (
                <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            <form onSubmit={onSubmit} className="mt-8">
                <div className="grid grid-cols-12 gap-10">

                    {/* Quantity */}
                    <div className="col-span-12 xl:col-span-4">
                        <label className={labelCls}>Quantity{reqStar}</label>
                        <div className="mt-3">
                            <input
                                type="number"
                                min="1"
                                step="1"
                                inputMode="numeric"
                                value={form.quantity}
                                onChange={update("quantity")}
                                className={inputCls}
                                placeholder="Enter quantity"
                            />
                        </div>
                    </div>

                    {/* Manufacturing Date */}
                    <div className="col-span-12 xl:col-span-4">
                        <label className={labelCls}>Manufacturing Date</label>
                        <div className="mt-3">
                            <input
                                type="date"
                                value={form.manufacturingDate}
                                onChange={update("manufacturingDate")}
                                className={inputCls}
                            />
                        </div>
                    </div>

                    {/* Expiry Date */}
                    <div className="col-span-12 xl:col-span-4">
                        <label className={labelCls}>Expiry Date{reqStar}</label>
                        <div className="mt-3">
                            <input
                                type="date"
                                value={form.expiryDate}
                                onChange={update("expiryDate")}
                                className={inputCls}
                            />
                        </div>
                    </div>
                </div>

                <div className="mt-10 flex justify-end gap-4">
                    <Link
                        to={`/medicines/${medicineId}`}
                        className="rounded-xl border border-slate-300 px-8 py-3 text-sm font-semibold text-slate-700 hover:opacity-80"
                    >
                        Cancel
                    </Link>
                    <PharmacistButton
                        type="submit"
                        variant="primary"
                        size="lg"
                    >
                        Add Stock
                    </PharmacistButton>
                </div>
            </form>
        </div>
    );
}