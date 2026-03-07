import React, { useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useMedicines } from "../context/MedicineContext.jsx";

export default function EditMedicine() {
  const { medicineId } = useParams();
  const navigate = useNavigate();
  const { medicines, updateMedicine } = useMedicines();

  const medicine = useMemo(
    () => medicines.find((m) => String(m.id) === String(medicineId)),
    [medicines, medicineId]
  );

  const [form, setForm] = useState(
    medicine || {
      name: "",
      id: "",
      group: "",
      stock: "",
      price: "",
      howToUse: "",
      sideEffects: "",
    }
  );

  const update = (key) => (e) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

  const onSubmit = (e) => {
    e.preventDefault();

    updateMedicine({
      ...form,
      lastUpdated: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    });

    navigate(`/medicines/${form.id}`);
  };

  if (!medicine) {
    return <div>Medicine not found</div>;
  }

  const inputCls =
    "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4]";
  const textareaCls =
    "w-full rounded-md border border-slate-300 bg-[#E8F0F7] px-4 py-3 text-sm outline-none focus:border-[#53B4E4] resize-none";

  return (
    <div>
      <h1 className="text-3xl font-extrabold text-slate-900">
        Edit Medicine
      </h1>

      <form onSubmit={onSubmit} className="mt-10 space-y-8">
        <div>
          <label className="text-sm font-semibold text-slate-800">
            Medicine Name
          </label>
          <input
            value={form.name}
            onChange={update("name")}
            className={`${inputCls} mt-3`}
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-800">
            Medicine Group
          </label>

          <div className="relative mt-3">
            <select
              value={form.group}
              onChange={update("group")}
              className={`${inputCls} appearance-none`}
            >
              <option value="Generic Medicine">Generic Medicine</option>
              <option value="Diabetes">Diabetes</option>
            </select>

            <ChevronDown
              size={18}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-700"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-800">
            Stock
          </label>
          <input
            type="number"
            value={form.stock}
            onChange={update("stock")}
            className={`${inputCls} mt-3`}
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-800">
            Price
          </label>
          <input
            value={form.price}
            onChange={update("price")}
            className={`${inputCls} mt-3`}
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-800">
            How to Use
          </label>
          <textarea
            rows={4}
            value={form.howToUse}
            onChange={update("howToUse")}
            className={`${textareaCls} mt-3`}
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-slate-800">
            Side Effects
          </label>
          <textarea
            rows={4}
            value={form.sideEffects}
            onChange={update("sideEffects")}
            className={`${textareaCls} mt-3`}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-xl bg-[#53B4E4] px-8 py-3 text-sm font-semibold text-white shadow-card hover:opacity-90"
          >
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
