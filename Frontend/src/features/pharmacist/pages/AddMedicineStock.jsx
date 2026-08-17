import React, { useState, useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { Layers, Send, Package, Clock, ShieldAlert, X, Info, AlertCircle } from "lucide-react";
import Swal from "sweetalert2";
import { isValidStockInput, parseValidatedStock } from "../utils/medicineStockValidation.js";
import { usePendingRequests, findPendingRequestForMedicine, notifyRequestsUpdated } from "../utils/pendingRequestsHelper.js";
import { createNotification as createAdminNotification } from "../../admin/services/adminNotificationService.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function AddMedicineStock() {
    const { medicineId } = useParams();
    const navigate = useNavigate();
    const { medicines } = useMedicines();
    const [error, setError] = useState("");

    const medicine = useMemo(
        () => medicines.find((m) => String(m.id) === String(medicineId)),
        [medicines, medicineId]
    );

    const allPendingRequests = usePendingRequests();
    const existingPendingReq = useMemo(
        () => findPendingRequestForMedicine(allPendingRequests, medicine?.id, medicine?.name),
        [allPendingRequests, medicine]
    );

    const [form, setForm] = useState({
        quantity: "",
        priority: "ROUTINE",
        notes: "",
    });

    const update = (key) => (e) => {
        setError("");
        const nextValue = e.target.value;
        if (key === "quantity" && nextValue !== "" && !isValidStockInput(nextValue)) {
            setError("Quantity must be a whole number.");
            return;
        }
        setForm((p) => ({ ...p, [key]: nextValue }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.quantity) {
            setError("Requested quantity is required.");
            return;
        }

        const quantityResult = parseValidatedStock(form.quantity, { fieldLabel: "Quantity" });
        if (!quantityResult.valid) {
            setError(quantityResult.message);
            return;
        }

        try {
            const reqId = `PR-${Math.floor(1000 + Math.random() * 9000)}`;
            const now = new Date();
            const dateStr = now.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + 
                            ", " + now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
            const estimatedUnitCost = 15.00;
            const totalVal = Number((quantityResult.value * estimatedUnitCost).toFixed(2));

            const newRequest = {
                id: reqId,
                priority: form.priority || "ROUTINE",
                department: "Pharmacy",
                requester: "Pharmacist Portal",
                requestedOn: dateStr,
                vendor: medicine.group ? `${medicine.group} Logistics` : "Central Pharma Logistics",
                value: totalVal,
                medicineId: medicine.id,
                medicineName: medicine.name,
                medicineSku: medicine.sku || "",
                requestedQty: quantityResult.value,
                items: [
                    {
                        name: `${medicine.name} (${medicine.sku || `SKU-${medicine.id}`})`,
                        qty: quantityResult.value,
                        unit: "Units",
                        price: estimatedUnitCost
                    }
                ],
                notes: form.notes || "Stock replenishment request from Pharmacist."
            };

            const savedRequestsStr = localStorage.getItem("hms_pending_requests");
            let requestsList = savedRequestsStr ? JSON.parse(savedRequestsStr) : null;
            if (!requestsList || !Array.isArray(requestsList)) {
                requestsList = [
                    newRequest,
                    {
                        id: "PR-9023",
                        priority: "EMERGENCY",
                        department: "Cardiology Unit",
                        requester: "Dr. Anis",
                        requestedOn: "Oct 24, 08:30 AM",
                        vendor: "MedTech Global",
                        value: 12450.00,
                        items: [
                            { name: "Cardiac Monitor XL-500", qty: 2, unit: "Units", price: 4000.00 },
                            { name: "Lead Wire Set (10-pack)", qty: 5, unit: "Packs", price: 690.00 },
                            { name: "ECG Thermal Paper Roll", qty: 20, unit: "Units", price: 50.00 }
                        ]
                    },
                    {
                        id: "PR-9024",
                        priority: "ROUTINE",
                        department: "General Logistics",
                        requester: "Sam Chen",
                        requestedOn: "Oct 24, 09:15 AM",
                        vendor: "Apex Consumables",
                        value: 840.50,
                        items: [
                            { name: "Surgical Gloves (Box of 100)", qty: 10, unit: "Boxes", price: 45.00 },
                            { name: "Disposable Syringes (10ml)", qty: 50, unit: "Units", price: 2.00 },
                            { name: "N95 Face Masks", qty: 200, unit: "Units", price: 1.45 }
                        ]
                    }
                ];
            } else {
                requestsList = [newRequest, ...requestsList];
            }

            localStorage.setItem("hms_pending_requests", JSON.stringify(requestsList));
            notifyRequestsUpdated();

            // Create persistent Admin Notification in database for Admin Portal
            try {
                await createAdminNotification({
                    title: "New Stock Request from Pharmacy",
                    message: `Pharmacist requested ${quantityResult.value} units of "${medicine.name}" (Req #${reqId}).`,
                    type: "STOCK_REQUEST",
                    isRead: false
                });
                window.dispatchEvent(new Event("admin_notifications_updated"));
            } catch (notifErr) {
                console.error("Failed to push admin notification:", notifErr);
            }

            await Swal.fire({
                title: "Stock Request Sent to Admin!",
                html: `Your replenishment request for <b>${quantityResult.value} units</b> of <b>${medicine.name}</b> (Req #${reqId}) has been logged in the <b>Admin Inventory Pending Requests</b> module.`,
                icon: "success",
                confirmButtonColor: "#061E8A",
            });
            navigate(`/medicines/${medicineId}`);
        } catch (err) {
            console.error("Stock request error:", err);
            setError("Failed to submit stock request to administration. Please try again.");
        }
    };

    if (!medicine) {
        return (
            <div className="bg-[#F2F4F7] min-h-screen flex items-center justify-center p-6">
                <div className="bg-white p-10 rounded-2xl shadow-sm text-center border border-slate-100 max-w-sm">
                    <h2 className="text-xl font-extrabold text-[#061E8A]">Medicine Record Not Found</h2>
                    <Link to="/inventory" className="mt-4 inline-block text-xs font-bold text-blue-600 hover:underline">
                        Return to Inventory
                    </Link>
                </div>
            </div>
        );
    }

    const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
    const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800 h-11";

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8">
            <div className="max-w-7xl mx-auto">

                {/* BREADCRUMB NAVIGATION */}
                <Breadcrumbs
                    items={[
                        { label: "Inventory", to: "/inventory" },
                        ...(medicine.group
                            ? [
                                { label: "Medicine Groups", to: "/medicine-groups" },
                                { label: medicine.group, to: `/medicine-groups/${encodeURIComponent(medicine.group)}` },
                            ]
                            : [{ label: "Medicines", to: "/inventory" }]),
                        { label: medicine.name, to: `/medicines/${medicine.id}` },
                        { label: "Request Stock Supply" },
                    ]}
                />

                {/* HEADER TITLES */}
                <div className="mb-6">
                    <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight">Request Stock Supply from Admin</h1>
                    <p className="text-slate-500 text-xs font-medium mt-0.5">Submit a formal stock replenishment request to hospital administration.</p>
                </div>

                {existingPendingReq && (
                    <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs font-medium text-amber-900 flex items-start gap-3 shadow-sm">
                        <Clock className="text-amber-600 shrink-0 mt-0.5" size={18} />
                        <div>
                            <div className="font-extrabold text-amber-900 text-sm flex items-center gap-2">
                                Stock Request Still Pending Admin Approval
                                <span className="bg-amber-200/80 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide">
                                    {existingPendingReq.id}
                                </span>
                            </div>
                            <p className="mt-1 text-amber-800">
                                A stock replenishment request for <span className="font-bold">{existingPendingReq.requestedQty || (existingPendingReq.items && existingPendingReq.items[0]?.qty) || "stock"} units</span> was submitted on <span className="font-bold">{existingPendingReq.requestedOn}</span> and is currently pending review by hospital administration.
                            </p>
                        </div>
                    </div>
                )}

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
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Package size={18} /></div>
                            <h2 className="text-sm font-extrabold text-[#061E8A]">Stock Request Parameters</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={labelCls}>Requested Quantity (Units) <span className="text-red-500">*</span></label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        inputMode="numeric"
                                        value={form.quantity}
                                        onChange={update("quantity")}
                                        placeholder="Enter required units e.g. 500"
                                        className={inputCls}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={labelCls}>Urgency Level / Priority</label>
                                <select
                                    value={form.priority}
                                    onChange={update("priority")}
                                    className={inputCls}
                                >
                                    <option value="ROUTINE">Routine Replenishment</option>
                                    <option value="HIGH">High Priority (Low Stock Warning)</option>
                                    <option value="EMERGENCY">Emergency / Critical Shortage</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className={labelCls}>Request Justification / Notes</label>
                            <textarea
                                rows="3"
                                value={form.notes}
                                onChange={update("notes")}
                                placeholder="Add additional instructions or reasons for administration review..."
                                className={`${inputCls} resize-none`}
                            />
                        </div>

                        {/* ADMINISTRATION PROCESS NOTICE ALERT */}
                        <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-100 flex gap-3 mt-4">
                            <Info size={18} className="text-blue-600 shrink-0 mt-0.5" />
                            <p className="text-[11px] leading-relaxed text-blue-900 font-medium">
                                <span className="font-bold">Administration Process Rule:</span> Pharmacists cannot directly append inventory stock. Once submitted, this request will be reviewed by Hospital Administration for verification, procurement, and stock dispatch.
                            </p>
                        </div>
                    </div>

                    {/* RIGHT CONTAINER SIDEBAR (4 COLUMNS): Target Info Panel */}
                    <div className="col-span-12 lg:col-span-4 space-y-6">

                        {/* Target Product Summary Sheet */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="text-[11px] font-black text-[#061E8A] uppercase tracking-widest mb-4">Target Formula Summary</h3>

                            <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-50">
                                <div className="bg-blue-50 text-[#061E8A] p-2.5 rounded-xl border border-blue-100/50"><Layers size={18} /></div>
                                <div className="truncate">
                                    <p className="text-xs font-black text-slate-800 truncate">{medicine.name}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">ID: {medicine.sku}</p>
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
                                className="w-full bg-[#061E8A] text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 hover:bg-[#04155f] transition-all shadow-lg shadow-blue-900/10 text-xs"
                            >
                                <Send size={16} /> Submit Stock Request to Admin
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate(`/medicines/${medicineId}`)}
                                className="w-full bg-white text-slate-500 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border border-slate-200 hover:bg-slate-50 transition-all text-xs shadow-sm"
                            >
                                <X size={16} /> Discard Request
                            </button>
                        </div>

                    </div>
                </form>

            </div>
        </div>
    );
}