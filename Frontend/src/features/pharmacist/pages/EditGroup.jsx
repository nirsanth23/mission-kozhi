import React, { useState, useMemo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import PharmacistButton from "../components/PharmacistButton.jsx";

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

    // Show a safe fallback while context data is still loading from API.
    if (!group) {
        return <div className="p-10 text-slate-500">Loading...</div>;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!groupName.trim()) {
            alert("Please fill required fields");
            return;
        }
        try {
            await updateGroup(group.id, {
                groupName: groupName.trim(),
                description: description.trim(),
            });
            navigate("/medicine-groups");
        } catch (error) {
            console.error(error);
            alert("Failed to update medicine group.");
        }
    };

    return (
        <div>
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold text-slate-900">
                    <Link to="/inventory" className="text-slate-400 font-extrabold hover:opacity-80">Inventory</Link>
                    <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
                    <Link to="/medicine-groups" className="text-slate-400 hover:opacity-80">
                        Medicine Groups
                    </Link>
                    <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
                    Edit Group
                </h1>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-10 max-w-5xl">
                {/* Group Name */}
                <div>
                    <label className="text-sm font-semibold text-slate-800">
                        Medicine Group <span className="text-red-500">*</span>
                    </label>
                    <input
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        className="mt-3 w-full rounded-md border border-slate-300 bg-slate-100 px-4 py-3 outline-none focus:border-[#0F2E6B]"
                    />
                </div>

                {/* Description */}
                <div className="mt-10">
                    <label className="text-sm font-semibold text-slate-800">
                        Group Description
                    </label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="6"
                        className="mt-3 w-full rounded-md border border-slate-300 bg-slate-100 px-4 py-3 outline-none focus:border-[#0F2E6B]"
                    />
                </div>

                {/* Buttons */}
                <div className="mt-12 flex justify-end gap-4">
                    <Link
                        to="/medicine-groups"
                        className="rounded-xl border border-slate-300 px-8 py-3 text-sm font-semibold text-slate-600 hover:opacity-80"
                    >
                        Cancel
                    </Link>
                    <PharmacistButton
                        type="submit"
                        variant="primary"
                        size="lg"
                    >
                        Save Changes
                    </PharmacistButton>
                </div>
            </form>
        </div>
    );
}