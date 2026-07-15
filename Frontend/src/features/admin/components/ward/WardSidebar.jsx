import React from "react";
import { Layout, Plus, Trash2 } from "lucide-react";

const WardSidebar = ({ wards, beds, selectedWard, setSelectedWard, setShowAddWardModal, handleDeleteWard, titleOverride, addBtnOverride, onAddClick }) => {
  return (
    <div className="w-80 flex flex-col gap-6 overflow-hidden">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Layout className="text-blue-600" /> {titleOverride || "Wards"}
        </h2>
        {addBtnOverride !== "HIDDEN" && (
          <button 
            onClick={onAddClick || (() => setShowAddWardModal(true))}
            className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition"
            title={addBtnOverride}
          >
            <Plus size={20} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
        {wards.map(ward => {
          const wardBeds = beds.filter(b => ward.isDepartment ? b.departmentId === ward.realId || b.wardUnit === ward.name : b.wardUnit === ward.name || b.wardId === ward.realId);
          const total = wardBeds.length;
          const occupied = wardBeds.filter(b => b.status === 'Occupied').length;
          const percent = total > 0 ? Math.round((occupied / total) * 100) : 0;

          return (
            <div 
              key={ward.id}
              onClick={() => setSelectedWard(ward)}
              className={`p-5 rounded-xl border-2 cursor-pointer transition-all relative group shadow-sm ${
                selectedWard?.id === ward.id ? 'border-[#0A1B44] bg-blue-50/50' : 'border-gray-100 bg-white hover:border-[#0A1B44]/30'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-gray-800">{ward.name}</h3>
                  <p className="text-xs text-gray-500 font-medium mt-1">{ward.category} • Floor {ward.floor}</p>
                </div>
                {!ward.isDepartment && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteWard(ward.id, ward.name);
                    }}
                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${percent > 80 ? 'bg-red-500' : 'bg-blue-500'}`} 
                    style={{ width: `${percent}%` }}
                  ></div>
                </div>
                <span className="text-[10px] font-bold text-gray-400">{percent}% FULL</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WardSidebar;
