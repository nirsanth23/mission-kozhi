import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { 
  ClipboardEdit, 
  DollarSign, 
  FileText, 
  Thermometer, 
  Lock, 
  Flame, 
  Truck, 
  BarChart3 
} from "lucide-react";

export default function EditMedicine() {
  const { medicineId } = useParams();
  const navigate = useNavigate();
  const { medicines, groups, updateMedicine, getMedicine } = useMedicines();
  const [remoteMedicine, setRemoteMedicine] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const cachedMedicine = useMemo(
    () => medicines.find((m) => String(m.id) === String(medicineId)),
    [medicines, medicineId]
  );

  // Fetch the medicine from backend on mount
  useEffect(() => {
    let active = true;

    const loadMedicine = async () => {
      if (!medicineId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const data = await getMedicine(medicineId);
        if (active) {
          setRemoteMedicine(data);
        }
      } catch (requestError) {
        if (active) {
          setRemoteMedicine(null);
          setError(requestError?.response?.status === 404 ? "Medicine not found" : "Unable to load medicine details.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadMedicine();

    return () => {
      active = false;
    };
  }, [medicineId, getMedicine]);

  const medicine = remoteMedicine ?? cachedMedicine;
  const [form, setForm] = useState(medicine || {});

  // Update form when medicine data is loaded
  useEffect(() => {
    if (medicine) {
      setForm(medicine);
    }
  }, [medicine]);

  const update = (key, value) => {
    setError("");
    setForm(p => ({ ...p, [key]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);

    try {
      await updateMedicine(form.id, {
        ...form,
        lastUpdated: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
      });
      navigate(`/medicines/${form.id}`);
    } catch (saveError) {
      setIsSaving(false);
      setError(saveError?.response?.data?.message || "Failed to save medicine. Please try again.");
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  if (isLoading && !medicine) {
    return <div className="p-10 pt-24 text-slate-500">Loading medicine details...</div>;
  }

  if (!medicine) {
    return <div className="p-10 pt-24 text-slate-500">{error || "Medicine not found"}</div>;
  }

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      <div className="max-w-7xl mx-auto flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F2E6B]">Edit Medicine Record</h1>
          <p className="text-slate-500 text-xs font-medium">Update clinical data and inventory parameters for {medicine.name}.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => navigate(-1)} 
            disabled={isSaving}
            className="px-6 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-[#0F2E6B] text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-900/20 hover:bg-[#1a3a7a] transition-all disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Update Record"}
          </button>
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-12 gap-8">
        {/* LEFT COLUMN */}
        <div className="col-span-8 space-y-6">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="space-y-6">
              <div>
                <label className={labelCls}>Medicine Full Name</label>
                <input 
                  value={form.name || ""} 
                  onChange={(e) => update("name", e.target.value)} 
                  className={inputCls} 
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className={labelCls}>Medicine ID</label>
                  <input 
                    value={form.id || ""} 
                    className={inputCls} 
                    disabled 
                  />
                </div>
                <div>
                  <label className={labelCls}>Category</label>
                  <select 
                    className={inputCls} 
                    value={form.group || ""} 
                    onChange={(e) => update("group", e.target.value)}
                  >
                    <option value="">- Select Group -</option>
                    {groups && groups.map(g => (
                      <option key={g.id} value={g.groupName}>{g.groupName}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-1.5 bg-orange-50 rounded text-orange-600"><DollarSign size={16}/></div>
              <h2 className="text-sm font-extrabold text-[#0F2E6B]">Inventory & Pricing</h2>
            </div>
            <div className="grid grid-cols-3 gap-6">
              <div>
                <label className={labelCls}>Current Stock Level</label>
                <div className="relative">
                  <input 
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock || ""} 
                    onChange={(e) => update("stock", e.target.value)}
                    className={inputCls} 
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">UNITS</span>
                </div>
              </div>
              <div>
                <label className={labelCls}>Unit Price (LKR)</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs">LKR</span>
                  <input 
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price || ""} 
                    onChange={(e) => update("price", e.target.value)}
                    className={`${inputCls} pl-12`} 
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Manufacturer</label>
                <input 
                  value={form.manufacturer || ""} 
                  onChange={(e) => update("manufacturer", e.target.value)}
                  className={inputCls} 
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-1.5 bg-blue-50 rounded text-blue-600"><FileText size={16}/></div>
              <h2 className="text-sm font-extrabold text-[#0F2E6B]">Medicine Details</h2>
            </div>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <label className={labelCls}>Dosage Form</label>
                <input 
                  value={form.dosageForm || ""} 
                  onChange={(e) => update("dosageForm", e.target.value)}
                  placeholder="e.g. Tablet, Capsule, Syrup"
                  className={inputCls} 
                />
              </div>
              <div>
                <label className={labelCls}>Strength</label>
                <input 
                  value={form.strength || ""} 
                  onChange={(e) => update("strength", e.target.value)}
                  placeholder="e.g. 500mg"
                  className={inputCls} 
                />
              </div>
            </div>
            <label className={labelCls}>How to Use</label>
            <textarea 
              rows={4} 
              className={`${inputCls} resize-none text-xs leading-relaxed text-slate-600`}
              value={form.howToUse || ""}
              onChange={(e) => update("howToUse", e.target.value)}
              placeholder="Usage instructions and handling notes..."
            />
            <label className={labelCls + " mt-6"}>Side Effects</label>
            <textarea 
              rows={3} 
              className={`${inputCls} resize-none text-xs leading-relaxed text-slate-600`}
              value={form.sideEffects || ""}
              onChange={(e) => update("sideEffects", e.target.value)}
              placeholder="Known side effects..."
            />
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h3 className="text-[11px] font-black text-[#0F2E6B] uppercase mb-6 tracking-widest">Backend Record Info</h3>
            <div className="space-y-4 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Medicine ID</p>
                <p className="font-bold text-slate-700">{form.id}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Last Updated</p>
                <p className="font-bold text-slate-700">{form.lastUpdated || "Not yet saved"}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Group</p>
                <p className="font-bold text-slate-700">{form.group || "No group assigned"}</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 size={18} className="text-blue-600" />
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider">Editing Notice</h3>
            </div>
            <p className="text-[11px] leading-relaxed text-blue-800">
              All changes made here will be saved to the backend immediately upon clicking "Update Record". The medicine record will be updated with the new values for all fields.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}