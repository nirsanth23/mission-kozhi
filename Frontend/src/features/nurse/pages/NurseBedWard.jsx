import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BedDouble, CheckCircle2, LogOut, AlertTriangle,
  ZoomIn, ZoomOut, UserPlus, ArrowRightLeft, Wrench,
  Eye, MoreVertical, ClipboardCheck, FileEdit, XCircle, Info, X,
  HeartPulse, Stethoscope, FileText, User, Activity, Users
} from "lucide-react";
import nurseService, { getNurseBeds, getWardContextRooms, getWardContextPatients, assignPatientBed, movePatientBed } from "../../../services/nurseService";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";
import NurseDutyBlock from "../components/NurseDutyBlock";
import NursePageHeader from "../components/common/NursePageHeader";
import NurseEmptyState from "../components/common/NurseEmptyState";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseWardBeds from "./HeadNurseWardBeds";
import NurseConfirmModal from "../component/common/NurseConfirmModal";
import { customSwal } from "../../../utils/customSwal";

export default function NurseBedWard() {
  const {  assignmentType , nurseContext } = useNurseProfile();

  if (assignmentType === "HEAD_NURSE") {
    return (
      <NurseLayout>
        <HeadNurseWardBeds />
      </NurseLayout>
    );
  }

  return <NurseBedWardInternal />;
}

function NurseBedWardInternal() {
  const navigate = useNavigate();
  const modal = useModal();
  const { assignmentType, hasReliableContext, assignedWardCode, nurseContext } = useNurseProfile();

  const [beds, setBeds] = useState([]);
  const [inpatients, setInpatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [zoomScale, setZoomScale] = useState(1);
  const [bedFilter, setBedFilter] = useState("ALL");

  // Actions and Transfer State
  const [showContextMenu, setShowContextMenu] = useState(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedPatientForDetails, setSelectedPatientForDetails] = useState(null);
  const [selectedTransferBed, setSelectedTransferBed] = useState(null);
  const [toWard, setToWard] = useState("");
  const [toBed, setToBed] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [transferDate, setTransferDate] = useState("11/20/2024");
  const [transferTime, setTransferTime] = useState("02:30 PM");
  const [transferType, setTransferType] = useState("Internal Ward Transfer");
      const [cancelAdmissionTarget, setCancelAdmissionTarget] = useState(null);
    const [assigningBed, setAssigningBed] = useState(null);
    const [selectedUnassignedPatient, setSelectedUnassignedPatient] = useState("");
    const [assignBedLoading, setAssignBedLoading] = useState(false);

    const unassignedPatients = useMemo(() => {
      return inpatients.filter(p => !p.bed || p.bed.toString().trim() === '');
    }, [inpatients]);

    const handleAssignBed = async () => {
      if (!selectedUnassignedPatient) {
        customSwal.fire({ title: 'Error', text: "Please select a patient to assign", icon: 'error' });
        return;
      }
      setAssignBedLoading(true);
      try {
        await assignPatientBed(selectedUnassignedPatient, { bed: assigningBed.bedNumber.toString() });
        customSwal.fire({ title: 'Success', text: "Bed assigned successfully", icon: 'success' });
        dispatchNotification();
        setAssigningBed(null);
        setSelectedUnassignedPatient("");
        fetchData();
      } catch (error) {
        console.error(error);
        customSwal.fire({ title: 'Error', text: error.response?.data?.message || error.response?.data?.error || "Failed to assign bed", icon: 'error' });
      } finally {
        setAssignBedLoading(false);
      }
    };

  const dispatchNotification = () => window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));

  const getSession = () => {
    return JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
  };

  const fetchData = async () => {
    if (!assignedWardCode) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

      let bedsPromise;
      if (hasReliableContext && (
        assignmentType === 'WARD_NURSE' || 
        assignmentType === 'STAFF_NURSE' || 
        assignmentType === 'WARD_INCHARGE_NURSE' ||
        assignmentType === 'ICU_NURSE' ||
        assignmentType === 'ICU_INCHARGE_NURSE'
      )) {
        bedsPromise = getWardContextRooms();
      } else {
        bedsPromise = getNurseBeds();
      }

      const [bedsRes, inpatientsRes] = await Promise.all([
        bedsPromise,
        getWardContextPatients()
      ]);
      setBeds(bedsRes.data);
      setInpatients(inpatientsRes.data.filter(p => p.status !== "DISCHARGED"));
    } catch (error) {
      console.error("Failed to fetch bed ward data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') return;
    fetchData();
  }, []);

  const wardsList = useMemo(() => {
    return [...new Set(beds.map(b => b.wardUnit))];
  }, [beds]);

  const bedsInSelectedWard = useMemo(() => {
    if (!toWard) return [];
    return beds.filter(b => b.wardUnit === toWard && ((b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant"));
  }, [beds, toWard]);

  // Bed grid data
  const bedData = useMemo(() => {
    return beds.map(b => {
      const isOccupied = (b.status || "").toLowerCase() === "occupied";
      const isUrgent = (b.status || "").toLowerCase() === "urgent" || (b.status || "").toLowerCase() === "critical";
      const isAvailable = (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant";
      const isDischarging = (b.status || "").toLowerCase() === "retained" || (b.status || "").toLowerCase() === "pending discharge" || (b.status || "").toLowerCase() === "reserved";

      let status = "available";
      if (isOccupied) status = "occupied";
      else if (isUrgent) status = "urgent";
      else if (isDischarging) status = "discharging";

      let detail = null;
      if (isUrgent) detail = "URGENT ACTION";
      else if (isDischarging) detail = "DISCHARGE PROC.";
      else if (isOccupied) detail = b.diagnosis || null;

      return {
        ...b,
        bedCode: b.wardUnit + "-" + b.bedNumber,
        patient: b.patientName || null,
        status,
        detail,
        icon: isUrgent ? "alert" : isDischarging ? "exit" : "bed"
      };
    });
  }, [beds]);

  const filteredBedData = useMemo(() => {
    if (bedFilter === "ALL") return bedData;
    return bedData.filter(b => b.status === bedFilter);
  }, [bedData, bedFilter]);

  // Dynamic statistics computation
  const stats = useMemo(() => {
    const total = beds.length;
    if (total === 0) return { pct: "0%", total: 0, occupied: 0, available: 0, discharging: 0, urgent: 0 };
    const occupied = beds.filter(b => (b.status || "").toLowerCase() === "occupied").length;
    const urgent = beds.filter(b => (b.status || "").toLowerCase() === "urgent" || (b.status || "").toLowerCase() === "critical").length;
    const available = beds.filter(b => (b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant").length;
    const discharging = total - occupied - urgent - available;
    const pct = Math.round(((occupied + urgent) / total) * 100) + "%";
    return { pct, total, occupied: occupied + urgent, available, discharging, urgent };
  }, [beds]);

  // Recent transitions derived from inpatients admissions
  const transitions = useMemo(() => {
    const sorted = [...inpatients].sort((a, b) => new Date(b.admissionDate || 0) - new Date(a.admissionDate || 0));
    return sorted.slice(0, 3).map(p => ({
      type: "admission",
      icon: "user-plus",
      color: "bg-blue-100 text-blue-700 border-blue-200",
      title: p.bed ? `Admission: Bed ${p.bed}` : `Ward Admission`,
      desc: `Patient ${p.patientName} admitted by ${p.doctorName || "Attending Doctor"}`,
      time: p.admissionDate ? new Date(p.admissionDate).toLocaleDateString() : "Recently"
    }));
  }, [inpatients]);

  // Staff assignment overview derived dynamically
  const staffAssignments = useMemo(() => {
    return inpatients.map(p => {
      return {
        patientId: p.patientId,
        bed: p.bed || "Unassigned",
        patient: p.patientName,
        nurse: p.assignedNurse || "Primary Nurse",
        nurseInitials: "PN",
        doctor: p.doctorName || "Attending Doctor",
        doctorInitials: "AD",
        lastRounds: p.admissionDate ? new Date(p.admissionDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A"
      };
    });
  }, [inpatients]);

  const getBorderColor = (status) => {
    switch (status) {
      case "occupied": return "border-l-blue-600 border-blue-200";
      case "available": return "border-l-emerald-500 border-emerald-200";
      case "discharging": return "border-l-orange-400 border-orange-200";
      case "urgent": return "border-l-rose-600 border-rose-200";
      default: return "border-l-slate-300 border-slate-200";
    }
  };

  const getTextColor = (status) => {
    switch (status) {
      case "occupied": return "text-blue-700";
      case "available": return "text-emerald-700";
      case "discharging": return "text-orange-600";
      case "urgent": return "text-rose-700";
      default: return "text-slate-500";
    }
  };

  const handleContextAction = async (action, bed) => {
    setShowContextMenu(null);
    if (action === "details") {
      const p = inpatients.find(inp => (inp.bed || '').toString() === bed.bedNumber.toString());
      if (p) setSelectedPatientForDetails(p);
    } else if (action === "transfer") {
      setSelectedTransferBed(bed);
      setToWard(bed.wardUnit);
      setShowTransferModal(true);
    } else if (action === "discharge") {
      if (bed.patientId) {
        navigate(`/nurse/discharge-management?patientId=${bed.patientId}`);
      } else {
        customSwal.fire({ title: 'Error', text: "Patient ID not found for this bed.", icon: 'error' });
      }
    } else if (action === "vitals") {
      if (bed.patientId) {
        navigate(`/nurse/vitals/add/${bed.patientId}`);
      } else {
        navigate(`/nurse/vitals`);
      }
    } else if (action === "notes") {
      if (bed.patientId) {
        navigate(`/nurse/daily-notes?patientId=${bed.patientId}`);
      } else {
        navigate(`/nurse/daily-notes`);
      }
    } else if (action === "services") {
      if (bed.patient) {
        navigate(`/nurse/service-charges?patientId=${bed.patientId || bed.patient}`);
      } else {
        navigate(`/nurse/service-charges`);
      }
    } else if (action === "update") {
      const newDiag = await modal.prompt({
        title: "Update Diagnosis",
        message: `Enter updated diagnosis for ${bed.patient}:`,
        defaultValue: bed.diagnosis || "",
        confirmText: "Save"
      });
      if (newDiag !== null && newDiag !== bed.diagnosis) {
        if (!bed.inpatientId) {
          customSwal.fire({ title: 'Error', text: "Inpatient ID not found.", icon: 'error' });
          return;
        }
        const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
        try {
          const res = await nurseService.get(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { baseURL: '' });
          const currentInpatient = res.data;
          currentInpatient.diagnosis = newDiag;
          await nurseService.put(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, currentInpatient, { baseURL: '' });
          customSwal.fire({ title: 'Success', text: "Patient diagnosis updated successfully!", icon: 'success' });
          fetchData();
        } catch (err) {
          console.error("Failed to update case details:", err);
          customSwal.fire({ title: 'Error', text: "Failed to update case details.", icon: 'error' });
        }
      }
    } else if (action === "cancel") {
      setCancelAdmissionTarget(bed);
    }
  };

  const confirmCancelAdmissionAction = async (reason) => {
    if (!cancelAdmissionTarget) return;
    const bed = cancelAdmissionTarget;
    setCancelAdmissionTarget(null);

    if (!bed.inpatientId) {
      customSwal.fire({ title: 'Error', text: "Inpatient ID not found.", icon: 'error' });
      return;
    }
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    try {
      await nurseService.delete(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { baseURL: '' });
      customSwal.fire({ title: 'Success', text: "Admission cancelled successfully!", icon: 'success' });
      dispatchNotification();
      fetchData();
    } catch (err) {
      console.error("Failed to cancel admission:", err);
      customSwal.fire({ title: 'Error', text: "Failed to cancel admission.", icon: 'error' });
    }
  };

  const handleSaveTransfer = async () => {
    if (!selectedTransferBed || !toWard || !toBed) {
      customSwal.fire({ title: 'Error', text: "Please select destination ward and bed details.", icon: 'error' });
      return;
    }

    if (transferType === "Internal Ward Transfer") {
      try {
        await movePatientBed(selectedTransferBed.patientId, { toBed: toBed });
        customSwal.fire({ title: 'Success', text: "Patient moved successfully!", icon: 'success' });
        dispatchNotification();
        setShowTransferModal(false);
        fetchData();
        setSelectedTransferBed(null);
        setToWard("");
        setToBed("");
        setTransferReason("");
      } catch (e) {
        console.error("Move failed:", e);
        customSwal.fire({ title: 'Error', text: e.response?.data?.message || "Error moving patient", icon: 'error' });
      }
      return;
    }

    if (!transferReason.trim()) {
      customSwal.fire({ title: 'Error', text: "Please provide a reason for the transfer.", icon: 'error' });
      return;
    }
    
    const session = getSession();
    const username = session.username || "nurse";
    const payload = {
      patientId: selectedTransferBed.patientId,
      patientName: selectedTransferBed.patient,
      fromWard: selectedTransferBed.wardUnit,
      fromBed: String(selectedTransferBed.bedNumber),
      toWard: toWard,
      toBed: toBed,
      reason: transferReason,
      doctorApproved: true,
      transferredBy: username
    };

    try {
      await nurseService.post(`/transfers`, payload);
      customSwal.fire({ title: 'Success', text: "Transfer request saved successfully!", icon: 'success' });
      dispatchNotification();
      setShowTransferModal(false);
      fetchData();
      setSelectedTransferBed(null);
      setToWard("");
      setToBed("");
      setTransferReason("");
    } catch (e) {
      console.error("Transfer failed:", e);
      customSwal.fire({ title: 'Error', text: e.response?.data?.message || "Error processing transfer request", icon: 'error' });
    }
  };

  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== "ACTIVE") {
    return <NurseLayout><div className="p-8 max-w-7xl mx-auto space-y-6"><NurseDutyBlock /></div></NurseLayout>;
  }

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Ward & Beds Hub"
          subtitle="Manage ward beds, patient assignments, and transfers."
        />

        {/* Top Row: 4 Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {/* Total Occupancy */}
          <div
            onClick={() => setBedFilter(prev => prev === 'occupied' ? 'ALL' : 'occupied')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${bedFilter === 'occupied' ? 'border-[#061E8A] bg-[#EAF6FF] ring-1 ring-[#061E8A]' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
          >
            <div className="flex justify-between items-start mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100/50 flex items-center justify-center border border-blue-200">
                <BedDouble size={18} className="text-[#061E8A]" />
              </div>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider">Active</span>
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Occupancy</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-[#061E8A]">{stats.pct}</span>
              <span className="text-xs text-slate-500 font-semibold">{stats.occupied}/{stats.total} Beds</span>
            </div>
          </div>

          {/* Available Beds */}
          <div
            onClick={() => setBedFilter(prev => prev === 'available' ? 'ALL' : 'available')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${bedFilter === 'available' ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center mb-3 border border-emerald-200">
              <CheckCircle2 size={18} className="text-emerald-700" />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Available Beds</p>
            <p className="text-3xl font-black text-emerald-700 mt-1">{stats.available}</p>
          </div>

          {/* Pending Discharge */}
          <div
            onClick={() => setBedFilter(prev => prev === 'discharging' ? 'ALL' : 'discharging')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${bedFilter === 'discharging' ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
          >
            <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center mb-3 border border-orange-200">
              <LogOut size={18} className="text-orange-600" />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pending Discharge</p>
            <p className="text-3xl font-black text-orange-600 mt-1">{stats.discharging}</p>
          </div>

          {/* Critical Beds */}
          <div
            onClick={() => setBedFilter(prev => prev === 'urgent' ? 'ALL' : 'urgent')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer transition-all ${bedFilter === 'urgent' ? 'border-rose-600 bg-rose-50 ring-1 ring-rose-600' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
          >
            <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center mb-3 border border-rose-200">
              <AlertTriangle size={18} className="text-rose-600" />
            </div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Critical Beds</p>
            <p className="text-3xl font-black text-rose-700 mt-1">{stats.urgent}</p>
          </div>
        </div>

        {/* Middle: Ward Layout + Transitions (8:4) */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-[3px] border-[#061E8A] border-t-transparent"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Ward Layout */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <div className="flex justify-between items-center mb-1">
                  <h2 className="text-lg font-bold text-slate-900">Ward Beds</h2>
                </div>
                <p className="text-xs text-slate-500 font-semibold mb-4 uppercase tracking-wider">{wardsList.join(", ") || "Current Ward"} • Bed Coverage</p>

                {/* Legend */}
                <div className="flex flex-wrap gap-5 mb-6 text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-600 shadow-sm" /> Occupied</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm" /> Available</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-400 shadow-sm" /> Discharging</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-600 shadow-sm" /> Urgent</span>
                </div>

                {/* Bed Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 transition-transform duration-200 ease-out">
                  {filteredBedData.length === 0 ? (
                    <div className="col-span-full py-10">
                      <NurseEmptyState icon={BedDouble} title="No Beds Match Filter" description="Try selecting a different filter above." />
                    </div>
                  ) : (
                    filteredBedData.map(bed => (
                      <div
                        key={bed.id}
                        className={`relative rounded-xl border bg-slate-50 p-4 border-l-4 ${getBorderColor(bed.status)} hover:shadow-md transition-shadow min-h-[100px] flex flex-col ${showContextMenu === bed.bedCode ? 'z-[100]' : 'z-10'}`}
                      >
                        <div className="flex justify-between items-start">
                          <span className={`text-sm font-bold ${getTextColor(bed.status)}`}>{bed.bedCode}</span>
                          <div className="flex items-center gap-1.5">
                            {bed.icon === "bed" && <BedDouble size={16} className="text-slate-400" />}
                            {bed.icon === "exit" && <LogOut size={16} className="text-orange-400" />}
                            {bed.icon === "alert" && <AlertTriangle size={16} className="text-rose-600" />}
                            {bed.patient && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowContextMenu(showContextMenu === bed.bedCode ? null : bed.bedCode);
                                }}
                                className="text-slate-400 hover:text-slate-700 transition-colors p-1 hover:bg-slate-200 rounded-md ml-1"
                              >
                                <MoreVertical size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Context Menu overlay */}
                        {showContextMenu === bed.bedCode && (
                          <>
                            <div className="fixed inset-0 z-20" onClick={(e) => { e.stopPropagation(); setShowContextMenu(null); }} />
                            <div className="absolute right-0 top-10 z-30 bg-white rounded-xl shadow-xl border border-slate-200 py-2 w-48 text-left">
                              {[
                                { icon: User, label: "Patient Details", action: "details" },
                                { icon: ArrowRightLeft, label: "Bed Transfer", action: "transfer" },
                                { icon: ClipboardCheck, label: "Mark for Discharge", action: "discharge" },
                                { icon: FileEdit, label: "Update Case Details", action: "update" },
                                { icon: HeartPulse, label: "Vitals & Monitoring", action: "vitals" },
                                { icon: FileText, label: "Nursing Notes", action: "notes" },
                                { icon: Stethoscope, label: "Log Visit / Services", action: "services" },
                                { icon: XCircle, label: "Cancel Admission", action: "cancel", danger: true }
                              ].map((item, i) => {
                                const Icon = item.icon;
                                return (
                                  <button
                                    key={i}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleContextAction(item.action, bed);
                                    }}
                                    className={`flex items-center gap-3 w-full px-4 py-2 text-xs font-bold hover:bg-slate-50 transition-colors text-left ${item.danger ? "text-rose-600" : "text-slate-700"}`}
                                  >
                                    <Icon size={14} />
                                    {item.label}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}

                        <div className="mt-auto pt-3">
                          {bed.patient ? (
                            <>
                              <p className="text-sm font-bold text-slate-900 truncate">{bed.patient}</p>
                              {bed.detail && <p className={`text-[9px] font-bold uppercase tracking-wider mt-1 ${getTextColor(bed.status)}`}>{bed.detail}</p>}
                            </>
                          ) : bed.status === "available" ? (
                            <div className="flex items-center justify-between">
                              <p className={`text-xs font-bold ${getTextColor(bed.status)}`}>Available</p>
                              <button
                                onClick={(e) => { e.stopPropagation(); setAssigningBed(bed); setSelectedUnassignedPatient(""); }}
                                className="px-3 py-1.5 border border-emerald-200 rounded-lg text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors uppercase tracking-wider shadow-sm"
                              >
                                Assign
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right: Recent Transitions */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                  <h2 className="text-sm font-bold text-[#061E8A] uppercase tracking-wider flex items-center gap-2">
                    <Activity size={18} /> Recent Transitions
                  </h2>
                </div>

                <div className="p-6 space-y-4">
                  {transitions.length === 0 ? (
                    <NurseEmptyState icon={ArrowRightLeft} title="No Transitions" description="No recent patient movements." />
                  ) : (
                    transitions.map((t, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${t.color}`}>
                          {t.type === "admission" && <UserPlus size={18} />}
                          {t.type === "transfer" && <ArrowRightLeft size={18} />}
                          {t.type === "maintenance" && <Wrench size={18} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900">{t.title}</p>
                          <p className="text-xs text-slate-600 font-medium mt-0.5">{t.desc}</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">{t.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom: Staff Assignment Overview */}
        {!loading && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-bold text-[#061E8A] uppercase tracking-wider">Staff Assignment Overview</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-white">
                    <th className="py-4 px-6">Bed No.</th>
                    <th className="py-4 px-6">Patient Name</th>
                    <th className="py-4 px-6">Attending Doctor</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center">
                        <NurseEmptyState icon={Users} title="No Assignments" description="No staff assignments configured." />
                      </td>
                    </tr>
                  ) : (
                    staffAssignments.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 text-sm font-bold text-slate-900">{row.bed}</td>
                        <td className="py-4 px-6 text-sm font-semibold text-slate-700">{row.patient}</td>
                        <td className="py-4 px-6 text-sm font-semibold text-slate-700">{row.doctor}</td>
                        <td className="py-4 px-6 text-right">
                          <button 
                            onClick={() => {
                              const p = inpatients.find(inp => inp.patientId === row.patientId);
                              if (p) setSelectedPatientForDetails(p);
                            }}
                            className="text-xs font-bold text-[#061E8A] hover:text-[#04155f] transition-colors bg-[#EAF6FF] px-3 py-1.5 rounded-lg border border-blue-100 shadow-sm inline-flex items-center gap-1.5"
                          >
                            <Eye size={14} /> View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Assign Bed Modal */}
      {assigningBed && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[2000] transition-opacity" onClick={() => setAssigningBed(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-[2001] p-4 pointer-events-none">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 pointer-events-auto">
              <div className="bg-[#061E8A] text-white px-6 py-4 flex justify-between items-center">
                <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                  <BedDouble size={18} /> Assign Bed {assigningBed.bedNumber}
                </h3>
                <button onClick={() => setAssigningBed(null)} className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <p className="text-sm font-medium text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  Select an unassigned patient from your ward to admit to this bed.
                </p>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Unassigned Patients</label>
                  <select 
                    value={selectedUnassignedPatient} 
                    onChange={(e) => setSelectedUnassignedPatient(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm font-bold text-slate-700"
                  >
                    <option value="">-- Select Patient --</option>
                    {unassignedPatients.map(p => (
                      <option key={p.patientId} value={p.patientId}>{p.patientName} - {p.patientId}</option>
                    ))}
                  </select>
                  {unassignedPatients.length === 0 && (
                    <p className="text-xs text-rose-500 font-bold mt-2">No unassigned patients available in your ward.</p>
                  )}
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                <button 
                  onClick={() => setAssigningBed(null)}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors"
                  disabled={assignBedLoading}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAssignBed}
                  disabled={!selectedUnassignedPatient || assignBedLoading}
                  className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[#061E8A] hover:bg-[#04155f] shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center min-w-[120px]"
                >
                  {assignBedLoading ? "Assigning..." : "Assign Bed"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Bed Transfer Modal */}
      {showTransferModal && selectedTransferBed && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[2000] transition-opacity" onClick={() => setShowTransferModal(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-[2001] p-4 pointer-events-none">
            <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 pointer-events-auto">
              <div className="bg-[#061E8A] text-white px-6 py-4 flex justify-between items-center">
                <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                  <ArrowRightLeft size={18} /> Bed Transfer Request
                </h3>
                <button onClick={() => setShowTransferModal(false)} className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6 max-h-[85vh] overflow-y-auto">
                {/* Patient Info Bar */}
                <div className="bg-[#EAF6FF] rounded-xl border border-blue-200 p-4 flex items-center gap-5 shadow-sm">
                  <div className="w-14 h-14 rounded-xl bg-[#061E8A] flex items-center justify-center text-white font-bold text-lg shadow-inner">
                    {selectedTransferBed.patient ? selectedTransferBed.patient.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "PT"}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Patient Name</p>
                      <p className="text-sm font-black text-[#061E8A] truncate mt-0.5">{selectedTransferBed.patient}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">MRN / ID</p>
                      <p className="text-sm font-bold text-slate-700 mt-0.5">{selectedTransferBed.patientId}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Current Bed</p>
                      <p className="text-sm font-bold text-slate-700 mt-0.5">W-{selectedTransferBed.wardUnit} • B-{selectedTransferBed.bedNumber}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Admission Date</p>
                      <p className="text-sm font-bold text-slate-700 truncate mt-0.5">{selectedTransferBed.admissionDate || "N/A"}</p>
                    </div>
                  </div>
                </div>

                {/* Transfer Details */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 border-b border-slate-200 pb-2">
                    <FileText size={18} className="text-[#061E8A]" /> Transfer Details
                  </h4>
                  <div className="grid grid-cols-2 gap-5 bg-slate-50 p-5 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Requested Date</label>
                      <input type="text" value={transferDate} onChange={e => setTransferDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Requested Time</label>
                      <input type="text" value={transferTime} onChange={e => setTransferTime(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Transfer Type</label>
                      <select value={transferType} onChange={e => setTransferType(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all">
                        <option>Internal Ward Transfer</option>
                        <option>External Transfer</option>
                        <option>ICU Transfer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Transfer Request Status</label>
                      <div className="w-full rounded-xl bg-white border border-emerald-200 px-4 py-2.5 text-sm flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm" />
                        <span className="font-bold text-emerald-700">Pre-Approved</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Reason for Transfer</label>
                    <textarea
                      placeholder="Specify clinical reason for bed movement..."
                      value={transferReason}
                      onChange={e => setTransferReason(e.target.value)}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all resize-none shadow-sm"
                    />
                  </div>
                </div>

                {/* Destination Bed Details */}
                <div>
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4 border-b border-slate-200 pb-2">
                    <BedDouble size={18} className="text-[#061E8A]" /> Destination
                  </h4>
                  <div className="grid grid-cols-2 gap-5 bg-slate-50 p-5 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Destination Ward</label>
                      <select
                        value={toWard}
                        onChange={e => { setToWard(e.target.value); setToBed(""); }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all"
                      >
                        <option value="">-- Choose Ward --</option>
                        {wardsList.map(w => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Destination Bed</label>
                      <select
                        value={toBed}
                        onChange={e => setToBed(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/20 transition-all disabled:opacity-50 disabled:bg-slate-100"
                        disabled={!toWard}
                      >
                        <option value="">-- Choose Vacant Bed --</option>
                        {bedsInSelectedWard.map(b => (
                          <option key={b.id} value={b.bedNumber}>Bed {b.bedNumber}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Info Note */}
                <div className="bg-[#EAF6FF] border border-blue-200 rounded-xl p-4 flex items-start gap-3 shadow-sm">
                  <Info size={18} className="text-[#061E8A] flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-[#061E8A] leading-relaxed font-bold">
                    Note: Patient monitoring vitals must be synced and equipment recalibrated upon successful physical transfer. Ensure all nursing handover notes are completed in the Ward Management module.
                  </p>
                </div>

              </div>
              
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
                <button
                  onClick={() => setShowTransferModal(false)}
                  className="px-6 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-bold shadow-sm hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveTransfer}
                  className="px-6 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-sm hover:bg-[#04155f] transition-colors"
                >
                  {transferType === 'Internal Ward Transfer' ? 'Move Patient Bed' : 'Save Transfer Request'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <NurseConfirmModal
        open={!!cancelAdmissionTarget}
        title="Cancel Bed Admission"
        message={`Are you sure you want to cancel the admission for ${cancelAdmissionTarget?.patient}? This will delete the admission record and set the bed status to Available.`}
        confirmText="Confirm Cancel"
        cancelText="Keep Admission"
        confirmColor="bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/20 text-white"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Cancellation --"
        reasons={[
          { value: "Patient Decision", label: "Patient decided not to admit" },
          { value: "Physician Revised", label: "Physician revised treatment plan" },
          { value: "Incorrect Allocation", label: "Incorrect Bed / Ward allocation" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmCancelAdmissionAction}
        onCancel={() => setCancelAdmissionTarget(null)}
      />

      {/* Patient Details Modal */}
      {selectedPatientForDetails && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[2000] transition-opacity" onClick={() => setSelectedPatientForDetails(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-[2001] p-4 pointer-events-none">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 pointer-events-auto flex flex-col max-h-[90vh]">
              <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center">
                <h3 className="text-white font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                  <User size={18} /> Patient Details
                </h3>
                <button onClick={() => setSelectedPatientForDetails(null)} className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Patient Name</label>
                    <p className="text-slate-900 font-bold text-lg">{selectedPatientForDetails.patientName || 'Not available'}</p>
                  </div>
                  <div className="col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Diagnosis / Reason</label>
                    <p className="text-slate-800 font-semibold">{selectedPatientForDetails.diagnosis || selectedPatientForDetails.reasonForAdmission || 'Not available'}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Patient ID</label>
                    <p className="text-slate-800 font-bold">{selectedPatientForDetails.patientId || 'Not available'}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Current Bed</label>
                    <p className="text-slate-800 font-bold">{selectedPatientForDetails.bed || 'Unassigned'}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Admission Date</label>
                    <p className="text-slate-800 font-bold">{selectedPatientForDetails.admissionDate ? new Date(selectedPatientForDetails.admissionDate).toLocaleDateString() : 'Not available'}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status</label>
                    <p className="text-slate-800 font-bold">
                      <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-md text-[10px] uppercase tracking-wider">
                        {selectedPatientForDetails.status || 'Active'}
                      </span>
                    </p>
                  </div>
                  <div className="col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Attending Doctor</label>
                    <p className="text-slate-800 font-bold flex items-center gap-2">
                      <Stethoscope size={14} className="text-slate-400" />
                      {selectedPatientForDetails.doctorName || 'Not available'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button 
                  onClick={() => setSelectedPatientForDetails(null)}
                  className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-xl hover:bg-slate-50 transition-colors shadow-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </NurseLayout>
  );
}
