import React, { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Search, Pencil, Trash2 } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";

export default function MedicineDetails() {
  const { medicineId } = useParams();
  const navigate = useNavigate();
const { medicines, deleteMedicine } = useMedicines();
  const [q, setQ] = useState("");

  const medicine = useMemo(() => {
    return medicines.find((m) => String(m.id) === String(medicineId));
  }, [medicines, medicineId]);

  // If not found (wrong URL / deleted item)
  if (!medicine) {
    return (
      <div className="rounded-2xl bg-white shadow-card p-8">
        <h2 className="text-xl font-extrabold text-slate-900">Medicine not found</h2>
        <p className="mt-2 text-sm text-slate-600">
          The medicine you are trying to view does not exist.
        </p>
        <Link
          to="/medicines"
          className="mt-6 inline-flex rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
        >
          Back to Medicines
        </Link>
      </div>
    );
  }

  // Keep same structure style (arrays + map)
  const leftStats = [
    { value: medicine.id, label: "Medicine ID" },
    { value: medicine.group || "-", label: "Medicine Group", big: true },
    { value: medicine.price || "-", label: "Price", right: true },
  ];

  // These 3 are not in Add form yet, so show "-" for now
  const rightStats = [
    { value: medicine.lastSupply ?? "-", label: "Last Supply" },
    { value: medicine.salesInLastStock ?? "-", label: "Sales in Last Stock" },
    { value: medicine.stock ?? "-", label: "Stock Left" }, // use stock as stock left for now
  ];

  const infoBlocks = [
    { title: "How to use", text: medicine.howToUse || "-" },
    { title: "Side Effects", text: medicine.sideEffects || "-" },
  ];

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            <span className="text-slate-400">Inventory</span>
            <span className="text-slate-400"> &nbsp;›&nbsp; </span>
            <Link to="/medicines" className="text-slate-400 hover:opacity-80">
              Medicines
            </Link>
            <span className="text-slate-400"> &nbsp;›&nbsp; </span>
            {medicine.name}
          </h1>

          <p className="mt-2 text-sm text-slate-700">
            Last Updated on {medicine.lastUpdated || "14 January 2025"}
          </p>
        </div>

        <Link
          to={`/medicines/${medicine.id}/edit`}
          className="flex items-center gap-2 rounded-xl bg-[#53B4E4] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
        >
          <Pencil size={16} />
          Edit Details
        </Link>

      </div>

      {/* Search */}
      <div className="mt-6">
        <div className="relative w-[340px]">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in Medicine Details"
            className="w-full rounded-lg border border-slate-300 bg-[#F1F5F9] px-4 py-3 pr-12 text-sm outline-none focus:border-[#53B4E4]"
          />
          <Search
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
          />
        </div>
      </div>

      {/* Top Cards */}
      <div className="mt-8 grid grid-cols-12 gap-6 items-start">
        {/* Medicine card */}
        <section className="col-span-12 xl:col-span-7">
          <div className="rounded-2xl bg-white shadow-card px-10 py-8">
            <h2 className="text-lg font-extrabold text-slate-900">Medicine</h2>

            <div className="mt-10 grid grid-cols-3 gap-10 items-end">
              {leftStats.map((s) => (
                <div key={s.label} className={s.right ? "text-right" : ""}>
                  <p className={["font-extrabold text-slate-900", "text-2xl"].join(" ")}>
                    {s.value}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Inventory in Qty card */}
        <section className="col-span-12 xl:col-span-5">
          <div className="rounded-2xl bg-white shadow-card px-10 py-8">
            <h2 className="text-lg font-extrabold text-slate-900">Inventory in Qty</h2>

            <div className="mt-10 grid grid-cols-3 gap-10 items-end">
              {rightStats.map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
                  <p className="mt-2 text-sm font-semibold text-slate-700">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* How to use + Side effects */}
      <div className="mt-6 space-y-6">
        {infoBlocks.map((b) => (
          <div key={b.title} className="rounded-2xl bg-white shadow-card px-10 py-8">
            <h3 className="text-lg font-extrabold text-slate-900">{b.title}</h3>
            <p className="mt-5 text-sm leading-7 text-slate-800">{b.text}</p>
          </div>
        ))}
      </div>

      {/* Delete */}
      <div className="mt-10 flex justify-end">
      <button
        type="button"
        onClick={() => {
          const confirmDelete = window.confirm(
            "Are you sure you want to delete this medicine?"
          );

          if (confirmDelete) {
            deleteMedicine(medicine.id);
            navigate("/medicines");
          }
        }}
        className="flex items-center gap-2 rounded-xl bg-[#E14B4B] px-6 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
      >
        <Trash2 size={16} />
        Delete Medicine
      </button>

      </div>
    </div>
  );
}
