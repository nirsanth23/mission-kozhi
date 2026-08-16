import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BedDouble, CheckCircle2, Users, AlertTriangle, ChevronRight } from "lucide-react";
import { getHeadNurseDashboard, getNurseBeds, getHeadNurseOnDuty, getHeadNurseWardsWithoutIncharge } from "../../../services/nurseService";

export default function HeadNurseWardBeds() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [bedsData, setBedsData] = useState([]);
  const [onDutyData, setOnDutyData] = useState([]);
  const [needsInchargeData, setNeedsInchargeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('TOTAL_WARDS');

  const toLocalDateString = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const todayStr = toLocalDateString();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [dashRes, bedsRes, onDutyRes, needsInchargeRes] = await Promise.all([
          getHeadNurseDashboard(todayStr),
          getNurseBeds(),
          getHeadNurseOnDuty(todayStr),
          getHeadNurseWardsWithoutIncharge(todayStr)
        ]);
        setDashboardData(dashRes.data);
        setBedsData(bedsRes.data);
        setOnDutyData(onDutyRes.data || []);
        setNeedsInchargeData(needsInchargeRes.data || []);
      } catch (err) {
        console.error("Failed to load Head Nurse ward coverage data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [todayStr]);

  const coverageStats = useMemo(() => {
    if (!dashboardData) return { totalWards: 0, wardsWithStaff: 0, wardsNeedingIncharge: 0, totalBeds: 0, occupiedBeds: 0, availableBeds: 0, coverageData: [] };

    const totalBeds = bedsData.length;
    const occupiedBeds = bedsData.filter(b => (b.status || "").toLowerCase() === "occupied").length;
    const availableBeds = bedsData.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;

    let wardsWithStaff = 0;
    let wardsNeedingIncharge = dashboardData.wardsWithoutIncharge || 0;

    const coverageData = dashboardData.coverage.map(ward => {
      if (ward.assignedNursesCount > 0) wardsWithStaff++;

      const wardBeds = bedsData.filter(b => b.wardUnit === ward.wardCode);
      const wTotal = wardBeds.length;
      const wOccupied = wardBeds.filter(b => (b.status || "").toLowerCase() === "occupied").length;
      const wAvailable = wardBeds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;

      return {
        ...ward,
        totalBeds: wTotal,
        occupiedBeds: wOccupied,
        availableBeds: wAvailable
      };
    });

    return {
      totalWards: dashboardData.totalWards,
      wardsWithStaff,
      wardsNeedingIncharge,
      totalBeds,
      occupiedBeds,
      availableBeds,
      coverageData
    };
  }, [dashboardData, bedsData]);

  const staffAssignedGroups = useMemo(() => {
    const groups = {};
    onDutyData.forEach(d => {
      const key = `${d.wardCode}-${d.shiftId}`;
      if (!groups[key]) {
        groups[key] = {
          wardCode: d.wardCode,
          wardName: d.wardName,
          shiftId: d.shiftId,
          shiftLabel: d.shiftLabel,
          nurses: []
        };
      }
      groups[key].nurses.push({ id: d.nurseId, name: d.name, workType: d.workType });
    });
    return Object.values(groups);
  }, [onDutyData]);

  const filteredBeds = useMemo(() => {
    if (activeTab === 'TOTAL_BEDS') return bedsData;
    if (activeTab === 'OCCUPIED_BEDS') return bedsData.filter(b => (b.status || "").toLowerCase() === "occupied");
    if (activeTab === 'AVAILABLE_BEDS') return bedsData.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant");
    return [];
  }, [bedsData, activeTab]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <p className="text-[#061E8A] font-semibold animate-pulse">Loading Clinical Area Coverage...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight mb-2">Clinical Area & Bed Coverage</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-5">
        <div 
          onClick={() => setActiveTab('TOTAL_WARDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'TOTAL_WARDS' ? 'ring-2 ring-[#061E8A] bg-blue-50/50' : 'bg-white hover:bg-gray-50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <BedDouble size={18} className="text-[#061E8A]" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Wards</p>
          </div>
          <p className="text-3xl font-black text-[#041B83]">{coverageStats.totalWards}</p>
        </div>

        <div 
          onClick={() => setActiveTab('TOTAL_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'TOTAL_BEDS' ? 'ring-2 ring-gray-600 bg-gray-50' : 'bg-white hover:bg-gray-50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <BedDouble size={18} className="text-gray-600" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Beds</p>
          </div>
          <p className="text-3xl font-black text-gray-800">{coverageStats.totalBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('OCCUPIED_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'OCCUPIED_BEDS' ? 'ring-2 ring-[#061E8A] bg-blue-50' : 'bg-blue-50 border-[#061E8A] hover:bg-blue-100/50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Users size={18} className="text-[#061E8A]" />
            <p className="text-[10px] font-bold text-[#061E8A] uppercase tracking-widest">Occupied Beds</p>
          </div>
          <p className="text-3xl font-black text-[#041B83]">{coverageStats.occupiedBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('AVAILABLE_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'AVAILABLE_BEDS' ? 'ring-2 ring-green-600 bg-green-50' : 'bg-green-50 border-green-200 hover:bg-green-100/50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle2 size={18} className="text-green-600" />
            <p className="text-[10px] font-bold text-green-700 uppercase tracking-widest">Available Beds</p>
          </div>
          <p className="text-3xl font-black text-green-700">{coverageStats.availableBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('STAFF_ASSIGNED')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'STAFF_ASSIGNED' ? 'ring-2 ring-blue-500 bg-blue-50/30' : 'bg-white hover:bg-gray-50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Users size={18} className="text-blue-500" />
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Staff Assigned</p>
          </div>
          <p className="text-3xl font-black text-[#041B83]">{coverageStats.wardsWithStaff}</p>
          <p className="text-xs text-gray-400 mt-1">Wards today</p>
        </div>

        <div 
          onClick={() => setActiveTab('NEEDS_INCHARGE')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'NEEDS_INCHARGE' ? 'ring-2 ring-red-600 bg-red-50' : 'bg-red-50 border-red-200 hover:bg-red-100/50'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle size={18} className="text-red-600" />
            <p className="text-[10px] font-bold text-red-700 uppercase tracking-widest">Needs In-charge</p>
          </div>
          <p className="text-3xl font-black text-red-700">{coverageStats.wardsNeedingIncharge}</p>
          <p className="text-xs text-red-500 mt-1">Action required</p>
        </div>
      </div>

      {/* Dynamic Detail Panel */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-2">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-base font-black text-gray-900">
            {activeTab === 'TOTAL_WARDS' && "Real-Time Ward Coverage"}
            {activeTab === 'TOTAL_BEDS' && "All Facility Beds"}
            {activeTab === 'OCCUPIED_BEDS' && "Occupied Beds Details"}
            {activeTab === 'AVAILABLE_BEDS' && "Available Beds Details"}
            {activeTab === 'STAFF_ASSIGNED' && "Wards with Active Staff Today"}
            {activeTab === 'NEEDS_INCHARGE' && "Shifts Needing Ward In-charge"}
          </h2>
        </div>
        <div className="overflow-x-auto">
          
          {/* TOTAL_WARDS Table */}
          {activeTab === 'TOTAL_WARDS' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                  <th className="py-3 px-6">Ward Code</th>
                  <th className="py-3 px-6">Ward Name</th>
                  <th className="py-3 px-6">Type</th>
                  <th className="py-3 px-6 text-center">Total Beds</th>
                  <th className="py-3 px-6 text-center">Occupied</th>
                  <th className="py-3 px-6 text-center">Available</th>
                  <th className="py-3 px-6 text-center">Assigned Staff</th>
                  <th className="py-3 px-6">Current In-charge</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {coverageStats.coverageData.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-8 text-xs text-gray-400 italic">No ward records found for this clinical area.</td></tr>
                ) : (
                  coverageStats.coverageData.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-[#061E8A]">{row.wardCode}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-gray-800">{row.wardName}</td>
                      <td className="py-4 px-6 text-xs text-gray-500">Inpatient Ward</td>
                      <td className="py-4 px-6 text-sm text-gray-700 text-center font-medium">{row.totalBeds}</td>
                      <td className="py-4 px-6 text-sm text-[#061E8A] text-center font-bold">{row.occupiedBeds}</td>
                      <td className="py-4 px-6 text-sm text-green-600 text-center font-bold">{row.availableBeds}</td>
                      <td className="py-4 px-6 text-sm text-gray-700 text-center font-medium">{row.assignedNursesCount}</td>
                      <td className="py-4 px-6">
                        {row.hasIncharge ? (
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-green-500"></span>
                            <span className="text-sm font-medium text-gray-800">{row.inchargeNurseName}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                            <span className="text-sm font-medium text-red-600">Pending Assignment</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => navigate(`/nurse/head-nurse/ward-incharge?wardCode=${row.wardCode}&date=${todayStr}`)}
                          className="inline-flex items-center justify-center px-4 py-2 bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-200 text-gray-700 hover:text-[#061E8A] rounded-lg text-xs font-bold transition-all"
                        >
                          Manage In-charge <ChevronRight size={14} className="ml-1" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {/* BEDS Table (Total, Occupied, Available) */}
          {['TOTAL_BEDS', 'OCCUPIED_BEDS', 'AVAILABLE_BEDS'].includes(activeTab) && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                  <th className="py-3 px-6">Bed Number</th>
                  <th className="py-3 px-6">Ward Code</th>
                  <th className="py-3 px-6">Room Type</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6">Patient Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredBeds.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-xs text-gray-400 italic">No beds found matching this filter.</td></tr>
                ) : (
                  filteredBeds.map((b, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-[#061E8A]">{b.bedNumber}</td>
                      <td className="py-4 px-6 text-sm text-gray-800">{b.wardUnit}</td>
                      <td className="py-4 px-6 text-xs text-gray-500">{b.roomType || 'General'}</td>
                      <td className="py-4 px-6">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          (b.status || '').toLowerCase() === 'occupied' ? 'bg-blue-50 text-blue-700' :
                          (b.status || '').toLowerCase() === 'available' || (b.status || '').toLowerCase() === 'vacant' ? 'bg-green-50 text-green-700' :
                          'bg-gray-50 text-gray-700'
                        }`}>
                          {b.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-700">{b.patientName || <span className="text-gray-400 italic">--</span>}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {/* STAFF_ASSIGNED Table */}
          {activeTab === 'STAFF_ASSIGNED' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                  <th className="py-3 px-6">Ward Code</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Shift</th>
                  <th className="py-3 px-6 text-center">Nurse Count</th>
                  <th className="py-3 px-6">Assigned Nurses (ID - Name)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {staffAssignedGroups.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-xs text-gray-400 italic">No staff assigned today.</td></tr>
                ) : (
                  staffAssignedGroups.map((g, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-[#061E8A]">{g.wardCode}</td>
                      <td className="py-4 px-6 text-sm text-gray-800">{todayStr}</td>
                      <td className="py-4 px-6 text-sm text-gray-800">{g.shiftLabel || `Shift ${g.shiftId}`}</td>
                      <td className="py-4 px-6 text-sm text-gray-700 text-center font-bold">{g.nurses.length}</td>
                      <td className="py-4 px-6 text-xs text-gray-600">
                        <ul className="list-disc pl-4">
                          {g.nurses.map((n, idx) => (
                            <li key={idx} className={n.workType === 'In-charge' ? 'text-[#061E8A] font-bold' : ''}>
                              {n.id} - {n.name} {n.workType === 'In-charge' ? '(In-charge)' : ''}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {/* NEEDS_INCHARGE Table */}
          {activeTab === 'NEEDS_INCHARGE' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                  <th className="py-3 px-6">Ward Code</th>
                  <th className="py-3 px-6">Ward Name</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6">Shift</th>
                  <th className="py-3 px-6 text-center">Assigned Staff Count</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {needsInchargeData.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-xs text-gray-400 italic">All active wards have an In-charge assigned!</td></tr>
                ) : (
                  needsInchargeData.map((row, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-red-600">{row.wardCode}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-gray-800">{row.wardName}</td>
                      <td className="py-4 px-6 text-sm text-gray-700">{row.date}</td>
                      <td className="py-4 px-6 text-sm text-gray-700">{row.shiftLabel || `Shift ${row.shiftId}`}</td>
                      <td className="py-4 px-6 text-sm text-gray-700 text-center font-bold">{row.assignedStaffCount}</td>
                      <td className="py-4 px-6 text-right">
                        <button 
                          onClick={() => navigate(`/nurse/head-nurse/ward-incharge?wardCode=${row.wardCode}&date=${row.date}&shiftId=${row.shiftId}`)}
                          className="inline-flex items-center justify-center px-4 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-lg text-xs font-bold transition-all"
                        >
                          Assign In-charge <ChevronRight size={14} className="ml-1" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
