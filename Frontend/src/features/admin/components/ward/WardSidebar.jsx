import React from "react";
import { Layout, Plus, Trash2, RotateCcw } from "lucide-react";

const WardSidebar = ({ wards, beds, selectedWard, setSelectedWard, setShowAddWardModal, handleDeleteWard, handleReactivateWard, titleOverride, addBtnOverride, onAddClick }) => {
  return (
    <div className="w-80 flex flex-col gap-4 overflow-hidden">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Layout size={18} className="text-[#061E8A]" /> {titleOverride || "Wards"}
        </h2>
        {addBtnOverride !== "HIDDEN" && (
          <button 
            onClick={onAddClick || (() => setShowAddWardModal(true))}
            className="p-1.5 bg-blue-50 text-[#061E8A] rounded-lg hover:bg-blue-100 transition cursor-pointer"
            title={addBtnOverride}
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
        {wards.map(ward => {
          const wardBeds = beds.filter(b => ward.isDepartment ? b.departmentId === ward.realId || b.wardUnit === ward.name : b.wardUnit === ward.name || b.wardId === ward.realId);
          const total = wardBeds.length;
          const occupied = wardBeds.filter(b => b.status === 'Occupied').length;
          const percent = total > 0 ? Math.round((occupied / total) * 100) : 0;

          return (
            <div 
              key={ward.id}
              onClick={() => setSelectedWard(ward)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all relative group shadow-xs ${
                selectedWard?.id === ward.id ? 'border-[#061E8A] bg-blue-50/40 ring-1 ring-[#061E8A]' : 'border-slate-200/80 bg-white hover:border-[#061E8A]/40'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                    {ward.name}
                    {ward.status === 'Inactive' && <span className="text-[9px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider">Inactive</span>}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">{ward.category} • Floor {ward.floor}</p>
                </div>
                {ward.status === 'Inactive' ? (
                   <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if(handleReactivateWard) handleReactivateWard(ward.realId, ward.name, ward.isDepartment);
                    }}
                    className="p-1.5 text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Reactivate"
                  >
                    <RotateCcw size={14} />
                  </button>
                ) : (
                   <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteWard(ward.realId, ward.name, ward.isDepartment);
                    }}
                    className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Deactivate"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${percent > 80 ? 'bg-red-500' : 'bg-[#061E8A]'}`} 
                    style={{ width: `${percent}%` }}
                  ></div>
                </div>
                <span className="text-[10px] font-bold text-slate-400">{percent}% FULL</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WardSidebar;
