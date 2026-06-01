import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import { FolderPlus, Save, X, Info, ArrowLeft } from "lucide-react";

export default function AddNewGroup() {
  const navigate = useNavigate();
  const { createGroup } = useMedicineGroups();

  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!groupName.trim()) {
      setError("Medicine Group Name is required.");
      return;
    }

    const data = {
      groupName: groupName.trim(),
      description: description.trim(),
    };

    try {
      setIsSaving(true);
      await createGroup(data);
      navigate("/medicine-groups");
    } catch (error) {
      console.error(error);
      setError("Failed to save medicine group. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all";
  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="max-w-7xl mx-auto">
        
        {/* Navigation Breadcrumbs & Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Link to="/inventory" className="hover:text-[#0F2E6B] transition-colors">Inventory</Link>
              <span>/</span>
              <Link to="/medicine-groups" className="hover:text-[#0F2E6B] transition-colors">Medicine Groups</Link>
              <span>/</span>
              <span className="text-slate-600">Add New Group</span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-3">
              <button 
                type="button"
                onClick={() => navigate("/medicine-groups")}
                className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors"
              >
                <ArrowLeft size={18} />
              </button>
              Create Medicine Group
            </h1>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-12 gap-8">
          
          {/* MAIN FORM AREA (Left 8 Columns) */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <FolderPlus size={20}/>
                </div>
                <h2 className="text-lg font-extrabold text-[#0F2E6B]">Group Specifications</h2>
              </div>

              <div className="space-y-6">
                {/* Group Name */}
                <div>
                  <label className={labelCls}>Medicine Group Name <span className="text-red-500">*</span></label>
                  <input 
                    placeholder="e.g. Analgesics, Antibiotics, Antihypertensives" 
                    className={inputCls}
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                  />
                </div>

                {/* Description */}
                <div>
                  <label className={labelCls}>Group Description</label>
                  <textarea 
                    rows={6} 
                    placeholder="Provide a clinical description of this group's primary therapeutic classification and chemical indications..." 
                    className={inputCls + " resize-none"}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>
            </div>

          </div>

          {/* SIDEBAR AREA (Right 4 Columns) */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            
            {/* Safety & Protocol Info */}
            <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100 flex gap-4">
              <Info size={24} className="text-blue-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wide mb-1">Therapeutic Classification</h4>
                <p className="text-[11px] leading-relaxed text-blue-800 font-medium">
                  Creating groups helps keep your formulary clean and allows clinical teams to select, map, and organize drug inventories safely across all clinical activities.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full bg-[#0F2E6B] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#1a3a7a] transition-all shadow-lg shadow-blue-900/10 disabled:opacity-60"
              >
                <Save size={18} /> {isSaving ? "Saving..." : "Save Details"}
              </button>
              
              <button 
                type="button"
                onClick={() => navigate("/medicine-groups")}
                className="w-full bg-white text-slate-500 py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 transition-all"
              >
                <X size={18} /> Discard
              </button>
            </div>

          </div>

        </form>
      </div>
    </div>
  );
}