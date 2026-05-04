import React from "react";
import { Clock, CheckCircle, AlertCircle } from "lucide-react";

const AssignmentModal = ({ 
  showAssignModal, 
  setShowAssignModal, 
  assignForm, 
  setAssignForm, 
  nurses, 
  doctors, 
  loading, 
  handleAssignStaff 
}) => {
  if (!showAssignModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[40px] w-full max-w-lg p-10 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar">
        <div className="flex items-center gap-3 mb-2">
          <Clock className="text-blue-500" />
          <span className="text-xs font-bold text-blue-500 uppercase">Real-time Deployment</span>
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Staff Assignment</h2>
        <p className="text-sm text-gray-500 mb-8">Room {showAssignModal.bedNumber} • {showAssignModal.roomCategory}</p>

        <form onSubmit={handleAssignStaff} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Assignment Date</label>
            <input 
              type="date"
              className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              value={assignForm.startDate}
              onChange={e => setAssignForm({...assignForm, startDate: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Duty Shift</label>
            <div className="grid grid-cols-2 gap-4">
              {["Morning Shift", "Night Shift"].map(shift => (
                <button
                  key={shift}
                  type="button"
                  onClick={() => setAssignForm({...assignForm, shiftLabel: shift})}
                  className={`py-3 rounded-xl border-2 font-bold text-sm transition ${
                    assignForm.shiftLabel === shift ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-gray-50 text-gray-400'
                  }`}
                >
                  {shift}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-3">Select Nurse</label>
            <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
              {nurses.map((nurse) => (
                <div 
                  key={nurse.nurseId}
                  onClick={() => !nurse.disabled && setAssignForm({ ...assignForm, nurseId: nurse.nurseId })}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    assignForm.nurseId === nurse.nurseId 
                      ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-100' 
                      : nurse.disabled 
                        ? 'bg-gray-50 border-gray-100 opacity-60 cursor-not-allowed'
                        : 'bg-white border-gray-100 hover:border-blue-100 hover:bg-blue-50/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                      assignForm.nurseId === nurse.nurseId ? 'bg-blue-600 text-white' : 'bg-orange-50 text-orange-600'
                    }`}>
                      {nurse.name?.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">{nurse.name}</div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{nurse.nurseId}</p>
                          {nurse.disabled && nurse.reason && (
                            <span className="text-[9px] text-red-500 font-bold uppercase animate-pulse">({nurse.reason})</span>
                          )}
                        </div>
                        {!nurse.disabled && (
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase w-fit ${
                            nurse.assignmentCount > 0 ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {nurse.assignmentCount > 0 ? 'Assigned' : 'Available'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {assignForm.nurseId === nurse.nurseId && <CheckCircle size={20} className="text-blue-500" />}
                </div>
              ))}
              {nurses.length === 0 && !loading && (
                <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl text-xs font-bold border border-orange-100 flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} /> 
                    No nurses available for {assignForm.shiftLabel} on {assignForm.startDate}.
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-3">Select Doctor</label>
            <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
              {doctors.map((doc) => (
                <div 
                  key={doc.doctorId}
                  onClick={() => !doc.disabled && setAssignForm({ ...assignForm, doctorId: doc.doctorId })}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    assignForm.doctorId === doc.doctorId 
                      ? 'bg-orange-50 border-orange-200 ring-2 ring-orange-100' 
                      : doc.disabled 
                        ? 'bg-gray-50 border-gray-100 opacity-60 cursor-not-allowed'
                        : 'bg-white border-gray-100 hover:border-orange-100 hover:bg-orange-50/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                      assignForm.doctorId === doc.doctorId ? 'bg-orange-600 text-white' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {doc.name?.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">{doc.name}</div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{doc.doctorId}</p>
                          {doc.disabled && doc.reason && (
                            <span className="text-[9px] text-red-500 font-bold uppercase animate-pulse">({doc.reason})</span>
                          )}
                        </div>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase w-fit ${
                          doc.assignmentCount > 0 ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          Assigned to {doc.assignmentCount || 0} Rooms
                        </span>
                      </div>
                    </div>
                  </div>
                  {assignForm.doctorId === doc.doctorId && <CheckCircle size={20} className="text-orange-500" />}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <button type="button" onClick={() => setShowAssignModal(null)} className="flex-1 py-4 font-bold text-gray-400">Close</button>
            <button 
              type="submit" 
              disabled={!assignForm.nurseId && !assignForm.doctorId}
              className={`flex-1 py-4 rounded-2xl font-bold shadow-lg transition-all ${
                !assignForm.nurseId && !assignForm.doctorId
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-blue-600 text-white shadow-blue-100 hover:bg-blue-700'
              }`}
            >
              Deploy Staff
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssignmentModal;
