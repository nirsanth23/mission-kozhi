import React, { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ChevronUp, ChevronDown, Trash2, Eye, PackagePlus } from "lucide-react";
import AddExistingMedicineModal from "../components/AddExistingMedicineModal.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import { useMedicineGroups } from "../context/MedicineGroupContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function MedicineGroupDetails() {
    const [openAddExisting, setOpenAddExisting] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);   // { type: 'group'|'medicine', id, name }
    const navigate = useNavigate();
    const { groupName } = useParams();
    const { groups, deleteGroup } = useMedicineGroups();
    const { medicines, deleteMedicine } = useMedicines();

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
        return <div className="p-10 text-slate-500">Loading group details...</div>;
    }

    const groupDescription = selectedGroup?.description || "No description available.";
    const totalLabel = String(rows.length).padStart(2, "0");

    const columns = [
        { key: "name",   label: "Medicine Name", width: "2fr"   },
        { key: "stock",  label: "Stock in Qty",  width: "1.2fr" },
        { key: "price",  label: "Price",         width: "1fr"   },
        { key: "action", label: "Action",        width: "1.5fr", align: "center" },
    ];

    const SortIcon = () => (
        <span className="ml-2 inline-flex flex-col leading-none text-slate-500">
      <ChevronUp size={12} className="-mb-[2px]" />
      <ChevronDown size={12} />
    </span>
    );

    return (
        <div>
            {/* Header */}
            <div className="flex items-start justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">
                        <Link to="/inventory" className="text-slate-400 font-extrabold hover:opacity-80">Inventory</Link>
                        <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
                        <Link to="/medicine-groups" className="text-slate-400 hover:opacity-80">Medicine Groups</Link>
                        <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
                        {decodedGroup} <span className="text-slate-900">({totalLabel})</span>
                    </h1>

                    <div className="mt-4 max-w-3xl rounded-xl bg-slate-50 border border-slate-200 px-5 py-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Description</p>
                        <p className="text-sm text-slate-700 leading-relaxed">{groupDescription}</p>
                    </div>
                </div>

                <Link
                    to="/medicines/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
                >
                    + Add New Medicine
                </Link>
            </div>

            {/* Table */}
            <div className="mt-10 rounded-2xl bg-white shadow-card">
                <div className="px-10 py-6">
                    <div
                        className="grid text-sm font-bold text-slate-800"
                        style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
                    >
                        {columns.map((c) => (
                            <div key={c.key} className={c.align === "center" ? "text-center" : ""}>
                                {c.key === "name" || c.key === "stock" ? (
                                    <span className="inline-flex items-center">{c.label} <SortIcon /></span>
                                ) : c.label}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="px-10 pb-6">
                    {rows.length === 0 && (
                        <div className="py-8 text-sm text-slate-500">No medicines in this group yet.</div>
                    )}
                    {rows.map((r, idx) => (
                        <div
                            key={`${r.id}-${idx}`}
                            className="grid items-center py-5 text-sm text-slate-700 border-t border-slate-100"
                            style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
                        >
                            <div className="font-medium text-slate-800">
                                {r.name}
                                {r.expiredStock > 0 && (
                                    <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-600 font-semibold">
                    {r.expiredStock} expired
                  </span>
                                )}
                            </div>
                            <div>{r.stock ?? 0}</div>
                            <div>{r.price || "-"}</div>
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
                                    className="text-[#E14B4B] hover:opacity-80"
                                    title="Delete"
                                >
                                    <Trash2 size={17} />
                                </PharmacistButton>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Delete Group */}
            <div className="mt-10 flex justify-end">
                <PharmacistButton
                    type="button"
                    onClick={() => setDeleteTarget({ type: "group", id: selectedGroup.id, name: decodedGroup })}
                    variant="danger"
                    size="lg"
                >
                    <Trash2 size={16} />
                    Delete Group
                </PharmacistButton>
            </div>

            {/* Confirm Delete Modal */}
            <ConfirmDeleteModal
                open={!!deleteTarget}
                title={deleteTarget?.type === "group" ? "Delete Medicine Group" : "Delete Medicine"}
                message={
                    deleteTarget?.type === "group"
                        ? `Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`
                        : `Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`
                }
                onConfirm={async () => {
                    if (deleteTarget?.type === "group") {
                        await deleteGroup(deleteTarget.id);
                        navigate("/medicine-groups");
                    } else {
                        await deleteMedicine(deleteTarget.id);
                    }
                    setDeleteTarget(null);
                }}
                onCancel={() => setDeleteTarget(null)}
            />

            <AddExistingMedicineModal
                open={openAddExisting}
                onClose={() => setOpenAddExisting(false)}
                groupName={decodedGroup}
            />
        </div>
    );
}