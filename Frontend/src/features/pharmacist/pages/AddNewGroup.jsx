import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import PharmacistButton from "../components/PharmacistButton.jsx";

export default function AddNewGroup() {
  const navigate = useNavigate();
  const { createGroup } = useMedicineGroups();

  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");

const handleSubmit = async (e) => {
  e.preventDefault();

  // Block empty submissions so the group list stays meaningful for medicine mapping.
  if (!groupName.trim()) {
    alert("Please fill required fields");
    return;
  }

  const data = {
    groupName: groupName.trim(),
    description: description.trim(),
  };

  try {
    await createGroup(data);

    navigate("/medicine-groups");
  } catch (error) {
    console.error(error);
    alert("Failed to save medicine group");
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
            Medicines Groups
          </Link>
          <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
          Add New Group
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

        {/* Save Button */}
        <div className="mt-12 flex justify-end">
          <PharmacistButton
            type="submit"
            variant="primary"
            size="lg"
          >
            Save Details
          </PharmacistButton>
        </div>
      </form>
    </div>
  );
}