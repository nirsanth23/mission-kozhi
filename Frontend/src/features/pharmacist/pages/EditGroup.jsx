import React, { useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import { FolderPlus, Save, X } from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import customSwal from "../../../utils/customSwal.js";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function EditGroup() {
    const navigate = useNavigate();
    const { groupId } = useParams();
    const { groups, updateGroup } = useMedicineGroups();

    const group = useMemo(
        () => groups.find((g) => String(g.id) === String(groupId)),
        [groups, groupId]
    );

    const [groupName, setGroupName] = useState(group?.groupName || "");
    const [description, setDescription] = useState(group?.description || "");

    if (!group) {
        return <div className="p-10 text-slate-500 italic">Loading configuration metrics...</div>;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!groupName.trim()) {
            customSwal.error("Validation Error", "Please satisfy all mandatory definition fields.");
            return;
        }
        try {
            await updateGroup(group.id, {
                groupName: groupName.trim(),
                description: description.trim(),
            });
            await customSwal.success("Group Updated", "Medicine group updated successfully.");
            navigate("/medicine-groups");
        } catch (error) {
            console.error(error);
            customSwal.error("Update Failed", "Failed to update medicine group.");
        }
    };

    const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";
    const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

    return (
        <div className="bg-[#F2F4F7] min-h-screen p-8">
            
            {/* BREADCRUMB HEADER NAV */}
            <div className="max-w-3xl mx-auto">
                <Breadcrumbs
                    items={[
                        { label: "Inventory", to: "/inventory" },
                        { label: "Medicine Groups", to: "/medicine-groups" },
                        { label: group.groupName, to: `/medicine-groups/${encodeURIComponent(group.groupName)}` },
                        { label: "Amend Group" },
                    ]}
                />
            </div>

            {/* AMENDMENT HEADER ACTIONS SECTION */}
            <div className="max-w-3xl mx-auto flex justify-between items-start mb-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight">Amend Group Record</h1>
                    <p className="text-slate-500 text-xs font-medium">Update category criteria and classification rules for {group.groupName}.</p>
                </div>
            </div>

            {/* CENTRAL INPUT PROFILE FORM SHEET */}
            <form onSubmit={handleSubmit} className="max-w-3xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-100 space-y-6">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><FolderPlus size={18}/></div>
                    <h2 className="text-sm font-extrabold text-[#061E8A]">Category Architecture Parameters</h2>
                </div>

                {/* Group Name input cell */}
                <div>
                    <label className={labelCls}>
                        Therapeutic Group Name <span className="text-red-500">*</span>
                    </label>
                    <input
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="e.g. Analgesics, Cardiovascular Agents"
                        className={inputCls}
                    />
                </div>

                {/* Description textarea box */}
                <div>
                    <label className={labelCls}>
                        Detailed Classification Scope
                    </label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="5"
                        placeholder="Define indications, formulation matching rules, or storage boundaries concerning this therapeutic cluster segment..."
                        className={inputCls + " resize-none text-xs leading-relaxed"}
                    />
                </div>

                {/* FORM CONTROLS FOOTER ROW */}
                <div className="pt-4 border-t border-slate-50 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="px-5 py-2.5 bg-white border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all flex items-center gap-1.5"
                    >
                        <X size={14}/> Discard
                    </button>
                    <button
                        type="submit"
                        className="px-6 py-2.5 bg-[#061E8A] text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-900/10 hover:bg-[#04155f] transition-all flex items-center gap-1.5"
                    >
                        <Save size={14}/> Commit Updates
                    </button>
                </div>
            </form>
        </div>
    );
}
