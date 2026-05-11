import React, { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { 
  MinusCircle, 
  Eye, 
  PackagePlus, 
  Info,
  Trash2
} from "lucide-react";
import AddExistingMedicineModal from "../components/AddExistingMedicineModal.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import { useMedicineGroups } from "../context/MedicineGroupContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function MedicineGroupDetails() {
    const [openAddExisting, setOpenAddExisting] = useState(false);
    const [addExistingError, setAddExistingError] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const navigate = useNavigate();
    const { groupName } = useParams();
    const { groups, deleteGroup } = useMedicineGroups();
    const { medicines, deleteMedicine, updateMedicine } = useMedicines();

    // The group name from the URL might have special characters (like %20 for spaces), so we decode it before matching.
    const decodedGroup = useMemo(() => decodeURIComponent(groupName || ""), [groupName]);


    const selectedGroup = useMemo(
        () => groups.find((g) => (g.groupName || g.name) === decodedGroup),
        [groups, decodedGroup]
    );

    const rows = useMemo(
        () => medicines.filter((m) => m.group === decodedGroup),
        [medicines, decodedGroup]
    );

    if (!selectedGroup) {
        return <div className="p-10 text-slate-500 italic">Loading group details...</div>;
    }

    const totalLabel = String(rows.length).padStart(2, "0");

    // Check if the medicine the user typed actually exists before we try to add it to the group.
    const handleAddExistingMedicine = async (query, groupNameValue) => {
        const normalizedQuery = String(query || "").trim();
        if (!normalizedQuery) {
            setAddExistingError("Enter a medicine name or ID.");
            return false;
        }

        const matchedMedicine = medicines.find((medicine) => {
            const medicineId = String(medicine.id ?? "");
            const medicineName = String(medicine.name ?? "").trim().toLowerCase();
            return medicineId === normalizedQuery || medicineName === normalizedQuery.toLowerCase();
        });

        if (!matchedMedicine) {
            setAddExistingError(`No medicine found for "${normalizedQuery}".`);
            return false;
        }

        setAddExistingError("");
        await updateMedicine(matchedMedicine.id, { ...matchedMedicine, group: groupNameValue });
        setOpenAddExisting(false);
        return true;
    };

    const columns = [
        { key: "name",   label: "Medicine Name", width: "2fr" },
        { key: "id",     label: "Medicine ID",   width: "1.2fr" },
        { key: "stock",  label: "Stock in Qty",  width: "1fr" },
        { key: "action", label: "Action",        width: "1.4fr", align: "center" },
    ];

    return (
        <div className="space-y-6">
            {/* Header with breadcrumb, group summary, and add-medicine actions. */}
            <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-400 mb-2">
                            <Link to="/inventory" className="hover:text-slate-600 transition-colors">Inventory</Link>
                            <span>›</span>
                            <Link to="/medicine-groups" className="hover:text-slate-600 transition-colors">Medicine Groups</Link>
                        </div>
                        
                        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
                            {decodedGroup} <span className="text-slate-900">({totalLabel})</span>
                        </h1>

                        {/* Optional description appears only when group metadata includes it. */}
                        {selectedGroup.description && (
                            <div className="mt-4 border-l-4 border-slate-100 pl-4 py-1">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                                    <Info size={12} /> Description
                                </p>
                                <p className="text-sm leading-relaxed text-slate-600 max-w-3xl">
                                    {selectedGroup.description}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <PharmacistButton
                            variant="outline"
                            onClick={() => setOpenAddExisting(true)}
                            className="w-full sm:w-auto border-slate-200 text-slate-700 font-semibold"
                        >
                            + Add Existing Medicine
                        </PharmacistButton>
                        <Link
                            to="/medicines/new"
                            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0F2E6B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                        >
                            + Add New Medicine
                        </Link>
                    </div>
                </div>
            </div>

            {/* Medicines currently assigned to this group. */}
            <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
                <div className="px-10 py-6">
                    <div
                        className="grid text-sm font-bold text-slate-800"
                        style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
                    >
                        {columns.map((c) => (
                            <div key={c.key} className={c.align === "center" ? "text-center" : ""}>
                                {c.label}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="px-10 pb-6">
                    {rows.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-500">No medicines in this group.</p>
                    ) : (
                        rows.map((r, idx) => (
                            <div
                                key={`${r.id}-${idx}`}
                                className="grid items-center py-5 text-sm text-slate-700 border-t border-slate-100"
                                style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
                            >
                                <div className="text-slate-800">{r.name}</div>
                                <div className="text-slate-500">{r.id}</div>
                                <div className="text-slate-700">
                                    {r.stock ?? 0}
                                    {r.expiredStock > 0 && (
                                        <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-600 font-semibold">
                                            {r.expiredStock} expired
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center justify-center gap-4">
                                    <Link to={`/medicines/${r.id}`} className="text-[#1E40AF] hover:opacity-80" title="View">
                                        <Eye size={17} />
                                    </Link>
                                    <Link to={`/medicines/${r.id}/add-stock`} className="text-[#10B981] hover:opacity-80" title="Add Stock">
                                        <PackagePlus size={17} />
                                    </Link>
                                    <PharmacistButton
                                        type="button"
                                        onClick={() => setDeleteTarget({ type: "medicine", id: r.id, name: r.name })}
                                        variant="transparent"
                                        size="iconSm"
                                        className="text-amber-500 hover:text-amber-600 transition-colors"
                                        title="Remove from group"
                                    >
                                        <MinusCircle size={16} />
                                    </PharmacistButton>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Group-level destructive action is separated from row actions for clarity. */}
            <div className="flex justify-end pt-4">
                <PharmacistButton
                    type="button"
                    onClick={() => setDeleteTarget({ type: "group", id: selectedGroup.id, name: decodedGroup })}
                    variant="danger"
                    size="lg"
                    className="flex items-center gap-2 rounded-xl font-bold"
                >
                    <Trash2 size={16} />
                    Delete Group
                </PharmacistButton>
            </div>

            <ConfirmDeleteModal
                open={!!deleteTarget}
                title={deleteTarget?.type === "group" ? "Delete Medicine Group" : "Remove from Group"}
                message={deleteTarget?.type === "group" 
                    ? `Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`
                    : `Remove "${deleteTarget?.name}" from this group? The medicine will remain in the system.`
                }
                onConfirm={async () => {
                    // We only want to remove the medicine from the group here, not delete the medicine entirely from the system.
                    if (deleteTarget?.type === "group") {
                        await deleteGroup(deleteTarget.id);
                        navigate("/medicine-groups");
                    } else {
                        await updateMedicine(deleteTarget.id, { ...medicines.find(m => m.id === deleteTarget.id), group: null });
                    }
                    setDeleteTarget(null);
                }}
                onCancel={() => setDeleteTarget(null)}
            />

            <AddExistingMedicineModal
                open={openAddExisting}
                onClose={() => {
                    setOpenAddExisting(false);
                    setAddExistingError("");
                }}
                onAdd={handleAddExistingMedicine}
                error={addExistingError}
                groupName={decodedGroup}
                medicines={medicines}
            />
        </div>
    );
}