import React from "react";
import { Bed as BedIcon, Trash2 } from "lucide-react";

const RoomCard = ({ room, onDelete }) => {
  return (
    <div className="group relative bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:shadow-blue-50 transition-all duration-300">
      <div className="flex items-start justify-between mb-6">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
          room.roomCategory === 'Dressing' ? 'bg-orange-50 text-orange-500' :
          room.roomCategory === 'Injection' ? 'bg-pink-50 text-pink-500' :
          room.roomCategory === 'Consultant' ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
        }`}>
          <BedIcon size={20} />
        </div>
        <div className="flex gap-2 items-center">
          <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
            room.status === 'Available' ? 'bg-green-50 text-green-600' : 
            room.status === 'Occupied' ? 'bg-red-50 text-red-600' :
            'bg-orange-50 text-orange-600'
          }`}>
            {room.status}
          </div>
          {onDelete && (
            <button
              onClick={() => onDelete(room.id, room.roomCategory)}
              className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
              title="Delete Room"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <h4 className="text-lg font-black text-gray-900 mb-1">
        {String(room.bedNumber || '').toLowerCase().startsWith('room') ? room.bedNumber : `Room ${room.bedNumber}`}
      </h4>
      <div className="flex flex-col gap-2 mt-4">
        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{room.roomCategory} Unit</p>
        
        {room.status === 'Occupied' ? (
          <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
            <p className="text-xs font-bold text-blue-800">
              Patient: {room.patientName || 'Occupied - patient details unavailable'}
            </p>
            {room.patientId && (
              <p className="text-[10px] font-bold text-blue-600 mt-1">
                ID: {room.patientId}
              </p>
            )}
          </div>
        ) : (
          <div className="p-3 bg-gray-50/50 rounded-xl border border-gray-100">
            <p className="text-xs font-bold text-gray-400">
              No active patient assigned
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoomCard;
