import React, { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
    MinusCircle,
    Eye,
    PackagePlus,
    Info,
    Trash2,
    FolderHeart,
    Download,
    Plus,
    Inbox,
    Clock
} from "lucide-react";
import AddExistingMedicineModal from "../components/AddExistingMedicineModal.jsx";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import { useMedicineGroups } from "../context/MedicineGroupContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { usePendingRequests, findPendingRequestForMedicine } from "../utils/pendingRequestsHelper.js";

export default function MedicineGroupDetails() {
    const [openAddExisting, setOpenAddExisting] = useState(false);
    const [addExistingError, setAddExistingError] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const navigate = useNavigate();
    const { groupName } = useParams();
    const { groups, deleteGroup } = useMedicineGroups();
    const { medicines, updateMedicine } = useMedicines();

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

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8">

            {/* BREADCRUMB HEADER NAV */}
            <div className="text-xs font-bold text-slate-400 mb-4 flex items-center gap-2">
                <Link to="/inventory" className="hover:text-slate-600">Inventory</Link>
                <span>/</span>
                <Link to="/medicine-groups" className="hover:text-slate-600">Medicine Groups</Link>
                <span>/</span>
                <span className="text-[#061E8A]">{decodedGroup}</span>
            </div>

            {/* HEADER METRICS PROFILE BLOCK */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">{decodedGroup}</h1>
                        <span className="bg-blue-50 text-blue-700 text-[11px] font-black px-2.5 py-0.5 rounded border border-blue-100">
                            {totalLabel} Associated SKUs
                        </span>
                    </div>
                    <p className="text-slate-500 text-xs font-medium mt-1">
                        Viewing items assigned under the medicine groups.
                    </p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={() => setOpenAddExisting(true)}
                        className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors"
                    >
                        + Add Existing
                    </button>
                    <Link
                        to="/medicines/new"
                        className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-all"
                    >
                        <Plus size={16} /> Add New Medicine
                    </Link>
                </div>
            </div>

            {/* CONTENT SPLIT BLUEPRINT WRAPPER */}
            <div className="grid grid-cols-12 gap-6 items-start">

                {/* LEFT COLUMN: Associated medicines data log sheet table (8 Columns) */}
                <div className="col-span-12 lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/40">
                        <h3 className="text-xs font-extrabold text-[#061E8A] uppercase tracking-wider flex items-center gap-1.5">
                            <FolderHeart size={14} /> Assigned Formulations Matrix
                        </h3>
                    </div>
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                            <tr>
                                <th className="px-6 py-3.5">Medicine Formulation Name</th>
                                <th className="px-4 py-3.5">ID Ref</th>
                                <th className="px-4 py-3.5">Warehouse Balance</th>
                                <th className="px-6 py-3.5 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="py-16 text-center">
                                        <div className="flex flex-col items-center justify-center">
                                            <Inbox size={36} className="text-slate-300 mb-2" />
                                            <p className="text-slate-800 font-bold">Group Empty</p>
                                            <p className="text-slate-400 text-xs font-normal mt-0.5">No formulas are mapped to this profile.</p>
                                        </div>
                                    </td>
                                </tr>
                             ) : (
                                rows.map((r, idx) => (
                                    <GroupMedicineRow 
                                        key={`${r.id}-${idx}`} 
                                        medicine={r} 
                                        onDelete={() => setDeleteTarget({ type: "medicine", id: r.id, name: r.name })}
                                    />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* RIGHT COLUMN: Functional Description and parameters metadata (4 Columns) */}
                <div className="col-span-12 lg:col-span-4 space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#061E8A] uppercase tracking-wider mb-4">
                            <Info size={14} /> Functional Description
                        </div>
                        <p className="text-xs font-medium text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 min-h-[120px]">
                            {selectedGroup.description || "No supplemental clinical description parameters registered for this therapeutic category group profile."}
                        </p>
                    </div>

                    {/* Operational administrative tasks partition */}
                    <div className="space-y-3">
                        <Link
                            to={`/medicine-groups/${selectedGroup.id}/edit`}
                            className="w-full bg-white border border-slate-200 text-slate-700 py-2.5 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                        >
                            Update Group Records
                        </Link>
                        <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: "group", id: selectedGroup.id, name: decodedGroup })}
                            className="w-full bg-red-50 text-red-600 border border-red-100 py-2.5 rounded-xl text-xs font-bold hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                        >
                            <Trash2 size={14} /> Delete Group
                        </button>
                    </div>
                </div>
            </div>

            {/* CONTEXT DISPATCH POPUPS */}
            <ConfirmDeleteModal
                open={!!deleteTarget}
                title={deleteTarget?.type === "group" ? "Delete Medicine Group" : "Remove from Group"}
                message={deleteTarget?.type === "group"
                    ? `Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`
                    : `Remove "${deleteTarget?.name}" from this group? The medicine will remain in the system.`
                }
                onConfirm={async () => {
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

function GroupMedicineRow({ medicine: r, onDelete }) {
    const allPendingRequests = usePendingRequests();
    const pendingReq = useMemo(
        () => findPendingRequestForMedicine(allPendingRequests, r.id, r.name),
        [allPendingRequests, r.id, r.name]
    );

    return (
        <tr className="hover:bg-slate-50/50 transition-colors">
            <td className="px-6 py-4 text-slate-900 font-extrabold text-sm">
                <div className="flex items-center gap-2">
                    <span>{r.name}</span>
                    {pendingReq && (
                        <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-black px-1.5 py-0.5 rounded flex items-center gap-0.5" title="Stock request pending admin approval">
                            <Clock size={10} className="text-amber-600 animate-spin" /> Pending
                        </span>
                    )}
                </div>
            </td>
            <td className="px-4 py-4 text-slate-400 font-mono">{r.sku || `SKU-${r.id}`}</td>
            <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                    <span className="text-slate-800 font-extrabold">{r.stock ?? 0} Qty</span>
                    {r.expiredStock > 0 && (
                        <span className="bg-red-50 text-red-600 border border-red-100 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wide">
                            {r.expiredStock} Quarantined
                        </span>
                    )}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center justify-center gap-3">
                    <Link to={`/medicines/${r.id}`} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Detail">
                        <Eye size={15} />
                    </Link>
                    <Link 
                        to={`/medicines/${r.id}/add-stock`} 
                        className={`p-1.5 rounded-lg transition-colors ${
                            pendingReq 
                                ? "text-amber-600 bg-amber-50 hover:bg-amber-100" 
                                : "text-slate-400 hover:text-green-600 hover:bg-green-50"
                        }`} 
                        title={pendingReq ? `Stock Request Pending Admin Approval (${pendingReq.id})` : "Request Stock Supply from Admin"}
                    >
                        <PackagePlus size={15} />
                    </Link>
                    <button
                        type="button"
                        onClick={onDelete}
                        className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Sever relationship"
                    >
                        <MinusCircle size={15} />
                    </button>
                </div>
            </td>
        </tr>
    );
}