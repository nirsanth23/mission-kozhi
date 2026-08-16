import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  getHeadNurseOnDuty,
  getHeadNurseWardsWithoutIncharge,
  getHeadNurseUnassigned
} from "../../../services/nurseService";
import { Calendar, Clock, MapPin, CheckCircle2, AlertCircle, Users, Activity } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import { toLocalDateString } from "../utils/dateUtils";

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm text-xs font-bold text-gray-600 flex items-center gap-2">
      <Clock size={14} className="text-[#061E8A]" />
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-gray-300">|</span>
      <span className="text-[#061E8A]">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

export default function HeadNurseSchedule() {
  const [loading, setLoading] = useState(true);
  const [onDuty, setOnDuty] = useState([]);
  const [withoutIncharge, setWithoutIncharge] = useState([]);
  const [unassigned, setUnassigned] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const today = toLocalDateString();
      const [dutyRes, noInchargeRes, unassignedRes] = await Promise.all([
        getHeadNurseOnDuty(today).catch(() => ({ data: [] })),
        getHeadNurseWardsWithoutIncharge(today).catch(() => ({ data: [] })),
        getHeadNurseUnassigned(today).catch(() => ({ data: [] }))
      ]);

      setOnDuty(dutyRes.data || []);
      setWithoutIncharge(noInchargeRes.data || []);
      setUnassigned(unassignedRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getShiftSummary = () => {
    const summaryMap = {};
    onDuty.forEach(assignment => {
      const key = `${assignment.wardCode}-${assignment.shiftId}`;
      if (!summaryMap[key]) {
        summaryMap[key] = {
          wardCode: assignment.wardCode,
          wardName: assignment.wardName,
          shiftLabel: assignment.shiftLabel,
          shiftId: assignment.shiftId,
          shiftTime: `${assignment.shiftStart || ''} - ${assignment.shiftEnd || ''}`,
          staffCount: 0,
          inchargeName: null
        };
      }
      summaryMap[key].staffCount += assignment.assignedNurses?.length || 0;
      const incharge = assignment.assignedNurses?.find(n => n.incharge);
      if (incharge) {
        summaryMap[key].inchargeName = incharge.nurseName;
      }
    });
    return Object.values(summaryMap);
  };

  const summary = getShiftSummary();

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Nursing Administration Schedule</h1>
            <p className="text-sm text-gray-500 mt-1">Real-time overview of clinical area staffing and shift assignments.</p>
          </div>
          <div className="flex gap-3 items-center">
            <LiveClock />
            <button onClick={fetchData} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-lg transition-colors border border-gray-200">
              Refresh
            </button>
            <Link to="/nurse/head-nurse/ward-incharge" className="px-4 py-2 bg-[#061E8A] hover:bg-blue-900 text-white font-bold text-sm rounded-lg transition-colors">
              Manage In-charge
            </Link>
            <Link to="/nurse/beds" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-lg transition-colors">
              View Ward & Beds
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Syncing schedule data...</p>
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Section 2: Shift Coverage Summary */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Activity className="text-[#061E8A]" size={20} /> Shift Coverage Summary
                </h2>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-[10px] uppercase tracking-wider font-black text-gray-400 border-b border-gray-100">
                      <th className="p-4 pl-6">Ward / Area</th>
                      <th className="p-4">Shift</th>
                      <th className="p-4 text-center">Assigned Staff</th>
                      <th className="p-4">In-charge Nurse</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {summary.length === 0 ? (
                      <tr><td colSpan="5" className="p-8 text-center text-gray-400 text-xs font-medium">No active shifts scheduled today</td></tr>
                    ) : (
                      summary.map((s, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/10 transition-colors">
                          <td className="p-4 pl-6">
                            <p className="text-sm font-bold text-gray-800">{s.wardName}</p>
                            <p className="text-[10px] font-semibold text-gray-400 mt-0.5">{s.wardCode}</p>
                          </td>
                          <td className="p-4">
                            <p className="text-sm font-bold text-gray-700">{s.shiftLabel}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{s.shiftTime}</p>
                          </td>
                          <td className="p-4 text-center">
                            <span className="inline-flex items-center justify-center bg-blue-50 text-blue-700 font-black text-xs px-2.5 py-1 rounded-md border border-blue-100">
                              {s.staffCount}
                            </span>
                          </td>
                          <td className="p-4">
                            {s.inchargeName ? (
                              <span className="text-sm font-bold text-gray-700">{s.inchargeName}</span>
                            ) : (
                              <span className="text-sm font-medium text-gray-400 italic">--</span>
                            )}
                          </td>
                          <td className="p-4">
                            {!s.inchargeName && s.staffCount > 0 ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-wider border border-red-100">
                                <AlertCircle size={12} /> Missing In-charge
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-wider border border-emerald-100">
                                <CheckCircle2 size={12} /> Covered
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 1: Today's Nursing Schedule */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Users className="text-[#061E8A]" size={20} /> Today's Nursing Schedule
                </h2>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-[10px] uppercase tracking-wider font-black text-gray-400 border-b border-gray-100">
                      <th className="p-4 pl-6">Nurse</th>
                      <th className="p-4">Role / Category</th>
                      <th className="p-4">Ward / Area</th>
                      <th className="p-4">Shift & Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {onDuty.length === 0 ? (
                      <tr><td colSpan="4" className="p-8 text-center text-gray-400 text-xs font-medium">No staff scheduled today</td></tr>
                    ) : (
                      onDuty.flatMap(assignment => 
                        (assignment.assignedNurses || []).map((nurse) => (
                          <tr key={`${assignment.wardCode}-${assignment.shiftId}-${nurse.nurseId}`} className="hover:bg-blue-50/10 transition-colors">
                            <td className="p-4 pl-6">
                              <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
                                {nurse.nurseName}
                                {nurse.incharge && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-wider">In-charge</span>}
                              </p>
                              <p className="text-[10px] font-semibold text-gray-400 mt-0.5">{nurse.nurseId}</p>
                            </td>
                            <td className="p-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 text-[10px] font-black uppercase tracking-wider border border-purple-100">
                                {nurse.role || 'Staff Nurse'}
                              </span>
                            </td>
                            <td className="p-4">
                              <p className="text-sm font-bold text-gray-700">{assignment.wardName}</p>
                              <p className="text-[10px] font-medium text-gray-400 mt-0.5">{assignment.wardCode}</p>
                            </td>
                            <td className="p-4">
                              <p className="text-sm font-bold text-gray-800">{assignment.shiftLabel}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">{assignment.shiftStart} - {assignment.shiftEnd}</p>
                            </td>
                          </tr>
                        ))
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 3: Unassigned Nurses */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <AlertCircle className="text-amber-500" size={20} /> Unassigned Staff Available Today
                </h2>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-[10px] uppercase tracking-wider font-black text-gray-400 border-b border-gray-100">
                      <th className="p-4 pl-6">Nurse ID</th>
                      <th className="p-4">Name</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {unassigned.length === 0 ? (
                      <tr><td colSpan="4" className="p-8 text-center text-gray-400 text-xs font-medium">All active staff are assigned today!</td></tr>
                    ) : (
                      unassigned.map((nurse, idx) => (
                        <tr key={idx} className="hover:bg-blue-50/10 transition-colors">
                          <td className="p-4 pl-6 font-semibold text-gray-500 text-xs">{nurse.id || nurse.nurseId}</td>
                          <td className="p-4 text-sm font-bold text-gray-800">{nurse.name || nurse.nurseName}</td>
                          <td className="p-4 text-xs font-medium text-gray-600">{nurse.category || nurse.role || 'Staff Nurse'}</td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-100 text-gray-600 text-[10px] font-black uppercase tracking-wider border border-gray-200">
                              Available
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </div>
    </NurseLayout>
  );
}
