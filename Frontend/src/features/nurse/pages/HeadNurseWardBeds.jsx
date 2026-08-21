import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BedDouble, CheckCircle2, Users, AlertTriangle, ChevronRight, LayoutDashboard } from "lucide-react";
import { getHeadNurseDashboard, getNurseBeds, getHeadNurseOnDuty } from "../../../services/nurseService";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";

export default function HeadNurseWardBeds() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [bedsData, setBedsData] = useState([]);
  const [onDutyData, setOnDutyData] = useState([]);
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
        const [dashRes, bedsRes, onDutyRes] = await Promise.all([
          getHeadNurseDashboard(todayStr),
          getNurseBeds(),
          getHeadNurseOnDuty(todayStr)
        ]);
        
        const dashData = dashRes.data;
        setDashboardData(dashData);
        
        // Filter beds structurally using roomCategory
        const inpatientBeds = bedsRes.data.filter(b => 
          b.roomCategory === 'Inpatient' || b.roomCategory === 'ICU'
        );
        setBedsData(inpatientBeds);
        setOnDutyData(onDutyRes.data || []);
      } catch (err) {
        console.error("Failed to load Head Nurse ward coverage data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [todayStr]);

  const coverageStats = useMemo(() => {
    if (!dashboardData) return { totalWards: 0, wardsWithStaff: 0, totalBeds: 0, occupiedBeds: 0, availableBeds: 0, coverageData: [] };

    const totalBeds = bedsData.length;
    const occupiedBeds = bedsData.filter(b => (b.status || "").toLowerCase() === "occupied").length;
    const availableBeds = bedsData.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;

    let wardsWithStaff = 0;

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
        <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-[#061E8A] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      <NursePageHeader 
        title="Clinical Area & Room Coverage"
        subtitle="Overview of ward occupancy and staff assignments."
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-5">
        <div 
          onClick={() => setActiveTab('TOTAL_WARDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'TOTAL_WARDS' ? 'ring-2 ring-[#061E8A] bg-[#EAF6FF] border-[#061E8A]' : 'bg-white hover:bg-slate-50 border-slate-200'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <BedDouble size={18} className="text-[#061E8A]" />
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Wards</p>
          </div>
          <p className="text-3xl font-black text-[#061E8A]">{coverageStats.totalWards}</p>
        </div>

        <div 
          onClick={() => setActiveTab('TOTAL_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'TOTAL_BEDS' ? 'ring-2 ring-slate-600 bg-slate-100 border-slate-600' : 'bg-white hover:bg-slate-50 border-slate-200'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <BedDouble size={18} className="text-slate-600" />
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Rooms</p>
          </div>
          <p className="text-3xl font-black text-slate-800">{coverageStats.totalBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('OCCUPIED_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'OCCUPIED_BEDS' ? 'ring-2 ring-blue-600 bg-blue-50 border-blue-600' : 'bg-white hover:bg-blue-50/50 border-slate-200'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Users size={18} className="text-blue-600" />
            <p className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Occupied Rooms</p>
          </div>
          <p className="text-3xl font-black text-blue-700">{coverageStats.occupiedBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('AVAILABLE_BEDS')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'AVAILABLE_BEDS' ? 'ring-2 ring-emerald-600 bg-emerald-50 border-emerald-600' : 'bg-white hover:bg-emerald-50/50 border-slate-200'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Available Rooms</p>
          </div>
          <p className="text-3xl font-black text-emerald-700">{coverageStats.availableBeds}</p>
        </div>

        <div 
          onClick={() => setActiveTab('STAFF_ASSIGNED')}
          className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${activeTab === 'STAFF_ASSIGNED' ? 'ring-2 ring-[#061E8A] bg-[#EAF6FF] border-[#061E8A]' : 'bg-white hover:bg-slate-50 border-slate-200'}`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Users size={18} className="text-[#061E8A]" />
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Staff Assigned</p>
          </div>
          <p className="text-3xl font-black text-[#061E8A]">{coverageStats.wardsWithStaff}</p>
          <p className="text-[10px] font-semibold text-slate-500 mt-1 uppercase tracking-wider">Wards today</p>
        </div>
      </div>

      {/* Dynamic Detail Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800">
            {activeTab === 'TOTAL_WARDS' && "Real-Time Ward Coverage"}
            {activeTab === 'TOTAL_BEDS' && "All Facility Beds"}
            {activeTab === 'OCCUPIED_BEDS' && "Occupied Rooms Details"}
            {activeTab === 'AVAILABLE_BEDS' && "Available Rooms Details"}
            {activeTab === 'STAFF_ASSIGNED' && "Wards with Active Staff Today"}
          </h2>
        </div>
        <div className="overflow-x-auto">
          
          {/* TOTAL_WARDS Table */}
          {activeTab === 'TOTAL_WARDS' && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-white">
                  <th className="py-4 px-6">Ward Code</th>
                  <th className="py-4 px-6">Ward Name</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6 text-center">Total Rooms</th>
                  <th className="py-4 px-6 text-center">Occupied</th>
                  <th className="py-4 px-6 text-center">Available</th>
                  <th className="py-4 px-6 text-center">Assigned Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coverageStats.coverageData.length === 0 ? (
                  <tr><td colSpan={7} className="py-12"><NurseEmptyState icon={LayoutDashboard} title="No Wards" description="No ward records found for this clinical area." /></td></tr>
                ) : (
                  coverageStats.coverageData.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-[#061E8A]">{row.wardCode}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-slate-800">{row.wardName}</td>
                      <td className="py-4 px-6 text-xs font-semibold text-slate-500 uppercase tracking-wider">Inpatient Ward</td>
                      <td className="py-4 px-6 text-sm text-slate-700 text-center font-bold">{row.totalBeds}</td>
                      <td className="py-4 px-6 text-sm text-blue-600 text-center font-bold">{row.occupiedBeds}</td>
                      <td className="py-4 px-6 text-sm text-emerald-600 text-center font-bold">{row.availableBeds}</td>
                      <td className="py-4 px-6 text-sm text-slate-700 text-center font-bold">{row.assignedNursesCount}</td>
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
                <tr className="border-b border-slate-200 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-white">
                  <th className="py-4 px-6">Room Number</th>
                  <th className="py-4 px-6">Ward Code</th>
                  <th className="py-4 px-6">Room Type</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6">Patient Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBeds.length === 0 ? (
                  <tr><td colSpan={5} className="py-12"><NurseEmptyState icon={BedDouble} title="No Beds" description="No beds found matching this filter." /></td></tr>
                ) : (
                  filteredBeds.map((b, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-slate-900">{b.bedNumber}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-slate-700">{b.wardUnit}</td>
                      <td className="py-4 px-6 text-xs font-semibold text-slate-500">{b.roomType || 'General'}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-block ${
                          (b.status || '').toLowerCase() === 'occupied' ? 'bg-blue-100 text-blue-800' :
                          (b.status || '').toLowerCase() === 'available' || (b.status || '').toLowerCase() === 'vacant' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {b.status || 'Unknown'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-sm font-semibold text-slate-700">{b.patientName || <span className="text-slate-400 italic">--</span>}</td>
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
                <tr className="border-b border-slate-200 text-left text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-white">
                  <th className="py-4 px-6">Ward Code</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Shift</th>
                  <th className="py-4 px-6 text-center">Nurse Count</th>
                  <th className="py-4 px-6">Assigned Nurses (ID - Name)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffAssignedGroups.length === 0 ? (
                  <tr><td colSpan={5} className="py-12"><NurseEmptyState icon={Users} title="No Staff" description="No staff assigned today." /></td></tr>
                ) : (
                  staffAssignedGroups.map((g, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-6 text-sm font-bold text-[#061E8A]">{g.wardCode}</td>
                      <td className="py-4 px-6 text-sm font-semibold text-slate-700">{todayStr}</td>
                      <td className="py-4 px-6 text-sm font-bold text-slate-800">{g.shiftLabel || `Shift ${g.shiftId}`}</td>
                      <td className="py-4 px-6 text-sm text-slate-700 text-center font-bold">{g.nurses.length}</td>
                      <td className="py-4 px-6 text-xs font-semibold text-slate-600">
                        <ul className="list-disc pl-4 space-y-1">
                          {g.nurses.map((n, idx) => (
                            <li key={idx}>
                              {n.id} - {n.name}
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

        </div>
      </div>
    </div>
  );
}
