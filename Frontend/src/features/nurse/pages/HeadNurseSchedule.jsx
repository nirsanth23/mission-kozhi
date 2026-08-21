import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  getHeadNurseOnDuty,
  getHeadNurseUnassigned
} from "../../../services/nurseService";
import { Calendar, Clock, MapPin, CheckCircle2, AlertCircle, Users, Activity, RefreshCw } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { toLocalDateString } from "../utils/dateUtils";
import { customSwal } from "../../../utils/customSwal";

const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="bg-white px-3.5 py-1.5 rounded-xl border border-slate-200 shadow-sm text-xs font-bold text-slate-700 flex items-center gap-2">
      <Clock size={16} className="text-[#061E8A]" />
      <span>{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
      <span className="text-slate-300">|</span>
      <span className="text-[#061E8A]">{time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

export default function HeadNurseSchedule() {
  const [loading, setLoading] = useState(true);
  const [onDuty, setOnDuty] = useState([]);
  const [unassigned, setUnassigned] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const today = toLocalDateString();
      const [dutyRes, unassignedRes] = await Promise.all([
        getHeadNurseOnDuty(today).catch(() => ({ data: [] })),
        getHeadNurseUnassigned(today).catch(() => ({ data: [] }))
      ]);

      setOnDuty(dutyRes.data || []);
      setUnassigned(unassignedRes.data || []);
    } catch (e) {
      console.error(e);
      customSwal.fire({ title: 'Error', text: "Failed to load schedule data.", icon: 'error' });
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
          staffCount: 0
        };
      }
      summaryMap[key].staffCount += 1; 
    });
    return Object.values(summaryMap);
  };

  const summary = getShiftSummary();

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <NursePageHeader 
          title="Nursing Administration Schedule"
          subtitle="Real-time overview of clinical area staffing and shift assignments."
          action={
            <div className="flex gap-3 items-center">
              <LiveClock />
              <button 
                onClick={fetchData} 
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-xl transition-colors border border-slate-200 shadow-sm flex items-center gap-2"
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <Link to="/nurse/beds" className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white font-bold text-sm rounded-xl transition-colors shadow-sm">
                View Ward & Beds
              </Link>
            </div>
          }
        />

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full mb-3"></div>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Syncing schedule data...</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            
            {/* Section 2: Shift Coverage Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Activity className="text-[#061E8A]" size={20} /> Shift Coverage Summary
                </h2>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead className="bg-white text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Ward / Area</th>
                      <th className="px-6 py-4">Shift</th>
                      <th className="px-6 py-4 text-center">Assigned Staff</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                    {summary.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="py-12">
                          <NurseEmptyState icon={Activity} title="No Active Shifts" description="No active shifts scheduled today." />
                        </td>
                      </tr>
                    ) : (
                      summary.map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-slate-900">{s.wardName}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{s.wardCode}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-slate-800">{s.shiftLabel}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{s.shiftTime}</p>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center justify-center bg-[#EAF6FF] text-[#061E8A] font-black text-xs px-2.5 py-1 rounded-lg">
                              {s.staffCount}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 1: Today's Nursing Schedule */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Users className="text-[#061E8A]" size={20} /> Current On-Duty Snapshot
                </h2>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead className="bg-white text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Nurse</th>
                      <th className="px-6 py-4">Ward / Area</th>
                      <th className="px-6 py-4">Shift</th>
                      <th className="px-6 py-4">Role / Work Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                    {onDuty.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="py-12">
                          <NurseEmptyState icon={Users} title="No Staff" description="No staff scheduled today." />
                        </td>
                      </tr>
                    ) : (
                      onDuty.map((nurse) => (
                        <tr key={`${nurse.wardCode}-${nurse.shiftId}-${nurse.nurseId}`} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-slate-900">{nurse.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{nurse.nurseId}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-slate-800">{nurse.wardName}</p>
                            <p className="text-[10px] font-medium text-slate-500 mt-0.5">{nurse.wardCode}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-slate-800">{nurse.shiftLabel}</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-100">
                              {nurse.workType || 'General Care'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 3: Unassigned Nurses */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col opacity-80">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                  <AlertCircle className="text-amber-500" size={20} /> Unassigned Staff List
                </h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Supervisory Information Only</p>
              </div>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                  <thead className="bg-white text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4">Nurse ID</th>
                      <th className="px-6 py-4">Name</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Status Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                    {unassigned.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="py-12">
                           <NurseEmptyState icon={CheckCircle2} title="All Staff Assigned" description="All active staff are assigned today!" />
                        </td>
                      </tr>
                    ) : (
                      unassigned.map((nurse, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-semibold text-slate-500 text-xs">{nurse.id || nurse.nurseId}</td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-800">{nurse.name || nurse.nurseName}</td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-600">{nurse.category || nurse.role || 'Staff Nurse'}</td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                              {nurse.reason || "Not Scheduled"}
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
