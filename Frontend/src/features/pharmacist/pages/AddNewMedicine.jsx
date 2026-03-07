import React, { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";

export default function AddNewMedicine() {
  const navigate = useNavigate();
  const { addMedicine } = useMedicines();

  const groups = useMemo(() => ["Generic Medicine", "Diabetes"], []);

  const [form, setForm] = useState({
    name: "",
    id: "",
    group: "",
    stock: "",
    price: "",
    howToUse: "",
    sideEffects: "",
  });

  const update = (key) => (e) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

  const onSubmit = (e) => {
    e.preventDefault();

    // required fields (based on figma stars)
    if (!form.name || !form.id || !form.group || !form.stock || !form.price || !form.sideEffects) {
      alert("Please fill all required (*) fields.");
      return;
    }

    addMedicine({
      name: form.name.trim(),
      id: form.id.trim(),
      group: form.group,
      stock: Number(form.stock),
      price: form.price.trim(),
      howToUse: form.howToUse.trim(),
      sideEffects: form.sideEffects.trim(),

      lastUpdated: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
}),

    });

    navigate("/medicines");
  };

  const labelCls = "text-sm font-semibold text-slate-800";
  const reqStar = <span className="text-red-500"> *</span>;

  const inputCls =
    "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4]";
  const textareaCls =
    "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4] resize-none";

  return (
    <div>
      {/* Breadcrumb */}
      <h1 className="text-3xl font-extrabold text-slate-900">
        <span className="text-slate-400">Inventory</span>
        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
        <Link to="/medicines" className="text-slate-400 hover:opacity-80">
          Medicines
        </Link>
        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
        Add New Medicine
      </h1>

      <form onSubmit={onSubmit} className="mt-10">
        {/* Row 1 */}
        <div className="grid grid-cols-12 gap-10">
          <div className="col-span-12 xl:col-span-6">
            <label className={labelCls}>
              Medicine Name{reqStar}
            </label>
            <div className="mt-3">
              <input value={form.name} onChange={update("name")} className={inputCls} />
            </div>
          </div>

          <div className="col-span-12 xl:col-span-6">
            <label className={labelCls}>
              Medicine ID{reqStar}
            </label>
            <div className="mt-3">
              <input value={form.id} onChange={update("id")} className={inputCls} />
            </div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="mt-8 grid grid-cols-12 gap-10">
          <div className="col-span-12 xl:col-span-4">
            <label className={labelCls}>
              Medicine Group{reqStar}
            </label>

            <div className="mt-3 relative">
              <select
                value={form.group}
                onChange={update("group")}
                className={[
                  inputCls,
                  "appearance-none pr-10",
                ].join(" ")}
              >
                <option value="">- Select Group -</option>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={18}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
              />
            </div>
          </div>

          <div className="col-span-12 xl:col-span-4">
            <label className={labelCls}>
              Quantity in Number{reqStar}
            </label>
            <div className="mt-3">
              <input
                type="number"
                value={form.stock}
                onChange={update("stock")}
                className={inputCls}
              />
            </div>
          </div>

          <div className="col-span-12 xl:col-span-4">
            <label className={labelCls}>
              Price{reqStar}
            </label>
            <div className="mt-3">
              <input
                value={form.price}
                onChange={update("price")}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* How to Use */}
        <div className="mt-8">
          <label className={labelCls}>How to Use</label>
          <div className="mt-3">
            <textarea
              rows={6}
              value={form.howToUse}
              onChange={update("howToUse")}
              className={textareaCls}
            />
          </div>
        </div>

        {/* Side Effects */}
        <div className="mt-8">
          <label className={labelCls}>
            Side Effects{reqStar}
          </label>
          <div className="mt-3">
            <textarea
              rows={6}
              value={form.sideEffects}
              onChange={update("sideEffects")}
              className={textareaCls}
            />
          </div>
        </div>

        {/* Save button */}
        <div className="mt-10 flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-[#53B4E4] px-10 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
          >
            Save Details
          </button>
        </div>
      </form>
    </div>
  );
}
