import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BedDouble, CheckCircle2, LogOut, AlertTriangle,
  ZoomIn, ZoomOut, UserPlus, ArrowRightLeft, Wrench,
  Eye, MoreVertical, ClipboardCheck, FileEdit, XCircle, Info, X,
  HeartPulse, Stethoscope, FileText, User
} from "lucide-react";
import nurseService, { getNurseBeds, getWardContextRooms, getWardContextPatients, assignPatientBed } from "../../../services/nurseService";
import toast from "react-hot-toast";
import { useModal } from "../../../components/ModalProvider";
import NurseLayout from "../component/layout/NurseLayout";
import { useNurseProfile } from "../context/NurseProfileContext";
import HeadNurseWardBeds from "./HeadNurseWardBeds";
import NurseConfirmModal from "../component/common/NurseConfirmModal";

export default function NurseBedWard() {
  const { assignmentType } = useNurseProfile();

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
  const { assignmentType, hasReliableContext, assignedWardCode } = useNurseProfile();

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
        toast.error("Please select a patient to assign");
        return;
      }
      setAssignBedLoading(true);
      try {
        await assignPatientBed(selectedUnassignedPatient, { bed: assigningBed.bedNumber.toString() });
        toast.success("Bed assigned successfully");
        setAssigningBed(null);
        setSelectedUnassignedPatient("");
        fetchData();
      } catch (error) {
        console.error(error);
        toast.error(error.response?.data?.error || "Failed to assign bed");
      } finally {
        setAssignBedLoading(false);
      }
    };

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
    fetchData();
  }, []);

  const wardsList = useMemo(() => {
    return [...new Set(beds.map(b => b.wardUnit))];
  }, [beds]);

  const bedsInSelectedWard = useMemo(() => {
    if (!toWard) return [];
    return beds.filter(b => b.wardUnit === toWard && ((b.status || "").toLowerCase() === "available" || (b.status || "").toLowerCase() === "vacant"));
  }, [beds, toWard]);

  // Bed grid data Ã¢â‚¬â€ mapped dynamically from database beds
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
      color: "bg-blue-100 text-blue-700",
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
      case "occupied": return "border-l-[#3B5BDB]";
      case "available": return "border-l-green-500";
      case "discharging": return "border-l-orange-400";
      case "urgent": return "border-l-[#C92A2A]";
      default: return "border-l-gray-300";
    }
  };

  const getTextColor = (status) => {
    switch (status) {
      case "occupied": return "text-[#3B5BDB]";
      case "available": return "text-green-600";
      case "discharging": return "text-orange-500";
      case "urgent": return "text-[#C92A2A]";
      default: return "text-gray-500";
    }
  };

  const handleZoomIn = () => {
    setZoomScale(prev => Math.min(prev + 0.1, 1.6));
  };

  const handleZoomOut = () => {
    setZoomScale(prev => Math.max(prev - 0.1, 0.6));
  };

  const handleViewHistory = () => {
    if (transitions.length === 0) {
      toast("No transitions logged recently.", { icon: "Ã°Å¸â€œâ€¹" });
      return;
    }
    const log = transitions.map(t => `${t.title} Ã¢â‚¬â€ ${t.desc} (${t.time})`).join("\n");
    toast(log.substring(0, 200), { icon: "Ã°Å¸â€œâ€¹", duration: 5000 });
  };

  const contextMenuItems = [
    { icon: User, label: "Patient Details", action: "details" },
    { icon: ArrowRightLeft, label: "Bed Transfer", action: "transfer" },
    { icon: ClipboardCheck, label: "Mark for Discharge", action: "discharge" },
    { icon: FileEdit, label: "Update Case Details", action: "update" },
    { icon: HeartPulse, label: "Vitals & Monitoring", action: "vitals" },
    { icon: FileText, label: "Nursing Notes", action: "notes" },
    { icon: Stethoscope, label: "Log Visit / Services", action: "services" },
    { icon: XCircle, label: "Cancel Admission", action: "cancel", danger: true }
  ];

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
        toast.error("Patient ID not found for this bed.");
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
          toast.error("Inpatient ID not found.");
          return;
        }
        const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
        try {
          const res = await nurseService.get(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { baseURL: '' });
          const currentInpatient = res.data;
          currentInpatient.diagnosis = newDiag;
          await nurseService.put(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, currentInpatient, { baseURL: '' });
          toast.success("Patient diagnosis updated successfully!");
          fetchData();
        } catch (err) {
          console.error("Failed to update case details:", err);
          toast.error("Failed to update case details.");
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
      toast.error("Inpatient ID not found.");
      return;
    }
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    try {
      await nurseService.delete(`${API_BASE_URL}/api/inpatient/${bed.inpatientId}`, { baseURL: '' });
      toast.success("Admission cancelled successfully!");
      fetchData();
    } catch (err) {
      console.error("Failed to cancel admission:", err);
      toast.error("Failed to cancel admission.");
    }
  };

  const handleSaveTransfer = async () => {
    if (!selectedTransferBed || !toWard || !toBed) {
      toast.error("Please select destination ward and bed details.");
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
      toast.success("Patient transferred successfully!");
      setShowTransferModal(false);
      fetchData();
      setSelectedTransferBed(null);
      setToWard("");
      setToBed("");
      setTransferReason("");
    } catch (e) {
      console.error("Transfer failed:", e);
      toast.error("Error transferring patient: " + (e.response?.data || e.message));
    }
  };

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6">
        {/* Title */}
        <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight mb-2">Ward & Beds Hub</h1>

        {!assignedWardCode ? (
          <div className="bg-white rounded-2xl p-16 text-center border-2 border-dashed border-gray-200 mt-10">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={32} className="text-gray-300" />
            </div>
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">No Active Duty Assigned</h3>
            <p className="text-gray-400 mt-3 max-w-sm mx-auto text-xs leading-relaxed">
              You are not assigned any work today. Please contact the Ward In-Charge if this is an error.
            </p>
          </div>
        ) : (
          <>

        {/* Ã¢â€ â‚¬Ã¢â€ â‚¬Ã¢â€ â‚¬ Top Row: 4 Stat Cards Ã¢â€ â‚¬Ã¢â€ â‚¬Ã¢â€ â‚¬ */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {/* Total Occupancy */}
          <div
            onClick={() => setBedFilter(prev => prev === 'occupied' ? 'ALL' : 'occupied')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${bedFilter === 'occupied' ? 'border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]' : 'bg-white border-gray-100'}`}
          >
            <div className="flex justify-between items-start mb-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                <BedDouble size={18} className="text-[#061E8A]" />
              </div>
              <span className="bg-green-100 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full">Active</span>
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Occupancy</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-[#041B83]">{stats.pct}</span>
              <span className="text-xs text-gray-400 font-semibold">{stats.occupied}/{stats.total} Beds</span>
            </div>
          </div>

          {/* Available Beds */}
          <div
            onClick={() => setBedFilter(prev => prev === 'available' ? 'ALL' : 'available')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${bedFilter === 'available' ? 'border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]' : 'bg-white border-gray-100'}`}
          >
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <CheckCircle2 size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Available Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.available}</p>
          </div>

          {/* Pending Discharge */}
          <div
            onClick={() => setBedFilter(prev => prev === 'discharging' ? 'ALL' : 'discharging')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${bedFilter === 'discharging' ? 'border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]' : 'bg-white border-gray-100'}`}
          >
            <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center mb-3">
              <LogOut size={18} className="text-green-600" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending Discharge</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.discharging}</p>
          </div>

          {/* Critical Beds */}
          <div
            onClick={() => setBedFilter(prev => prev === 'urgent' ? 'ALL' : 'urgent')}
            className={`rounded-2xl border p-5 shadow-sm cursor-pointer hover:shadow-md hover:scale-[1.02] transition-all ${bedFilter === 'urgent' ? 'border-[#061E8A] bg-blue-50 ring-1 ring-[#061E8A]' : 'bg-white border-gray-100'}`}
          >
            <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center mb-3">
              <AlertTriangle size={18} className="text-[#C92A2A]" />
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Critical Beds</p>
            <p className="text-3xl font-black text-[#041B83] mt-1">{stats.urgent}</p>
          </div>
        </div>

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Middle: Ward Layout + Transitions (8:4) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <p className="text-[#061E8A] font-semibold animate-pulse">Syncing with Central Registry...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Ward Layout */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <h2 className="text-base font-black text-gray-900">Ward Beds</h2>
                </div>
                <p className="text-xs text-gray-400 mb-4">{wardsList.join(", ") || "Current Ward"} Ã¢â‚¬Â¢ Bed Coverage</p>

                {/* Legend */}
                <div className="flex gap-5 mb-4 text-[10px] font-semibold text-gray-500">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#3B5BDB]" /> Occupied</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /> Available</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> Discharging</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#C92A2A]" /> Urgent</span>
                </div>

                {/* Bed Grid */}
                <div
                  className="grid grid-cols-3 gap-3 transition-transform duration-200 ease-out"
                  style={{ transform: `scale(${zoomScale})`, transformOrigin: "top left" }}
                >
                  {filteredBedData.length === 0 ? (
                    <div className="col-span-3 py-10 text-center text-sm font-bold text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                      No beds match the current filter
                    </div>
                  ) : (
                    filteredBedData.map(bed => (
                      <div
                        key={bed.id}
                        className={`rounded-xl border border-gray-100 p-3.5 border-l-4 ${getBorderColor(bed.status)} hover:shadow-md transition min-h-[80px]`}
                      >
                        <div className="flex justify-between items-start relative">
                          <span className={`text-xs font-bold ${getTextColor(bed.status)}`}>{bed.bedCode}</span>
                          <div className="flex items-center gap-1.5">
                            {bed.patient && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowContextMenu(showContextMenu === bed.bedCode ? null : bed.bedCode);
                                }}
                                className="text-gray-400 hover:text-gray-600 transition"
                              >
                                <MoreVertical size={14} />
                              </button>
                            )}
                            {bed.icon === "bed" && <BedDouble size={14} className="text-gray-400" />}
                            {bed.icon === "exit" && <LogOut size={14} className="text-orange-400" />}
                            {bed.icon === "alert" && <AlertTriangle size={14} className="text-[#C92A2A]" />}
                          </div>

                          {/* Context Menu overlay */}
                          {showContextMenu === bed.bedCode && (
                            <>
                              <div className="fixed inset-0 z-20" onClick={(e) => { e.stopPropagation(); setShowContextMenu(null); }} />
                              <div className="absolute right-0 top-6 z-30 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 w-48 text-left">
                                {contextMenuItems.map((item, i) => {
                                  const Icon = item.icon;
                                  return (
                                    <button
                                      key={i}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleContextAction(item.action, bed);
                                      }}
                                      className={`flex items-center gap-3 w-full px-4 py-2 text-xs font-semibold hover:bg-gray-50 transition text-left ${item.danger ? "text-red-600" : "text-gray-700"
                                        }`}
                                    >
                                      <Icon size={12} />
                                      {item.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                        {bed.patient ? (
                          <>
                            <p className="text-sm font-bold text-gray-900 mt-1">{bed.patient}</p>
                            {bed.detail && <p className={`text-[9px] font-bold uppercase tracking-wider mt-0.5 ${getTextColor(bed.status)}`}>{bed.detail}</p>}
                          </>
                        ) : bed.status === "available" ? (
                          <div className="mt-1 flex flex-col items-start gap-1">
                            <p className={`text-xs font-semibold ${getTextColor(bed.status)}`}>Available</p>
                            <button
                              onClick={(e) => { e.stopPropagation(); setAssigningBed(bed); setSelectedUnassignedPatient(""); }}
                              className="mt-1 px-2 py-0.5 border border-dashed border-green-200 rounded text-[9px] font-bold text-green-700 bg-green-50 hover:bg-green-100 transition uppercase tracking-wider"
                            >
                              Assign
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right: Recent Transitions */}
            <div className="lg:col-span-4">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100">
                  <h2 className="text-base font-black text-gray-900">Recent Transitions</h2>
                </div>

                <div className="px-5 py-4 space-y-4">
                  {transitions.length === 0 ? (
                    <p className="text-xs text-gray-400 italic text-center py-6">No recent transitions</p>
                  ) : (
                    transitions.map((t, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${t.color}`}>
                          {t.type === "admission" && <UserPlus size={14} />}
                          {t.type === "transfer" && <ArrowRightLeft size={14} />}
                          {t.type === "maintenance" && <Wrench size={14} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900">{t.title}</p>
                          <p className="text-[10px] text-gray-500 mt-0.5">{t.desc}</p>
                          <p className="text-[9px] text-gray-400 mt-0.5">{t.time}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Bottom: Staff Assignment Overview Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
        {!loading && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-900">Staff Assignment Overview</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    <th className="py-3 px-6">Bed No.</th>
                    <th className="py-3 px-6">Patient Name</th>
                    <th className="py-3 px-6">Attending Doctor</th>
                    <th className="py-3 px-6">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {staffAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-xs text-gray-400 italic">No staff assignments configured</td>
                    </tr>
                  ) : (
                    staffAssignments.map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50/50">
                        <td className="py-4 px-6 text-sm font-bold text-gray-900">{row.bed}</td>
                        <td className="py-4 px-6 text-sm text-gray-700">{row.patient}</td>
                        <td className="py-4 px-6 text-sm text-gray-700">{row.doctor}</td>
                        <td className="py-4 px-6">
                          <button 
                            onClick={() => {
                              const p = inpatients.find(inp => inp.patientId === row.patientId);
                              if (p) setSelectedPatientForDetails(p);
                            }}
                            className="text-[#061E8A] hover:text-[#041B83] font-medium text-sm flex items-center gap-1"
                          >
                            <Eye size={16} /> View Details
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
          </>
        )}
      </div>

      {/* Assign Bed Modal */}
        {assigningBed && (
          <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="bg-[#061E8A] text-white px-6 py-4 flex justify-between items-center">
                <h3 className="font-bold text-lg">Assign Bed {assigningBed.bedNumber}</h3>
                <button onClick={() => setAssigningBed(null)} className="text-white hover:text-gray-200">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600">Select an unassigned patient from your ward to admit to this bed.</p>
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Unassigned Patients</label>
                  <select 
                    value={selectedUnassignedPatient} 
                    onChange={(e) => setSelectedUnassignedPatient(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 transition-all text-sm"
                  >
                    <option value="">-- Select Patient --</option>
                    {unassignedPatients.map(p => (
                      <option key={p.patientId} value={p.patientId}>{p.patientName} - {p.patientId}</option>
                    ))}
                  </select>
                  {unassignedPatients.length === 0 && (
                    <p className="text-xs text-red-500 mt-2 font-medium">No unassigned patients available in your ward.</p>
                  )}
                </div>
              </div>
              <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
                <button 
                  onClick={() => setAssigningBed(null)}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-100 transition-all"
                  disabled={assignBedLoading}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAssignBed}
                  disabled={!selectedUnassignedPatient || assignBedLoading}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[#061E8A] hover:bg-[#051666] transition-all disabled:opacity-50 flex items-center justify-center min-w-[120px]"
                >
                  {assignBedLoading ? "Assigning..." : "Assign Bed"}
                </button>
              </div>
            </div>
          </div>
        )}
{/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Bed Transfer Modal Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      {showTransferModal && selectedTransferBed && (
        <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-[#061E8A] text-white px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-lg">Bed Transfer Request</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-white hover:text-gray-200">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
              {/* Patient Info Bar */}
              <div className="bg-[#F8FAFC] rounded-xl border border-gray-200 p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-[#061E8A] flex items-center justify-center text-white font-bold text-sm">
                  {selectedTransferBed.patient ? selectedTransferBed.patient.split(" ").map(n => n[0]).join("").toUpperCase().substring(0, 2) : "PT"}
                </div>
                <div className="grid grid-cols-4 gap-4 flex-1">
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">PATIENT NAME</p>
                    <p className="text-sm font-black text-[#061E8A] truncate">{selectedTransferBed.patient}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">MRN / ID</p>
                    <p className="text-sm font-bold text-gray-700">{selectedTransferBed.patientId}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">CURRENT BED</p>
                    <p className="text-sm font-bold text-gray-700">WARD {selectedTransferBed.wardUnit}, BED {selectedTransferBed.bedNumber}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400 font-bold uppercase">ADMISSION DATE</p>
                    <p className="text-sm font-bold text-gray-700 truncate">{selectedTransferBed.admissionDate || "N/A"}</p>
                  </div>
                </div>
              </div>

              {/* Transfer Details */}
              <div>
                <h4 className="text-sm font-black text-[#061E8A] flex items-center gap-2 mb-4">
                  <ArrowRightLeft size={16} /> Transfer details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Requested Date</label>
                    <input type="text" value={transferDate} onChange={e => setTransferDate(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Requested Time</label>
                    <input type="text" value={transferTime} onChange={e => setTransferTime(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Transfer Type</label>
                    <select value={transferType} onChange={e => setTransferType(e.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none appearance-none">
                      <option>Internal Ward Transfer</option>
                      <option>External Transfer</option>
                      <option>ICU Transfer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Transfer Request Status</label>
                    <div className="w-full rounded-xl bg-[#F8FAFC] border border-gray-200 px-4 py-2.5 text-sm flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="font-semibold text-gray-700">Pre-Approved (Attending)</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5">Reason for Transfer</label>
                  <textarea
                    placeholder="Specify clinical reason for bed movement..."
                    value={transferReason}
                    onChange={e => setTransferReason(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none resize-none"
                  />
                </div>
              </div>

              {/* Destination Bed Details */}
              <div>
                <h4 className="text-sm font-black text-[#061E8A] flex items-center gap-2 mb-4">
                  Ã°Å¸ÂÂ¥ Destination Bed Details
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Destination Ward</label>
                    <select
                      value={toWard}
                      onChange={e => { setToWard(e.target.value); setToBed(""); }}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none cursor-pointer"
                    >
                      <option value="">-- Choose Ward --</option>
                      {wardsList.map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5">Destination Bed</label>
                    <select
                      value={toBed}
                      onChange={e => setToBed(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none cursor-pointer"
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
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-2.5">
                <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-700 leading-relaxed font-sans">
                  Note: Patient monitoring vitals must be synced and equipment recalibrated upon successful physical transfer. Ensure all nursing handover notes are completed in the Ward Management module.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  onClick={() => setShowTransferModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 transition uppercase tracking-wider"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleSaveTransfer}
                  className="px-6 py-2.5 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow-md hover:bg-[#041B83] active:scale-95 transition uppercase tracking-wider"
                >
                  SAVE TRANSFER REQUEST
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <NurseConfirmModal
        open={!!cancelAdmissionTarget}
        title="Cancel Bed Admission"
        message={`Are you sure you want to cancel the admission for ${cancelAdmissionTarget?.patient}? This will delete the admission record and set the bed status to Available.`}
        confirmText="Confirm Cancel"
        cancelText="Keep Admission"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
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
        <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#061E8A] px-6 py-4 flex justify-between items-center">
              <h3 className="text-white font-bold text-lg">Patient Details</h3>
              <button onClick={() => setSelectedPatientForDetails(null)} className="text-white/80 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Patient Name</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.patientName || 'Not available'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Patient ID</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.patientId || 'Not available'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Diagnosis / Reason</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.diagnosis || selectedPatientForDetails.reasonForAdmission || 'Not available'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Admission Date</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.admissionDate ? new Date(selectedPatientForDetails.admissionDate).toLocaleDateString() : 'Not available'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Current Bed</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.bed || 'Unassigned'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Attending Doctor</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.doctorName || 'Not available'}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Status</label>
                <p className="text-gray-900 font-medium">{selectedPatientForDetails.status || 'Active'}</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setSelectedPatientForDetails(null)}
                className="px-6 py-2 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}


