import React from "react";
import { Bed as BedIcon } from "lucide-react";

const RoomCard = ({ room, getNurseName, getDoctorName, handleOpenAssignModal }) => {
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
        <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
          room.status === 'Available' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
        }`}>
          {room.status}
        </div>
      </div>

      <h4 className="text-lg font-black text-gray-900 mb-1">Room {room.bedNumber}</h4>
      <div className="flex items-center gap-2 mb-4">
        <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{room.roomCategory} Unit</p>
        {room.patientName && (
          <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-bold">
             {room.patientName}
          </span>
        )}
      </div>

      <div className="space-y-4 border-t border-gray-50 pt-6">
        {['Morning Shift', 'Night Shift'].map(shift => {
          const nurseAssignment = room.activeAssignments?.find(a => a.shiftLabel === shift);
          const docAssignment = room.activeDoctorAssignments?.find(a => a.shiftLabel === shift);
          const isRequired = room.status === 'Occupied' && (!nurseAssignment || !docAssignment);
          
          return (
            <div key={shift} className="space-y-2 pb-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-400 uppercase">{shift}</span>
                <button 
                  onClick={() => handleOpenAssignModal(room, shift)}
                  className={`text-[10px] font-bold hover:underline ${
                    isRequired ? 'text-red-600' : 'text-blue-600'
                  }`}
                >
                  {nurseAssignment || docAssignment ? 'Change' : 'Assign'}
                </button>
              </div>
              
              {/* Nurse Slot */}
              <div className={`flex items-center gap-3 p-2 rounded-xl border transition-all ${
                room.status === 'Occupied' && !nurseAssignment ? 'bg-red-50/30 border-red-100' : 'bg-gray-50/30 border-gray-100'
              }`}>
                <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-[10px] font-bold text-blue-600">N</div>
                <p className="text-[10px] font-bold text-gray-700 truncate">
                  {nurseAssignment ? getNurseName(nurseAssignment.nurseId) : (room.status === 'Occupied' ? 'No Nurse' : 'Empty')}
                </p>
              </div>

              {/* Doctor Slot */}
              <div className={`flex items-center gap-3 p-2 rounded-xl border transition-all ${
                room.status === 'Occupied' && !docAssignment ? 'bg-orange-50/30 border-orange-100' : 'bg-gray-50/30 border-gray-100'
              }`}>
                <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-[10px] font-bold text-orange-600">D</div>
                <p className="text-[10px] font-bold text-gray-700 truncate">
                  {docAssignment ? getDoctorName(docAssignment.doctorId) : (room.status === 'Occupied' ? 'No Doctor' : 'Empty')}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RoomCard;
