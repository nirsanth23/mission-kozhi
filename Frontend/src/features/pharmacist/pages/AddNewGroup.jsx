import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";

export default function AddNewGroup() {
  const navigate = useNavigate();
  const { addGroup } = useMedicineGroups();

  const [groupName, setGroupName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [description, setDescription] = useState("");

const handleSubmit = (e) => {
  e.preventDefault();

  if (!groupName || !groupId) {
    alert("Please fill required fields");
    return;
  }

  addGroup({
    name: groupName,
    id: groupId,
    description,
  });

  navigate("/medicine-groups");
};

  return (
    <div>
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          <span className="text-slate-400 font-extrabold">Inventory</span>
          <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
          <Link to="/medicines" className="text-slate-400 hover:opacity-80">
            Medicines
          </Link>
          <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
          Add New Group
        </h1>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-10 max-w-5xl">
        {/* First Row */}
        <div className="grid grid-cols-2 gap-10">
          {/* Medicine Group */}
          <div>
            <label className="text-sm font-semibold text-slate-800">
              Medicine Group <span className="text-red-500">*</span>
            </label>
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="mt-3 w-full rounded-md border border-slate-300 bg-slate-100 px-4 py-3 outline-none focus:border-[#53B4E4]"
            />
          </div>

          {/* Group ID */}
          <div>
            <label className="text-sm font-semibold text-slate-800">
              Group ID <span className="text-red-500">*</span>
            </label>
            <input
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="mt-3 w-full rounded-md border border-slate-300 bg-slate-100 px-4 py-3 outline-none focus:border-[#53B4E4]"
            />
          </div>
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
            className="mt-3 w-full rounded-md border border-slate-300 bg-slate-100 px-4 py-3 outline-none focus:border-[#53B4E4]"
          />
        </div>

        {/* Save Button */}
        <div className="mt-12 flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-[#53B4E4] px-8 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
          >
            Save Details
          </button>
        </div>
      </form>
    </div>
  );
}