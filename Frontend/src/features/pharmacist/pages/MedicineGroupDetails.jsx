import React, { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ChevronUp, ChevronDown, Trash2, Sparkles } from "lucide-react";

import AddExistingMedicineModal from "../components/AddExistingMedicineModal.jsx";


export default function MedicineGroupDetails() {
const [openAddExisting, setOpenAddExisting] = useState(false);
  const navigate = useNavigate();
  const { groupName } = useParams();

  // decode group name from URL
  const decodedGroup = useMemo(
    () => decodeURIComponent(groupName || ""),
    [groupName]
  );

  // Hardcoded sample rows like figma (later we can connect with MedicineContext)
  const rows = useMemo(
    () => [
      { name: "Augmentin 625 Duo Tablet", count: 22 },
      { name: "Azithral 500 Tablet", count: 8 },
    ],
    []
  );

  const total = rows.length;
  const totalLabel = String(total).padStart(2, "0"); // 02

  const columns = useMemo(
    () => [
      { key: "name", label: "Medicine Name", width: "2.2fr" },
      { key: "count", label: "No of Medicines", width: "1.1fr" },
      { key: "action", label: "Action", width: "1.3fr", align: "center" },
    ],
    []
  );

  const SortIcon = () => (
    <span className="ml-2 inline-flex flex-col leading-none text-slate-500">
      <ChevronUp size={12} className="-mb-[2px]" />
      <ChevronDown size={12} />
    </span>
  );

  console.log("Modal state:", openAddExisting);

  return (
    <div>
      {/* Header / Breadcrumb + Buttons */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <span className="text-slate-400 font-extrabold">Inventory</span>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            <Link to="/medicine-groups" className="text-slate-400 hover:opacity-80">
              Medicine Groups
            </Link>
            <span className="text-slate-400 font-extrabold"> &nbsp;›&nbsp; </span>
            {decodedGroup} <span className="text-slate-900">({totalLabel})</span>
          </h1>

          <p className="mt-2 text-sm text-slate-700">
            Detailed view of a medicine group.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => setOpenAddExisting(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#53B4E4] px-3 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
          >          
            + Add Existing Medicine
          </button>


          <Link
            to="/medicines/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
          >
            + Add New Medicine
          </Link>
        </div>
      </div>

      {/* Table */}
      <div className="mt-10 rounded-2xl bg-white shadow-card">
        {/* Header */}
        <div className="px-10 py-6">
          <div
            className="grid text-sm font-bold text-slate-800"
            style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
          >
            {columns.map((c) => (
              <div
                key={c.key}
                className={c.align === "center" ? "text-center" : ""}
              >
                {c.key === "name" || c.key === "count" ? (
                  <span className="inline-flex items-center">
                    {c.label} <SortIcon />
                  </span>
                ) : (
                  c.label
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Rows */}
        <div className="px-10 pb-6">
          {rows.map((r, idx) => (
            <div
              key={`${r.name}-${idx}`}
              className="grid items-center py-5 text-sm text-slate-700"
              style={{ gridTemplateColumns: columns.map((c) => c.width).join(" ") }}
            >
              <div className="font-medium text-slate-800">{r.name}</div>
              <div>{String(r.count).padStart(2, "0")}</div>

              <div className="flex items-center justify-center gap-2 text-[#E14B4B] font-semibold">
                <Trash2 size={16} />
                <button
                  type="button"
                  onClick={() => alert("Later: Remove from Group")}
                  className="hover:opacity-90"
                >
                  Remove from Group
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delete Group */}
      <div className="mt-10 flex justify-end">
        <button
          type="button"
          onClick={() => {
            const ok = window.confirm("Are you sure you want to delete this group?");
            if (ok) navigate("/medicine-groups");
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#E14B4B] px-8 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
        >
          <Trash2 size={16} />
          Delete Group
        </button>
      </div>

          <AddExistingMedicineModal
            open={openAddExisting}
            onClose={() => setOpenAddExisting(false)}
            groupName={decodedGroup}
          />
      
    </div>
  );
}
