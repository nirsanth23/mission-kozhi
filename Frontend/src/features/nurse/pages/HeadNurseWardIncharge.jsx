import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { ClipboardCheck, Calendar, MapPin, Users, CheckCircle, AlertTriangle, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { 
  getHeadNurseWards, 
  getWardInchargeShifts,
  getWardInchargeCandidates, 
  updateWardIncharge 
} from "../../../services/nurseService";
import { toLocalDateString } from "../utils/dateUtils";

export default function HeadNurseWardIncharge() {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  
  const [wards, setWards] = useState([]);
  const [selectedWard, setSelectedWard] = useState(queryParams.get('wardCode') || "");
  const [selectedDate, setSelectedDate] = useState(queryParams.get('date') || toLocalDateString());
  const [shifts, setShifts] = useState([]);
  const [selectedShift, setSelectedShift] = useState(queryParams.get('shiftId') || "");
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchWards();
  }, []);

  useEffect(() => {
    if (selectedWard && selectedDate) {
      fetchShifts();
    } else {
      setShifts([]);
      setSelectedShift("");
    }
  }, [selectedWard, selectedDate]);

  useEffect(() => {
    if (selectedWard && selectedDate && selectedShift) {
      fetchCandidates();
    } else {
      setCandidates([]);
    }
  }, [selectedWard, selectedDate, selectedShift]);

  const fetchWards = async () => {
    try {
      const res = await getHeadNurseWards();
      setWards(res.data || []);
    } catch (err) {
      toast.error("Failed to fetch wards");
    }
  };

  const fetchShifts = async () => {
    try {
      const res = await getWardInchargeShifts(selectedWard, selectedDate);
      setShifts(res.data || []);
      // Preselect shiftId from query param if available
      const shiftIdParam = queryParams.get('shiftId');
      if (shiftIdParam && res.data?.find(s => s.id.toString() === shiftIdParam)) {
        setSelectedShift(shiftIdParam);
      } else if (selectedShift && !res.data?.find(s => s.id.toString() === selectedShift)) {
        setSelectedShift("");
      }
    } catch (err) {
      toast.error("Failed to fetch shifts for the selected ward and date");
    }
  };

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const res = await getWardInchargeCandidates(selectedWard, selectedDate, selectedShift);
      setCandidates(res.data || []);
    } catch (err) {
      toast.error("Failed to fetch candidates for the selected ward");
    } finally {
      setLoading(false);
    }
  };

  const handleAssignIncharge = async (nurseId) => {
    try {
      setUpdating(true);
      await updateWardIncharge({
        date: selectedDate,
        shiftId: selectedShift,
        wardCode: selectedWard,
        nurseId: nurseId
      });
      toast.success("Ward In-charge updated successfully");
      fetchCandidates(); // Refresh list to reflect new incharge
    } catch (err) {
      toast.error(err.response?.data || "Failed to update ward in-charge");
    } finally {
      setUpdating(false);
    }
  };

  const isPastShift = selectedDate < toLocalDateString();

  return (
    <NurseLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Ward In-charge Assignment</h2>
              <p className="text-sm text-gray-500">Assign a Staff Nurse as the Ward In-charge for a specific shift</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                Assignment Date
              </label>
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-gray-400" />
                Select Shift
              </label>
              <select
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
                disabled={shifts.length === 0}
                className="w-full border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-gray-100 disabled:text-gray-500"
              >
                <option value="">{shifts.length === 0 ? '-- No Shifts Available --' : '-- Choose Shift --'}</option>
                {shifts.map(s => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                Select Ward
              </label>
              <select
                value={selectedWard}
                onChange={(e) => setSelectedWard(e.target.value)}
                className="w-full border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">-- Choose a Ward --</option>
                {wards.map(w => (
                  <option key={w.id} value={w.wardCode}>{w.wardName} ({w.wardCode})</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {selectedWard && selectedDate && selectedShift && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Available Staff Nurses
            </h3>
            
            {isPastShift && (
              <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                Past shifts are read-only. In-charge assignments can only be changed for current or future shifts.
              </div>
            )}

            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading candidates...</div>
            ) : candidates.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <AlertTriangle className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No staff nurses assigned to this ward on {selectedDate}.</p>
                <p className="text-xs text-gray-400 mt-1">Assignments must be made in the Duty Schedule first.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidates.map((nurse) => (
                  <div 
                    key={nurse.nurseId} 
                    className={`p-4 rounded-xl border flex items-center justify-between ${
                      nurse.incharge 
                        ? 'border-indigo-500 bg-indigo-50 shadow-sm' 
                        : 'border-gray-200 hover:border-indigo-200 hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">{nurse.name}</span>
                        {nurse.incharge && (
                          <span className="px-2 py-0.5 bg-indigo-600 text-white text-[10px] font-bold rounded uppercase tracking-wider">
                            Current In-charge
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{nurse.nurseId} • {nurse.currentWorkType}</p>
                    </div>
                    
                    {!nurse.incharge && (
                      <button
                        onClick={() => handleAssignIncharge(nurse.nurseId)}
                        disabled={updating || isPastShift}
                        className="px-4 py-2 bg-white border border-indigo-200 text-indigo-600 rounded-lg text-sm font-semibold hover:bg-indigo-50 hover:border-indigo-300 disabled:opacity-50 transition-colors flex items-center gap-2"
                      >
                        <UserCheck className="w-4 h-4" />
                        Assign
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
