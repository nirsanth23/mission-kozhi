import React from 'react';
import { ShieldAlert, Clock, AlertTriangle } from 'lucide-react';
import { useNurseProfile } from '../context/NurseProfileContext';

export default function NurseDutyBlock() {
  const { nurseContext } = useNurseProfile();
  
  const status = nurseContext?.dutyContextStatus;

  if (status === 'ACTIVE' || !status) {
    return null; 
  }

  const formatNextShift = () => {
    if (nurseContext?.nextShiftStart) {
      const d = new Date(nurseContext.nextShiftStart);
      return d.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    return null;
  };

  const nextShiftTime = formatNextShift();

  if (status === 'NO_ACTIVE_DUTY') {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6 text-center bg-white rounded-xl shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <Clock className="w-10 h-10 text-slate-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-3">No Active Duty</h2>
        <p className="text-slate-500 max-w-md mb-6 leading-relaxed">
          No active duty at this time.
        </p>
        {nextShiftTime && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-6 py-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-slate-600" />
            <span className="text-slate-700 font-medium">Next duty: <span className="font-bold text-slate-900">{nextShiftTime}</span></span>
          </div>
        )}
      </div>
    );
  }

  if (status === 'CONFLICT') {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6 text-center bg-white rounded-xl shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <AlertTriangle className="w-10 h-10 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-3">Duty Schedule Conflict</h2>
        <p className="text-slate-500 max-w-md leading-relaxed">
          Multiple active assignments were detected. Please contact the scheduling administrator.
        </p>
      </div>
    );
  }

  if (status === 'INVALID_DUTY_SCHEDULE') {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-6 text-center bg-white rounded-xl shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
          <ShieldAlert className="w-10 h-10 text-orange-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-3">Duty Schedule Configuration Issue</h2>
        <p className="text-slate-500 max-w-md leading-relaxed">
          Your current duty schedule cannot be resolved. Please contact the scheduling administrator.
        </p>
      </div>
    );
  }

  return null;
}
