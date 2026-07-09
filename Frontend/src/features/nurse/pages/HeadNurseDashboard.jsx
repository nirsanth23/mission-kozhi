import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import { Users, AlertTriangle, ClipboardCheck, Activity, Calendar, ShieldAlert } from "lucide-react";
import { getHeadNurseDashboard } from "../../../services/nurseService";
import toast from "react-hot-toast";

export default function HeadNurseDashboard() {
  const { nurseContext, assignmentType } = useNurseProfile();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const res = await getHeadNurseDashboard();
      setStats(res.data);
    } catch (err) {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <NurseLayout>
        <div className="flex justify-center py-20 text-indigo-600 font-bold">
          Loading Head Nurse Dashboard...
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-2 py-4 font-['Poppins',sans-serif]">
        
        {/* Header Section */}
        <div className="bg-gradient-to-br from-[#061E8A] to-[#041B83] border border-indigo-100 rounded-xl p-6 shadow-sm mb-2 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-black uppercase tracking-widest text-white/90">
                Global Nursing Administration
              </h2>
              <p className="text-sm font-bold mt-1 text-white/70">
                Role: Head Nurse | Department: Nursing Administration
              </p>
              {nurseContext?.shiftLabel && (
                <p className="text-xs font-semibold mt-1 text-white/60">
                  Current Shift: {nurseContext.shiftLabel}
                </p>
              )}
            </div>
            <span className="px-3 py-1 bg-white/20 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
              System Wide View
            </span>
          </div>
        </div>

        {/* Top KPI Cards */}
        {stats ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Staff Nurses</p>
                <div className="text-3xl font-black text-[#041B83] leading-none mt-2">{stats.totalNurses}</div>
              </div>
              <Users className="w-8 h-8 text-gray-200" />
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Nurses on Duty Today</p>
                <div className="text-3xl font-black text-green-600 leading-none mt-2">{stats.todayAssignedNurses}</div>
              </div>
              <Activity className="w-8 h-8 text-gray-200" />
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Unassigned Nurses</p>
                <div className="text-3xl font-black text-amber-500 leading-none mt-2">{stats.unassignedNurses}</div>
              </div>
              <Calendar className="w-8 h-8 text-gray-200" />
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Wards Without In-charge</p>
                <div className="text-3xl font-black text-red-600 leading-none mt-2">{stats.wardsWithoutIncharge}</div>
              </div>
              <ShieldAlert className="w-8 h-8 text-gray-200" />
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-10 bg-white rounded-xl border border-dashed">
            No statistics available for today.
          </div>
        )}

        {/* Global Nursing Coverage Summary */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm mt-4 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="font-bold text-gray-800 uppercase tracking-wider text-sm flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#061E8A]" />
              Global Nursing Coverage (Today)
            </h3>
            <Link to="/nurse/head-nurse/ward-incharge" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider">
              Manage Ward In-charges &rarr;
            </Link>
          </div>
          
          <div className="p-4">
            {stats?.coverage && stats.coverage.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Ward Code</th>
                      <th className="py-3 px-4">Ward Name</th>
                      <th className="py-3 px-4">Assigned Staff</th>
                      <th className="py-3 px-4">Ward In-charge</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {stats.coverage.map((c, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-gray-900 text-sm">{c.wardCode}</td>
                        <td className="py-3 px-4 text-sm text-gray-700">{c.wardName}</td>
                        <td className="py-3 px-4 text-sm font-semibold text-[#061E8A]">{c.assignedNursesCount} Staff</td>
                        <td className="py-3 px-4">
                          {c.hasIncharge ? (
                            <div className="flex flex-col">
                              <span className="text-sm font-bold text-gray-900">{c.inchargeNurseName}</span>
                              <span className="text-xs text-gray-500">{c.inchargeNurseId}</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded">
                              <AlertTriangle className="w-3 h-3" />
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link 
                            to="/nurse/head-nurse/ward-incharge" 
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider"
                          >
                            Update
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3 border border-gray-100">
                  <ClipboardCheck className="w-8 h-8 text-gray-300" />
                </div>
                <h4 className="font-bold text-gray-700">No Coverage Data</h4>
                <p className="text-sm text-gray-400 mt-1 max-w-sm">
                  There are no active shift assignments for today. Please check the Duty Schedule.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </NurseLayout>
  );
}
