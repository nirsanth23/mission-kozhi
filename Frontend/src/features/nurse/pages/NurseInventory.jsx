import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Users, AlertTriangle, LogOut, Printer, ArrowRightLeft,
  Heart, Eye, MoreVertical, ChevronLeft, ChevronRight, Package, Scissors, RotateCcw
} from "lucide-react";
import { getNursePatients, getOnCallPhysicians, getNurseInventory, returnNurseEquipment } from "../../../services/nurseService";
import toast from "react-hot-toast";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";

export default function NurseInventory() {
  const navigate = useNavigate();
  const modal = useModal();
  const [activeFilter, setActiveFilter] = useState("All Patients");
  const [currentPage, setCurrentPage] = useState(1);
  const [allPatients, setAllPatients] = useState([]);
  const [myPatients, setMyPatients] = useState([]);
  const [onCallDoctors, setOnCallDoctors] = useState([]);
  const [wardInventory, setWardInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  const filters = ["All Patients", "My Patients", "Critical Care", "Pending Discharges", "Post-op"];

  const getSession = () => {
    return JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const session = getSession();
      const username = session.username || "nurse";
      
      const [allRes, myRes, doctorsRes, inventoryRes] = await Promise.all([
        getNursePatients(),
        getNursePatients(username),
        getOnCallPhysicians(),
        getNurseInventory()
      ]);
      
      setAllPatients(allRes.data);
      setMyPatients(myRes.data);
      setOnCallDoctors(doctorsRes.data);
      setWardInventory(inventoryRes.data || []);
    } catch (error) {
      console.error("Failed to fetch ward/vitals data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePrintRoundReport = () => {
    window.print();
  };

  const handlePrepareHandoverNotes = async () => {
    const notes = await modal.prompt({
      title: "Shift Handover Notes",
      message: "Enter shift handover notes (status updates, medication changes, pending labs):",
      confirmText: "Save Notes"
    });
    if (notes) {
      toast.success("Handover notes prepared and saved!");
    }
  };

  const equipmentInventory = useMemo(() => {
    return (wardInventory || []).filter(item => String(item.category || "").trim().toLowerCase() === "equipment");
  }, [wardInventory]);

  const handleReturnEquipment = async (item) => {
    const availableQty = Number(item.currentStock) || 0;
    if (availableQty <= 0) {
      toast.error("No equipment stock available to return.");
      return;
    }

    const value = await modal.prompt({
      title: "Mark as Returned",
      message: `Enter quantity of ${item.itemName} to return back to central inventory. Available: ${availableQty}`,
      defaultValue: "1",
      confirmText: "Mark as Returned"
    });

    if (value === null) return;
    const qty = Number(value);
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error("Return quantity must be greater than zero.");
      return;
    }
    if (qty > availableQty) {
      toast.error(`Cannot return more than available stock (${availableQty}).`);
      return;
    }

    try {
      const res = await returnNurseEquipment(item.id, qty);
      setWardInventory(prev => prev.map(row => row.id === item.id ? res.data : row));
      toast.success(`${qty} ${item.itemName} returned to central inventory and restocked successfully.`);
    } catch (error) {
      const message = error.response?.data || "Failed to mark as returned.";
      toast.error(message);
    }
  };

  const patientRows = useMemo(() => {
    let list = [];
    if (activeFilter === "All Patients") {
      list = allPatients;
    } else if (activeFilter === "My Patients") {
      list = myPatients;
    } else if (activeFilter === "Critical Care") {
      list = allPatients.filter(p => {
        const stat = (p.status || "").toLowerCase();
        return stat === "critical" || stat === "urgent" || stat === "high alert";
      });
    } else if (activeFilter === "Pending Discharges") {
      list = allPatients.filter(p => {
        const stat = (p.status || "").toLowerCase();
        return stat.includes("discharge");
      });
    } else if (activeFilter === "Post-op") {
      list = allPatients.filter(p => {
        const stat = (p.status || "").toLowerCase();
        return stat.includes("post-op") || stat.includes("observation");
      });
    }

    return list.map(p => {
      const name = p.patientName || "Unknown Patient";
      const initials = name.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2);
      
      const hrVal = parseInt(p.vitals?.hr) || 0;
      const hrCritical = hrVal > 100 || hrVal < 60;
      
      const spo2Val = parseInt(p.vitals?.spo2) || 100;
      const spo2Warn = spo2Val < 95;

      const stat = p.status || "Stable";
      let statusColor = "bg-gray-100 text-gray-700";
      const statLower = stat.toLowerCase();
      if (statLower === "critical" || statLower === "urgent") {
        statusColor = "bg-red-100 text-red-700";
      } else if (statLower === "stable" || statLower === "normal") {
        statusColor = "bg-green-100 text-green-700";
      } else if (statLower.includes("post-op") || statLower.includes("observation")) {
        statusColor = "bg-blue-100 text-blue-700";
      }

      // Consistent colors based on initials length/value
      const colors = ["bg-[#061E8A]", "bg-green-600", "bg-blue-500", "bg-purple-500", "bg-orange-500"];
      const colorIndex = name.charCodeAt(0) % colors.length;

      return {
        id: p.patientId,
        name,
        initials,
        color: colors[colorIndex],
        room: p.room ? `Ward ${p.room} - Bed ${p.bed || 'N/A'}` : "N/A",
        hr: p.vitals?.hr || "-",
        hrCritical,
        bp: p.vitals?.bp || "-",
        spo2: p.vitals?.spo2 ? (p.vitals.spo2.includes('%') ? p.vitals.spo2 : `${p.vitals.spo2}%`) : "-",
        spo2Warn,
        status: stat,
        statusColor
      };
    });
  }, [allPatients, myPatients, activeFilter]);

  // Stat calculations
  const stats = useMemo(() => {
    const total = allPatients.length;
    const critical = allPatients.filter(p => {
      const stat = (p.status || "").toLowerCase();
      return stat === "critical" || stat === "urgent" || stat === "high alert";
    }).length;
    const pendingDischarge = allPatients.filter(p => {
      const stat = (p.status || "").toLowerCase();
      return stat.includes("discharge");
    }).length;

    return { total, critical, pendingDischarge };
  }, [allPatients]);

  // Paginated Rows (4 items per page)
  const itemsPerPage = 4;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return patientRows.slice(start, start + itemsPerPage);
  }, [patientRows, currentPage]);

  const totalPages = Math.ceil(patientRows.length / itemsPerPage) || 1;

  // Staff Cards derived from doctors
  const staffCards = useMemo(() => {
    // Take up to 2 doctors
    return onCallDoctors.slice(0, 2).map((doc, idx) => ({
      name: doc.name,
      role: `${doc.specialty} • ${doc.status}`,
      image: idx === 0 
        ? "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=80&h=80&fit=crop"
        : "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=80&h=80&fit=crop"
    }));
  }, [onCallDoctors]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6">
        {/* ─── Header ─── */}
        <div className="flex justify-between items-start mb-2">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight">Resources Hub</h1>
            <p className="text-sm text-gray-400 mt-1">Floor 4: Cardiology & Critical Care Unit</p>
          </div>
          <div className="flex gap-3">
            <button onClick={handlePrintRoundReport} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#061E8A] text-[#061E8A] text-sm font-bold hover:bg-blue-50 transition">
              <Printer size={16} /> Print Daily Round Report
            </button>
            <button onClick={() => navigate("/nurse/beds")} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition">
              <ArrowRightLeft size={16} /> Manage Patient Transfer
            </button>
          </div>
        </div>

        {/* ─── Top Navigation ─── */}
        <div className="flex flex-wrap gap-3 mb-4 pb-3 border-b border-gray-100">
          <Link to="/nurse/inventory" className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg font-bold text-sm">
            <Package size={16} /> Inventory & Resources
          </Link>
          <Link to="/nurse/emergency-beds" className="flex items-center gap-2 px-4 py-2 text-gray-500 hover:bg-gray-50 hover:text-gray-700 rounded-lg font-bold text-sm transition-colors">
            <AlertTriangle size={16} /> Emergency Beds
          </Link>
          <Link to="/nurse/ot-schedule" className="flex items-center gap-2 px-4 py-2 text-gray-500 hover:bg-gray-50 hover:text-gray-700 rounded-lg font-bold text-sm transition-colors">
            <Scissors size={16} /> OT Schedule
          </Link>
        </div>

        {/* ─── Returnable Equipment ─── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-gray-900">Equipment Returns</h2>
              <p className="text-xs text-gray-400 font-semibold mt-0.5">Return reusable equipment back to admin store after use.</p>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-blue-50 text-[#061E8A]">
              Equipment Only
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="py-3 px-6">Equipment</th>
                  <th className="py-3 px-6">Location</th>
                  <th className="py-3 px-6">Available</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {equipmentInventory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-xs text-gray-400 italic">
                      No returnable equipment currently assigned to this unit.
                    </td>
                  </tr>
                ) : (
                  equipmentInventory.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition">
                      <td className="py-4 px-6">
                        <p className="text-sm font-bold text-gray-900">{item.itemName}</p>
                        <p className="text-[10px] text-gray-400">Reusable equipment</p>
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-600">{item.location || "Nurse Unit"}</td>
                      <td className="py-4 px-6 text-sm font-black text-[#061E8A]">{item.currentStock || 0}</td>
                      <td className="py-4 px-6">
                        <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700">
                          {item.status || "In Stock"}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleReturnEquipment(item)}
                          disabled={(Number(item.currentStock) || 0) <= 0}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#061E8A] text-white text-xs font-bold hover:bg-[#041B83] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-xs cursor-pointer"
                        >
                          <RotateCcw size={13} /> Mark as Returned
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ─── Top Row: 3 Stat Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Patient Count */}
          <div 
            onClick={() => { setActiveFilter("All Patients"); setCurrentPage(1); }}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${activeFilter === "All Patients" ? "border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]" : "bg-white border-gray-100"}`}
          >
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <Users size={18} className="text-[#061E8A]" />
              </div>
              <span className="text-xs text-gray-400 font-semibold">Active Caseload</span>
            </div>
            <div className="flex items-baseline gap-1 mt-3">
              <span className="text-3xl font-black text-[#041B83]">{stats.total}</span>
              <span className="text-xl text-gray-400 font-bold"> Patients</span>
            </div>
            <p className="text-xs text-gray-400 font-semibold mt-1">Total Patient Count</p>
          </div>

          {/* Critical Care Alerts */}
          <div 
            onClick={() => { setActiveFilter(activeFilter === "Critical Care" ? "All Patients" : "Critical Care"); setCurrentPage(1); }}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${activeFilter === "Critical Care" ? "border-[#C92A2A] bg-red-50 ring-1 ring-[#C92A2A]" : "bg-white border-red-100"}`}
          >
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center">
                <AlertTriangle size={18} className="text-[#C92A2A]" />
              </div>
              <span className="bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Urgent</span>
            </div>
            <p className="text-3xl font-black text-[#C92A2A] mt-3">
              {stats.critical < 10 ? `0${stats.critical}` : stats.critical}
            </p>
            <p className="text-xs text-[#C92A2A] font-semibold mt-1">Critical Care Alerts</p>
          </div>

          {/* Pending Discharges */}
          <div 
            onClick={() => { setActiveFilter(activeFilter === "Pending Discharges" ? "All Patients" : "Pending Discharges"); setCurrentPage(1); }}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${activeFilter === "Pending Discharges" ? "border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]" : "bg-white border-gray-100"}`}
          >
            <div className="flex justify-between items-start">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <LogOut size={18} className="text-[#061E8A]" />
              </div>
              <span className="text-xs text-gray-400 font-semibold">Active Checks</span>
            </div>
            <p className="text-3xl font-black text-[#041B83] mt-3">
              {stats.pendingDischarge < 10 ? `0${stats.pendingDischarge}` : stats.pendingDischarge}
            </p>
            <p className="text-xs text-gray-400 font-semibold mt-1">Pending Discharges</p>
          </div>
        </div>

        {/* ─── Quick Filters ─── */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-gray-500">Quick Filters:</span>
            {filters.map(f => (
              <button
                key={f}
                onClick={() => { setActiveFilter(f); setCurrentPage(1); }}
                className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeFilter === f
                    ? "bg-[#061E8A] text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                } ${f === "Critical Care" && activeFilter !== f ? "flex items-center gap-1.5" : ""}`}
              >
                {f === "Critical Care" && <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />}
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 font-semibold">
            <span>Sort by:</span>
            <select className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold outline-none bg-white">
              <option>Room Number</option>
              <option>Patient Name</option>
              <option>Status</option>
            </select>
          </div>
        </div>

        {/* ─── Patient Vitals Table ─── */}
        {loading ? (
          <div className="flex justify-center items-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <p className="text-[#061E8A] font-semibold animate-pulse">Loading active patient vitals...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    <th className="py-3 px-6">Patient / ID</th>
                    <th className="py-3 px-6">Room</th>
                    <th className="py-3 px-6">Heart Rate (BPM)</th>
                    <th className="py-3 px-6">Blood Pressure</th>
                    <th className="py-3 px-6">SpO2 (%)</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-xs text-gray-400 italic">No patients match the selected filter.</td>
                    </tr>
                  ) : (
                    paginatedRows.map((p, i) => (
                      <tr key={i} className="hover:bg-gray-50/50 transition">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-full ${p.color} flex items-center justify-center text-white text-xs font-bold`}>
                              {p.initials}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-gray-900">{p.name}</p>
                              <p className="text-[10px] text-gray-400">{p.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600">{p.room}</td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1.5">
                            <Heart size={14} className={p.hrCritical ? "text-red-500 fill-red-500" : "text-gray-400"} />
                            <span className={`text-sm font-bold ${p.hrCritical ? 'text-red-600' : 'text-gray-700'}`}>{p.hr}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-700">{p.bp}</td>
                        <td className={`py-4 px-6 text-sm font-bold ${p.spo2Warn ? 'text-orange-500' : 'text-gray-700'}`}>{p.spo2}</td>
                        <td className="py-4 px-6">
                          <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${p.statusColor}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <button className="text-gray-400 hover:text-[#061E8A]"><Eye size={16} /></button>
                            <button className="text-gray-400 hover:text-gray-600"><MoreVertical size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center px-6 py-3 border-t border-gray-100">
              <p className="text-xs text-gray-400 font-semibold">
                Showing {paginatedRows.length} of {patientRows.length} patients
              </p>
              <div className="flex items-center gap-1">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft size={14} className="text-gray-400" />
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition ${
                      currentPage === page ? "bg-[#061E8A] text-white" : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronRight size={14} className="text-gray-400" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── Bottom: Staffing + Shift Progress (8:4) ─── */}
        {!loading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Ward Staffing & Assignments */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <h2 className="text-base font-black text-gray-900 mb-4">Ward Staffing & Assignments</h2>
                <div className="grid grid-cols-2 gap-4">
                  {staffCards.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">No on-duty physicians logged currently.</p>
                  ) : (
                    staffCards.map((staff, i) => (
                      <div key={i} className="flex items-center gap-3 bg-[#F8FAFC] rounded-xl p-4 border border-gray-100">
                        <img src={staff.image} alt={staff.name} className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                        <div>
                          <p className="text-sm font-bold text-[#061E8A]">{staff.name}</p>
                          <p className="text-[10px] text-gray-400 font-medium">{staff.role}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Shift Progress */}
            <div className="lg:col-span-4">
              <div className="bg-gradient-to-br from-[#061E8A] to-[#041B83] text-white rounded-2xl p-6 shadow-sm">
                <h3 className="text-sm font-bold text-white/70">Shift Progress</h3>
                <p className="text-3xl font-black mt-1">Active Duty</p>
                <p className="text-xs text-white/60 mt-2">Next handover: 07:00 PM</p>
                <button onClick={handlePrepareHandoverNotes} className="w-full mt-5 py-3 rounded-xl bg-white text-[#061E8A] text-xs font-bold shadow-md hover:bg-gray-100 active:scale-95 transition">
                  Prepare Handover Notes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </NurseLayout>
  );
}
