import React from "react";
import { Bed as BedIcon, Trash2, RotateCcw } from "lucide-react";

const RoomCard = ({ room, onDelete, onReactivate, parentStatus }) => {
  return (
    <div className="group relative bg-white border border-slate-200/80 rounded-xl p-4 shadow-xs hover:shadow-md hover:border-[#061E8A]/30 transition-all duration-200">
      <div className="flex items-start justify-between mb-3.5">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
          room.roomCategory === 'Dressing' ? 'bg-orange-50 text-orange-600' :
          room.roomCategory === 'Injection' ? 'bg-pink-50 text-pink-600' :
          room.roomCategory === 'Consultant' ? 'bg-blue-50 text-[#061E8A]' : 'bg-blue-50 text-[#061E8A]'
        }`}>
          <BedIcon size={16} />
        </div>
        <div className="flex gap-2 items-center">
          <div className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            room.status === 'Inactive' ? 'bg-slate-100 text-slate-500 border border-slate-200' :
            room.status === 'Available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 
            room.status === 'Occupied' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
            'bg-amber-50 text-amber-700 border border-amber-100'
          }`}>
            {room.status}
          </div>
          {room.status === 'Inactive' && onReactivate ? (
            <button
              onClick={() => onReactivate(room)}
              className="p-1 text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
              title="Reactivate Room"
            >
              <RotateCcw size={14} />
            </button>
          ) : onDelete ? (
            <button
              onClick={() => onDelete(room)}
              className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
              title="Deactivate Room"
            >
              <Trash2 size={14} />
            </button>
          ) : null}
        </div>
      </div>

      <h4 className="text-sm font-bold text-slate-800 mb-0.5">
        {String(room.bedNumber || '').toLowerCase().startsWith('room') ? room.bedNumber : `Room ${room.bedNumber}`}
      </h4>
      <div className="flex flex-col gap-2 mt-2">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{room.roomCategory} Unit</p>
        
        {room.status === 'Occupied' ? (
          <div className="p-2.5 bg-blue-50/40 rounded-lg border border-blue-100/60">
            <p className="text-xs font-bold text-[#061E8A]">
              OCCUPIED
            </p>
          </div>
        ) : parentStatus === 'Inactive' ? (
          <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
             <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
               Parent Inactive
             </p>
          </div>
        ) : (
          <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-[11px] font-medium text-slate-400">
              AVAILABLE FOR ALLOCATION
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomCard;
