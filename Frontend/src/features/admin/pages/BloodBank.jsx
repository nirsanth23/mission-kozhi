import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Droplet,
  AlertCircle,
  Clock,
  Filter,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Timer,
  Users,
  FlaskConical,
  ClipboardList,
  UserRound,
  Search,
  Plus,
  Eye,
  Beaker,
  HeartPulse,
  ShieldCheck,
  XCircle,
  ArrowRightLeft,
  Layers,
  CalendarDays,
  PhoneCall,
  Edit2,
  Trash2,
  History,
} from "lucide-react";
import customSwal from "../../../utils/customSwal.js";
import { validatePhoneNumber, COUNTRY_PHONE_CONFIG } from "../../pharmacist/utils/phoneValidation.js";
import { getAllBloodUnits, updateBloodUnit, deleteBloodUnit, getAllDonors, registerDonor, updateDonor, deleteDonor, getAllBloodRequests, updateBloodRequestStatus } from "../../../services/adminService";
import { markReadByKeyword } from "../services/adminNotificationService";
import AdminConfirmModal from "../components/AdminConfirmModal";

// ─── Static Data ─────────────────────────────────────────────────────────────

const BLOOD_GROUPS = [
  { type: "A+", units: 24, trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
  { type: "A-", units: 12, trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
  { type: "B+", units: 18, trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
  { type: "B-", units: 6, trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
  { type: "O+", units: 28, trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
  { type: "O-", units: 3, trend: "down", status: "critical", bgColor: "bg-red-50", borderColor: "border-red-200", typeColor: "text-red-600", typeBg: "bg-red-100", unitColor: "text-red-600" },
  { type: "AB+", units: 9, trend: "down", status: "reorder", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-slate-100", unitColor: "text-[#061E8A]" },
  { type: "AB-", units: 4, trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
];

const EXPIRY_ALERTS = [];

const FILTER_TYPES = ["All Types", "Issued", "Pending", "Returned"];

// ─── Transfusion History Data ─────────────────────────────────────────────────

const TRANSFUSION_HISTORY = [];

// ─── Tabs Config ──────────────────────────────────────────────────────────────

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: Droplet },
  { id: "samples", label: "Blood Samples", icon: Beaker },
  { id: "donors", label: "Donor Management", icon: Users },
  { id: "components", label: "Blood Components", icon: Layers },
  { id: "transfusion", label: "Transfusion History", icon: HeartPulse },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionCard({ children, className = "" }) {
  return (
    <div className={`bg-white border border-dashed border-[#1D4ED8]/30 rounded-2xl p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, label, iconClass = "text-[#1D4ED8]", className = "mb-4" }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Icon size={17} className={iconClass} />
      <h2 className="text-[15px] font-extrabold text-slate-800">{label}</h2>
    </div>
  );
}

function BloodGroupCard({ group }) {
  return (
    <div className={`relative rounded-xl border p-2.5 flex flex-col gap-0.5 min-w-[90px] flex-1 shadow-sm transition-all hover:shadow-md ${group.bgColor} ${group.borderColor}`}>
      <div className="flex items-center justify-between mb-0.5">
        <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${group.typeBg} ${group.typeColor}`}>{group.type}</span>
      </div>
      <div className="flex items-baseline gap-1 mt-0.5">
        <span className={`text-xl font-black leading-none ${group.unitColor}`}>{String(group.units).padStart(2, "0")}</span>
        <span className={`text-[8px] font-bold uppercase tracking-wide ${group.unitColor} opacity-70`}>Units</span>
      </div>
    </div>
  );
}

// ─── Tab: Dashboard (original) ───────────────────────────────────────────────

function DashboardTab({ samples = [], loading, fetchSamples }) {
  const [filterType, setFilterType] = useState("All Types");
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [page, setPage] = useState(1);
  const [donors, setDonors] = useState([]);
  const [showExpiryModal, setShowExpiryModal] = useState(false);

  // Loaded blood requests state
  const [bloodRequests, setBloodRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [approveRequestTarget, setApproveRequestTarget] = useState(null);
  const [rejectRequestTarget, setRejectRequestTarget] = useState(null);

  const fetchRequests = async (isSilent = false) => {
    try {
      if (!isSilent) setLoadingRequests(true);
      const data = await getAllBloodRequests();
      setBloodRequests(data);
      if (fetchSamples) fetchSamples();
    } catch (err) {
      console.error("Failed to fetch blood requests:", err);
    } finally {
      if (!isSilent) setLoadingRequests(false);
    }
  };

  const fetchDonors = async () => {
    try {
      const data = await getAllDonors();
      setDonors(data || []);
    } catch (err) {
      console.error("Failed to load donors in DashboardTab:", err);
    }
  };

  useEffect(() => {
    fetchRequests(false);
    fetchDonors();

    const interval = setInterval(() => {
      fetchRequests(true);
      fetchDonors();
    }, 4000);

    const handleSync = () => {
      fetchRequests(true);
      fetchDonors();
    };

    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchRequests(true);
        fetchDonors();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const dashboardKpis = useMemo(() => {
    const totalRegistered = samples.length;
    const available = samples.filter((s) => s.status !== "Discarded").length;
    const expiredCount = samples.filter((s) => s.expirationDate ? new Date(s.expirationDate) < new Date() : false).length;
    const activeDonors = donors.length;

    return [
      { label: "Total Registered", value: String(totalRegistered), sub: "All time records", color: "text-[#061E8A]", bg: "bg-blue-50", icon: Droplet },
      { label: "Available Stock", value: String(available), sub: totalRegistered > 0 ? `${((available / totalRegistered) * 100).toFixed(1)}% of total` : "0% of total", color: "text-emerald-700", bg: "bg-emerald-50", icon: ArrowRightLeft },
      { label: "Units Expired", value: String(expiredCount), sub: totalRegistered > 0 ? `${((expiredCount / totalRegistered) * 100).toFixed(1)}% expiration rate` : "0% expiration rate", color: "text-red-700", bg: "bg-red-50", icon: XCircle },
      { label: "Registered Donors", value: String(activeDonors), sub: "Eligible registry", color: "text-[#061E8A]", bg: "bg-slate-50", icon: Users },
    ];
  }, [samples, donors]);

  const dynamicBloodGroups = useMemo(() => {
    const getUnits = (group) =>
      samples
        .filter((s) => s.bloodGroup === group && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred")
        .reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0);
    return [
      { type: "A+", units: getUnits("A+"), trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
      { type: "A-", units: getUnits("A-"), trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
      { type: "B+", units: getUnits("B+"), trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
      { type: "B-", units: getUnits("B-"), trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
      { type: "O+", units: getUnits("O+"), trend: "up", status: "optimal", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-blue-50", unitColor: "text-[#061E8A]" },
      { type: "O-", units: getUnits("O-"), trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
      { type: "AB+", units: getUnits("AB+"), trend: "down", status: "reorder", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-[#061E8A]", typeBg: "bg-slate-100", unitColor: "text-[#061E8A]" },
      { type: "AB-", units: getUnits("AB-"), trend: "flat", status: "steady", bgColor: "bg-white", borderColor: "border-slate-200", typeColor: "text-slate-600", typeBg: "bg-slate-100", unitColor: "text-slate-600" },
    ];
  }, [samples]);

  const allExpiryAlerts = useMemo(() => {
    return samples
      .filter(s => s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred")
      .map(s => {
        const today = new Date();
        const expDate = new Date(s.expirationDate);
        const diffTime = expDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let urgency = "low";
        let urgencyColor = "text-[#061E8A] bg-blue-50 border-blue-200";
        let urgencyLabel = "WATCH";
        let typeColor = "text-[#061E8A]";
        let typeBg = "bg-blue-100";

        if (diffDays <= 7) {
          urgency = "high";
          urgencyColor = "text-red-600 bg-red-50 border-red-200";
          urgencyLabel = diffDays < 0 ? "EXPIRED" : "CRITICAL";
          typeColor = "text-red-500";
          typeBg = "bg-red-100";
        } else if (diffDays <= 14) {
          urgency = "medium";
          urgencyColor = "text-amber-700 bg-amber-50 border-amber-200";
          urgencyLabel = "EXPIRING";
          typeColor = "text-amber-600";
          typeBg = "bg-amber-100";
        }

        return {
          id: s.unitId,
          type: s.bloodGroup,
          componentType: s.componentType || "Whole Blood",
          quantity: Number(s.quantity || 1),
          expirationDate: s.expirationDate,
          status: s.status || "Available",
          urgencyColor,
          urgencyLabel,
          typeColor,
          typeBg,
          expiresIn: diffDays < 0 ? "Expired" : `Expires in ${diffDays} days`,
          urgency,
          diffDays
        };
      })
      .filter(alert => alert.diffDays <= 30)
      .sort((a, b) => a.diffDays - b.diffDays);
  }, [samples]);

  const dynamicExpiryAlerts = useMemo(() => allExpiryAlerts.slice(0, 3), [allExpiryAlerts]);

  const formattedHistory = useMemo(() => {
    return bloodRequests
      .filter((req) => req.status === "Pending" || req.status === "Processing")
      .map((req) => {
        // Map blood group styling
        let bloodGroupColor = "bg-slate-100 text-slate-700 border-slate-200";
        let bloodGroupText = `${req.bloodGroup} Positive`;
        if (req.bloodGroup && req.bloodGroup.includes("-")) {
          bloodGroupText = `${req.bloodGroup} Negative`;
          bloodGroupColor = "bg-red-50 text-red-700 border-red-200";
        } else if (req.bloodGroup === "A+") {
          bloodGroupColor = "bg-blue-50 text-blue-700 border-blue-200";
        } else if (req.bloodGroup === "O+") {
          bloodGroupColor = "bg-green-100 text-green-700 border-green-200";
        }

        if (req.bloodGroup === "O-") {
          bloodGroupText = "O- Universal";
          bloodGroupColor = "bg-red-100 text-red-700 border-red-200";
        }

        // Map status styling
        let statusColor = "text-slate-500 bg-slate-50 border-slate-200";
        let statusIcon = "timer";
        if (req.status === "Issued" || req.status === "Approved") {
          statusColor = "text-[#0B6E4F] bg-emerald-50 border-emerald-200";
          statusIcon = "check";
        }

        // Format Date and Time
        let dateText = "N/A";
        let timeText = "";
        if (req.createdAt) {
          try {
            const dateObj = new Date(req.createdAt);
            dateText = dateObj.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            timeText = dateObj.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            });
          } catch (e) {
            console.error("Date formatting error:", e);
          }
        }

        // Quantity text
        const quantityText = `${req.quantity} Unit${req.quantity > 1 ? 's' : ''}`;

        return {
          dbId: req.id,
          id: req.requestId,
          patient: req.patientName,
          pid: req.patientId || "N/A",
          rawBloodGroup: req.bloodGroup,
          rawQuantity: req.quantity || 1,
          bloodGroup: bloodGroupText,
          bloodGroupColor: bloodGroupColor,
          quantity: quantityText,
          date: dateText,
          time: timeText,
          status: req.status,
          statusColor: statusColor,
          statusIcon: statusIcon,
        };
      });
  }, [bloodRequests]);

  const handleRejectTransfer = (row) => {
    setRejectRequestTarget(row);
  };

  const confirmRejectTransferAction = async (reason) => {
    if (!rejectRequestTarget) return;
    const row = rejectRequestTarget;
    setRejectRequestTarget(null);

    try {
      await updateBloodRequestStatus(row.dbId, "Rejected", reason.trim());
      if (row?.patient || row?.rawBloodGroup || row?.id || row?.dbId) {
        markReadByKeyword(row.patient || row.rawBloodGroup || String(row.dbId));
        markReadByKeyword("Blood Request");
      }
      setBloodRequests((prev) =>
        prev.map((req) => (req.id === row.dbId ? { ...req, status: "Rejected" } : req))
      );
      window.dispatchEvent(new Event("blood_requests_updated"));
      window.dispatchEvent(new Event("admin_notifications_updated"));
      customSwal.success("Blood transfer request rejected successfully.");
      fetchRequests();
    } catch (err) {
      console.error("Failed to reject request:", err);
      customSwal.error("Failed to record rejection.");
    }
  };

  const handleAcceptTransfer = async (row) => {
    const rawGroup = row.rawBloodGroup;
    const reqQty = Number(row.rawQuantity) || 1;

    // Find available matching units in inventory
    const matchingAvailableUnits = (samples || []).filter(
      (s) => s.bloodGroup === rawGroup && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred" && (Number(s.quantity) || 1) > 0
    );

    const availableUnits = matchingAvailableUnits.reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0);

    if (availableUnits < reqQty) {
      customSwal.error(`Insufficient blood units in inventory for ${rawGroup} (Available: ${availableUnits}, Requested: ${reqQty}).`);
      handleRejectTransfer(row);
      return;
    }

    setApproveRequestTarget({ row, matchingAvailableUnits, reqQty });
  };

  const executeAcceptTransfer = async () => {
    if (!approveRequestTarget) return;
    const { row, matchingAvailableUnits, reqQty } = approveRequestTarget;
    setApproveRequestTarget(null);

    try {
      await updateBloodRequestStatus(row.dbId, "Approved");
      if (row?.patient || row?.rawBloodGroup || row?.id || row?.dbId) {
        markReadByKeyword(row.patient || row.rawBloodGroup || String(row.dbId));
        markReadByKeyword("Blood Request");
      }

      // Deduct corresponding unit quantity across matching inventory samples
      let remainingToDeduct = reqQty;
      for (const u of matchingAvailableUnits) {
        if (remainingToDeduct <= 0) break;
        const currentSampleQty = Number(u.quantity) || 1;
        if (currentSampleQty <= remainingToDeduct) {
          remainingToDeduct -= currentSampleQty;
          await updateBloodUnit(u.id, {
            ...u,
            status: "Transferred",
            quantity: 0
          });
        } else {
          const newQty = currentSampleQty - remainingToDeduct;
          remainingToDeduct = 0;
          await updateBloodUnit(u.id, {
            ...u,
            quantity: newQty
          });
        }
      }

      if (fetchSamples) {
        await fetchSamples();
      }

      setBloodRequests((prev) =>
        prev.map((req) => (req.id === row.dbId ? { ...req, status: "Approved" } : req))
      );
      window.dispatchEvent(new Event("blood_requests_updated"));
      window.dispatchEvent(new Event("admin_notifications_updated"));
      customSwal.success(`Blood unit transfer for ${row.patient} accepted.`);
      fetchRequests();
    } catch (err) {
      console.error("Failed to accept request:", err);
      customSwal.error("Failed to approve blood unit transfer.");
    }
  };

  const filteredHistory = formattedHistory;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {dashboardKpis.map((s) => (
          <SectionCard key={s.label} className="!p-4">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon size={16} className={s.color} />
            </div>
            <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
            <div className="text-[11px] font-bold text-slate-500 mt-0.5">{s.label}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{s.sub}</div>
          </SectionCard>
        ))}
      </div>

      {/* Top Row */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">

        {/* Live Inventory */}
        <SectionCard>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Droplet size={17} className="text-[#1D4ED8]" />
              <h2 className="text-[15px] font-extrabold text-slate-800">Live Inventory Status</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pb-1">
            {dynamicBloodGroups.map((g) => <BloodGroupCard key={g.type} group={g} />)}
          </div>
        </SectionCard>

        {/* Expiry Alerts */}
        <SectionCard className="flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle size={17} className="text-red-500" />
            <h2 className="text-[15px] font-extrabold text-slate-800">Critical Expiry Alerts</h2>
          </div>
          <div className="space-y-3 flex-1">
            {loading ? (
              <p className="text-xs text-slate-400 font-semibold py-8 text-center">Loading alerts...</p>
            ) : dynamicExpiryAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 font-semibold py-8 text-center">No current expiry alerts.</p>
            ) : (
              dynamicExpiryAlerts.map((alert) => (
                <div key={alert.id} className="flex items-center justify-between p-3 bg-slate-50/60 rounded-xl border border-slate-100 hover:border-slate-200 transition-all">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${alert.typeBg}`}>
                      <Droplet size={15} className={alert.typeColor} />
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold text-slate-800">Unit #{alert.id}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock size={9} className="text-slate-400" />
                        <span className="text-[10px] text-slate-500 font-medium">{alert.expiresIn}</span>
                      </div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg border ${alert.urgencyColor}`}>
                    {alert.urgencyLabel}
                  </span>
                </div>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowExpiryModal(true)}
            className="mt-4 w-full py-3 bg-[#061E8A] hover:bg-[#04155f] text-white text-[11px] font-extrabold rounded-xl transition-all shadow-md shadow-[#061E8A]/15 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            View All Expiry Lists
          </button>
        </SectionCard>
      </div>

      {/* Distribution History */}
      <div className="bg-white border border-dashed border-[#1D4ED8]/30 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-[14px] font-extrabold text-slate-800">Blood Unit Transfer</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                <th className="py-3.5 px-6">Transaction ID</th>
                <th className="py-3.5 px-6">Patient / Recipient</th>
                <th className="py-3.5 px-6">Blood Group</th>
                <th className="py-3.5 px-6">Quantity</th>
                <th className="py-3.5 px-6">Date &amp; Time</th>
                <th className="py-3.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loadingRequests ? (
                <tr>
                  <td colSpan="6" className="py-14 text-center text-slate-400 font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                      <span>Loading transfer requests...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr><td colSpan="6" className="py-14 text-center text-slate-400 font-semibold">No pending blood unit transfer requests.</td></tr>
              ) : (
                filteredHistory.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors bg-white">
                    <td className="py-4 px-6 font-bold text-slate-800 whitespace-nowrap">{row.id}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{row.patient}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">PID: {row.pid}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6"><span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${row.bloodGroupColor}`}>{row.bloodGroup}</span></td>
                    <td className="py-4 px-6 font-semibold text-slate-600 whitespace-nowrap">{row.quantity}</td>
                    <td className="py-4 px-6 text-slate-500 font-semibold whitespace-nowrap"><span className="font-bold text-slate-700">{row.date}</span><span className="text-slate-400"> • {row.time}</span></td>
                    <td className="py-4 px-6 text-center whitespace-nowrap">
                      {row.status === "Pending" || row.status === "Processing" ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleAcceptTransfer(row)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold transition-all shadow-sm cursor-pointer"
                            title="Accept and Approve Request"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectTransfer(row)}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-extrabold transition-all shadow-sm cursor-pointer"
                            title="Reject Request"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-white">
          <p className="text-[11px] text-slate-400 font-bold">Showing 1-{filteredHistory.length} of {filteredHistory.length} distribution logs</p>
          <div className="flex items-center gap-1.5">
            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 cursor-pointer transition-all"><ChevronLeft size={13} /></button>
            {[1, 2, 3].map((n) => (
              <button key={n} className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer border border-slate-200 text-slate-600 hover:bg-slate-50`}>{n}</button>
            ))}
            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer transition-all"><ChevronRight size={13} /></button>
          </div>
        </div>
      </div>

      <AdminConfirmModal
        open={!!approveRequestTarget}
        title="Confirm Blood Transfer"
        message={`Are you sure you want to approve and dispense ${approveRequestTarget?.reqQty} Unit(s) of ${approveRequestTarget?.row?.rawBloodGroup} blood for patient ${approveRequestTarget?.row?.patient}?`}
        confirmText="Yes, Approve"
        cancelText="Cancel"
        confirmColor="bg-[#10B981] hover:bg-[#059669] focus:ring-emerald-500/20"
        iconType="success"
        onConfirm={executeAcceptTransfer}
        onCancel={() => setApproveRequestTarget(null)}
      />

      <AdminConfirmModal
        open={!!rejectRequestTarget}
        title="Reject Blood Transfer"
        message={`Are you sure you want to reject the transfer request for patient ${rejectRequestTarget?.patient}?`}
        confirmText="Confirm Rejection"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Rejection --"
        reasons={[
          { value: "Insufficient stock in inventory", label: "Insufficient stock in inventory" },
          { value: "Expired Stock", label: "Expired Stock" },
          { value: "Transport Issues", label: "Transport / Logistical Issues" },
          { value: "Patient Revised", label: "Patient Treatment Revised" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmRejectTransferAction}
        onCancel={() => setRejectRequestTarget(null)}
      />

      {showExpiryModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertCircle size={18} className="text-red-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Expiry Lists</h3>
                  <p className="text-[10px] font-semibold text-slate-400">Blood units expired or expiring within 30 days</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExpiryModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Close"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto">
              {allExpiryAlerts.length === 0 ? (
                <div className="py-14 text-center text-xs font-semibold text-slate-400">
                  No expiring blood units found.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#061E8A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Unit</th>
                      <th className="px-5 py-3">Blood Group</th>
                      <th className="px-5 py-3">Component</th>
                      <th className="px-5 py-3">Quantity</th>
                      <th className="px-5 py-3">Expiry Date</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {allExpiryAlerts.map((alert) => (
                      <tr key={`${alert.id}-${alert.expirationDate}`} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3 font-bold text-slate-900">#{alert.id}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${alert.typeBg} ${alert.typeColor}`}>
                            {alert.type || "N/A"}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-600">{alert.componentType}</td>
                        <td className="px-5 py-3 font-semibold text-slate-600">{alert.quantity} Unit{alert.quantity === 1 ? "" : "s"}</td>
                        <td className="px-5 py-3 font-semibold text-slate-600">
                          {alert.expirationDate ? new Date(alert.expirationDate).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "2-digit" }) : "N/A"}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-500">{alert.status}</td>
                        <td className="px-5 py-3 text-right">
                          <span className={`inline-flex rounded-lg border px-2.5 py-1 text-[10px] font-black ${alert.urgencyColor}`}>
                            {alert.expiresIn}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Blood Samples ───────────────────────────────────────────────────────

function BloodSamplesTab({ samples = [], loading, fetchSamples }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [deleteUnitTarget, setDeleteUnitTarget] = useState(null);
  const [bloodGroupFilter, setBloodGroupFilter] = useState("All");
  const filtered = samples.filter((s) => {
    const matchesSearch =
      (s.unitId && s.unitId.toLowerCase().includes(search.toLowerCase())) ||
      (s.donorName && s.donorName.toLowerCase().includes(search.toLowerCase())) ||
      (s.bloodGroup && s.bloodGroup.toLowerCase().includes(search.toLowerCase()));

    const matchesGroup = bloodGroupFilter === "All" || s.bloodGroup === bloodGroupFilter;

    return matchesSearch && matchesGroup;
  });

  const stats = useMemo(() => {
    const total = samples.length;
    const available = samples.filter(s => s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").length;
    const quarantined = samples.filter(s => s.status === "Quarantined").length;
    const discarded = samples.filter(s => s.status === "Discarded").length;
    return { total, available, quarantined, discarded };
  }, [samples]);

  const getStatusColor = (status) => {
    if (status === "Available") return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (status === "Quarantined") return "text-amber-700 bg-amber-50 border-amber-200";
    return "text-red-700 bg-red-50 border-red-200"; // Discarded
  };

  const handleDelete = (id, unitId) => {
    setDeleteUnitTarget({ id, unitId });
  };

  const confirmDeleteUnitAction = async (reason) => {
    if (!deleteUnitTarget) return;
    const { id, unitId } = deleteUnitTarget;
    setDeleteUnitTarget(null);

    try {
      await deleteBloodUnit(id, reason);
      customSwal.success(`Unit ${unitId} soft-deleted and logged in Disposal registry.`);
      if (fetchSamples) fetchSamples();
    } catch (err) {
      console.error(err);
      customSwal.error("Failed to delete blood unit.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Samples Table and Controls */}
      <div className="bg-white border border-dashed border-[#1D4ED8]/30 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-b border-slate-100 gap-3">
          <SectionTitle icon={Beaker} label="Blood Samples Inventory" className="mb-0" />

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Blood Group Filter Dropdown */}
            <div className="relative">
              <select
                value={bloodGroupFilter}
                onChange={(e) => setBloodGroupFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] bg-white cursor-pointer h-[32px] md:h-auto"
              >
                <option value="All">All Groups</option>
                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative flex-grow sm:flex-grow-0">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sample, donor, type..."
                className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] w-full sm:w-44 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                <th className="py-3.5 px-6">Sample ID</th>
                <th className="py-3.5 px-6">Donor Name</th>
                <th className="py-3.5 px-6">Blood Group</th>
                <th className="py-3.5 px-6">Component Type</th>
                <th className="py-3.5 px-6">Quantity</th>
                <th className="py-3.5 px-6">Storage Location</th>
                <th className="py-3.5 px-6">Expiry Date</th>
                <th className="py-3.5 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-slate-400 font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                      <span>Loading blood samples from database...</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-slate-400 font-semibold">
                    No blood samples found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const isExpired = row.expirationDate ? new Date(row.expirationDate) < new Date() : false;

                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition-colors bg-white">
                      <td className="py-4 px-6 font-bold text-slate-800">{row.unitId}</td>
                      <td className="py-4 px-6 font-bold text-slate-900">{row.donorName}</td>
                      <td className="py-4 px-6">
                        <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg border bg-red-50 text-red-700 border-red-200">
                          {row.bloodGroup}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-600">{row.componentType}</td>
                      <td className="py-4 px-6 font-semibold text-slate-600">{row.quantity} Unit{row.quantity > 1 ? 's' : ''}</td>
                      <td className="py-4 px-6 font-semibold text-slate-500">{row.storageLocation}</td>
                      <td className={`py-4 px-6 font-bold ${isExpired ? "text-red-600" : "text-slate-700"}`}>{row.expirationDate}</td>
                      <td className="py-4 px-6 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => navigate(`/admin/blood-bank/edit/${row.id}`)}
                            className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
                            title="Edit Unit"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(row.id, row.unitId)}
                            className="p-1 rounded-md text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                            title="Delete Unit"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      <AdminConfirmModal
        open={!!deleteUnitTarget}
        title="Confirm Blood Unit Disposal"
        message={`Are you sure you want to dispose unit ${deleteUnitTarget?.unitId}? This action will soft-delete the record and log it in the Disposal & Dispatch registry.`}
        confirmText="Confirm Disposal"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Disposal --"
        reasons={[
          { value: "Expired", label: "Expired Stock" },
          { value: "Contaminated", label: "Contaminated / Infection Detected" },
          { value: "Hemolysis", label: "Hemolysis / Storage Damage" },
          { value: "Incorrect Entry", label: "Incorrect Entry" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmDeleteUnitAction}
        onCancel={() => setDeleteUnitTarget(null)}
      />
    </div>
  );
}

// ─── Tab: Donor Management ───────────────────────────────────────────────────

function DonorManagementTab() {
  const [donors, setDonors] = useState([]);
  const [bloodUnits, setBloodUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [historyDonor, setHistoryDonor] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [editingDonorId, setEditingDonorId] = useState(null);

  const parsePhoneField = (phoneStr) => {
    if (!phoneStr) return { countryCode: "+94", local: "" };
    const cleanStr = phoneStr.trim();
    const sortedCodes = Object.keys(COUNTRY_PHONE_CONFIG)
      .map(c => `+${c}`)
      .sort((a, b) => b.length - a.length);

    for (const cc of sortedCodes) {
      if (cleanStr.startsWith(cc)) {
        let localPart = cleanStr.substring(cc.length).trim();
        return { countryCode: cc, local: localPart };
      }
    }
    if (cleanStr.startsWith("+")) {
      const parts = cleanStr.split(" ");
      if (parts.length > 1) {
        return { countryCode: parts[0], local: parts.slice(1).join(" ") };
      }
    }
    return { countryCode: "+94", local: cleanStr };
  };

  const [selectedCountryCode, setSelectedCountryCode] = useState("+94");
  const [localPhone, setLocalPhone] = useState("");

  const sortedCountries = useMemo(() => {
    return Object.entries(COUNTRY_PHONE_CONFIG)
      .map(([code, details]) => ({
        code: `+${code}`,
        name: details.name,
        length: details.length
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const getPhonePlaceholder = () => {
    const cleanCC = selectedCountryCode.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    if (config) {
      return `e.g. ${config.length} digits number`;
    }
    return "e.g. 9 digits number";
  };

  const handleCountryCodeChange = (code) => {
    setErrors(prev => ({ ...prev, phone: null }));
    setSelectedCountryCode(code);
    
    const cleanCC = code.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);
    
    const digitsOnly = localPhone.replace(/\D/g, "");
    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setErrors(prev => ({
        ...prev,
        phone: `For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`
      }));
      
      let keptDigits = 0;
      let truncated = "";
      for (let i = 0; i < localPhone.length; i++) {
        const char = localPhone[i];
        if (/\d/.test(char)) {
          if (keptDigits < maxLength) {
            keptDigits++;
            truncated += char;
          }
        } else {
          truncated += char;
        }
      }
      setLocalPhone(truncated);
      const combined = truncated.trim() ? (code + " " + truncated.trim()) : "";
      setForm(p => ({ ...p, phone: combined }));
      return;
    }

    const combined = localPhone.trim() ? (code + " " + localPhone.trim()) : "";
    setForm(p => ({ ...p, phone: combined }));
  };

  const handleLocalPhoneChange = (val) => {
    setErrors(prev => ({ ...prev, phone: null }));
    const sanitized = val.replace(/[^\d\s\-()]/g, "");
    const digitsOnly = sanitized.replace(/\D/g, "");

    const cleanCC = selectedCountryCode.replace("+", "");
    const config = COUNTRY_PHONE_CONFIG[cleanCC];
    const maxLength = config ? config.length : (15 - cleanCC.length);

    if (digitsOnly.length > maxLength) {
      const countryName = config ? config.name : "this country code";
      setErrors(prev => ({
        ...prev,
        phone: `For ${countryName} (+${cleanCC}), the phone number cannot exceed ${maxLength} digits.`
      }));
      
      let keptDigits = 0;
      let truncated = "";
      for (let i = 0; i < sanitized.length; i++) {
        const char = sanitized[i];
        if (/\d/.test(char)) {
          if (keptDigits < maxLength) {
            keptDigits++;
            truncated += char;
          }
        } else {
          truncated += char;
        }
      }
      setLocalPhone(truncated);
      const combined = truncated.trim() ? (selectedCountryCode + " " + truncated.trim()) : "";
      setForm(p => ({ ...p, phone: combined }));
      return;
    }

    setLocalPhone(sanitized);
    const combined = sanitized.trim() ? (selectedCountryCode + " " + sanitized.trim()) : "";
    setForm(p => ({ ...p, phone: combined }));
  };

  const [form, setForm] = useState({
    name: "",
    nationalId: "",
    dateOfBirth: "",
    phone: "",
    bloodGroup: "A+",
    donorType: "Voluntary",
    status: "Eligible",
    totalDonations: 0,
    lastDonated: ""
  });

  const fetchDonors = async () => {
    try {
      setLoading(true);
      const [data, units] = await Promise.all([
        getAllDonors(),
        getAllBloodUnits().catch(() => [])
      ]);
      setDonors(data || []);
      setBloodUnits(units || []);
    } catch (err) {
      console.error("Failed to load donors:", err);
    } finally {
      setLoading(false);
    }
  };

  const getDonorDonationUnits = (donor) => {
    if (!donor) return [];
    const dId = String(donor.donorId || "").trim().toLowerCase();
    const dName = String(donor.name || "").trim().toLowerCase();
    return bloodUnits.filter(u => {
      const uId = String(u.donorId || "").trim().toLowerCase();
      const uName = String(u.donorName || "").trim().toLowerCase();
      return (dId && uId === dId) || (dName && uName === dName);
    });
  };

  useEffect(() => {
    fetchDonors();
  }, []);

  const filtered = donors.filter(
    (d) =>
      (d.name && d.name.toLowerCase().includes(search.toLowerCase())) ||
      (d.donorId && d.donorId.toLowerCase().includes(search.toLowerCase())) ||
      (d.bloodGroup && d.bloodGroup.toLowerCase().includes(search.toLowerCase()))
  );

  const handleInputChange = (key) => (e) => {
    const val = e.target.value;
    setErrors((prev) => ({ ...prev, [key]: null }));

    if (key === "nationalId") {
      const sanitized = val.replace(/[^0-9Vv]/g, "");
      if (sanitized.length > 12) {
        setErrors((prev) => ({ ...prev, nationalId: "National ID must contain 12 numbers or 9 numbers ending with 'V'." }));
        return;
      }
      setForm((prev) => ({ ...prev, nationalId: sanitized }));
      return;
    }

    setForm((prev) => ({ ...prev, [key]: val }));
  };

  // Standard donor age limits (Sri Lanka: 18 - 60 years)
  const getDonorDobBounds = () => {
    const today = new Date();
    const maxYear = today.getFullYear() - 18;
    const minYear = today.getFullYear() - 60;
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return {
      minDob: `${minYear}-${month}-${day}`,
      maxDob: `${maxYear}-${month}-${day}`
    };
  };

  const calculateDonorAge = (dobString) => {
    if (!dobString) return null;
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Full Name is required.";

    if (!form.nationalId.trim()) {
      newErrors.nationalId = "National ID is required.";
    } else {
      const nic = form.nationalId.trim();
      const isValidNic = /^(\d{12}|\d{9}[Vv])$/.test(nic);
      if (!isValidNic) {
        newErrors.nationalId = "National ID must contain 12 numbers or 9 numbers ending with 'V'.";
      }
    }

    if (!form.dateOfBirth) {
      newErrors.dateOfBirth = "Date of Birth is required.";
    } else {
      const age = calculateDonorAge(form.dateOfBirth);
      if (age === null) {
        newErrors.dateOfBirth = "Please enter a valid Date of Birth.";
      } else if (age < 18 || age > 60) {
        newErrors.dateOfBirth = "Donor must be between 18 and 60 years of age (Sri Lanka standard).";
      }
    }

    if (!form.phone.trim()) {
      newErrors.phone = "Contact number is required.";
    } else {
      const valRes = validatePhoneNumber(form.phone);
      if (!valRes.valid) {
        newErrors.phone = valRes.message;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSaving(true);
    try {
      const payload = {
        ...form,
        lastDonated: form.lastDonated || "Never"
      };
      if (editingDonorId) {
        await updateDonor(editingDonorId, payload);
      } else {
        await registerDonor(payload);
      }
      customSwal.success(editingDonorId ? "Donor updated successfully" : "Donor registered successfully");
      handleCloseModal();
      fetchDonors();
    } catch (err) {
      console.error(err);
      customSwal.error(editingDonorId ? "Failed to update donor." : "Failed to register donor.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenAddModal = () => {
    setErrors({});
    setSelectedCountryCode("+94");
    setLocalPhone("");
    setForm({
      name: "",
      nationalId: "",
      dateOfBirth: "",
      phone: "",
      bloodGroup: "A+",
      donorType: "Voluntary",
      status: "Eligible",
      totalDonations: 0,
      lastDonated: ""
    });
    setEditingDonorId(null);
    setShowModal(true);
  };

  const handleEdit = (donor) => {
    const parsed = parsePhoneField(donor.phone);
    setSelectedCountryCode(parsed.countryCode);
    setLocalPhone(parsed.local);
    setForm({
      name: donor.name || "",
      nationalId: donor.nationalId || "",
      dateOfBirth: donor.dateOfBirth || "",
      phone: donor.phone || "",
      bloodGroup: donor.bloodGroup || "A+",
      donorType: donor.donorType || "Voluntary",
      status: donor.status || "Eligible",
      totalDonations: donor.totalDonations || 0,
      lastDonated: donor.lastDonated === "Never" ? "" : (donor.lastDonated || "")
    });
    setEditingDonorId(donor.id);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setForm({
      name: "",
      nationalId: "",
      dateOfBirth: "",
      phone: "",
      bloodGroup: "A+",
      donorType: "Voluntary",
      status: "Eligible",
      totalDonations: 0,
      lastDonated: ""
    });
    setSelectedCountryCode("+94");
    setLocalPhone("");
    setEditingDonorId(null);
    setErrors({});
    setShowModal(false);
  };

  // Helper to compute age from Date of Birth
  const calculateAge = (dobString) => {
    if (!dobString) return "N/A";
    const today = new Date();
    const birthDate = new Date(dobString);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return isNaN(age) ? "N/A" : age;
  };

  const getStatusColor = (status) => {
    if (status === "Eligible") return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (status === "Deferred") return "text-amber-700 bg-amber-50 border-amber-200";
    return "text-red-700 bg-red-50 border-red-200"; // Ineligible
  };

  return (
    <div className="space-y-5">
      {/* Donor Table */}
      <div className="bg-white border border-dashed border-[#1D4ED8]/30 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-[14px] font-extrabold text-slate-800">Donor Registry</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search donor..."
                className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] w-44 transition-all"
              />
            </div>
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-lg text-[11px] font-extrabold transition-all cursor-pointer"
            >
              <Plus size={12} /> Register Donor
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                {["Donor ID", "Name", "Blood Group", "Age", "Contact", "Last Donated", "Total Donations", "Action"].map((h) => (
                  <th key={h} className="py-3.5 px-5 text-center first:text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400 font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                      <span>Loading donors list...</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-400 font-semibold">No blood donors registered.</td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-800">{d.donorId}</td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#061E8A]/10 flex items-center justify-center">
                          <UserRound size={13} className="text-[#061E8A]" />
                        </div>
                        <span className="font-bold text-slate-900">{d.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">{d.bloodGroup}</span>
                    </td>
                    <td className="py-3.5 px-5 text-center font-semibold text-slate-600">{calculateAge(d.dateOfBirth)} yrs</td>
                    <td className="py-3.5 px-5 text-center">
                      <div className="flex items-center justify-center gap-1 text-slate-500 font-semibold">
                        <PhoneCall size={10} className="text-slate-400" />{d.phone}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-center font-semibold text-slate-600">
                      <div className="flex items-center justify-center gap-1">
                        <CalendarDays size={10} className="text-slate-400" />{d.lastDonated}
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-1.5 justify-center">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-[#061E8A] rounded-full" style={{ width: `${Math.min((d.totalDonations || 0) * 10, 100)}%` }} />
                        </div>
                        <span className="font-bold text-slate-700">{d.totalDonations}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setHistoryDonor(d)}
                          className="px-2.5 py-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 transition-all cursor-pointer flex items-center gap-1.5 font-bold text-[11px]"
                          title="View Blood Donation History"
                        >
                          <History size={13} />
                          <span>History</span>
                        </button>
                        <button
                          onClick={() => handleEdit(d)}
                          className="px-2.5 py-1 rounded-lg text-[#061E8A] bg-blue-50 hover:bg-blue-100/80 border border-blue-200 transition-all cursor-pointer flex items-center gap-1.5 font-bold text-[11px]"
                          title="Edit Donor Details"
                        >
                          <Edit2 size={13} />
                          <span>Edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
          <p className="text-[11px] text-slate-400 font-bold">Showing {filtered.length} of {donors.length} donors</p>
          <div className="flex items-center gap-1.5">
            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-50 cursor-pointer"><ChevronLeft size={13} /></button>
            <button className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#061E8A] text-white text-xs font-bold">1</button>
            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer"><ChevronRight size={13} /></button>
          </div>
        </div>
      </div>

      {/* Register/Edit Donor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/30  z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-[#061E8A]" />
                <h3 className="text-[14px] font-extrabold text-slate-800">{editingDonorId ? "Edit Donor Details" : "Register New Donor"}</h3>
              </div>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600 cursor-pointer"><XCircle size={18} /></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block mb-1">Full Name</label>
                    <input
                      value={form.name}
                      onChange={handleInputChange("name")}
                      placeholder="e.g. Amara Perera"
                      className={`w-full border ${errors.name ? 'border-red-500 bg-red-50' : 'border-slate-200'} rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all h-[38px]`}
                    />
                    {errors.name && <p className="text-red-500 text-[9px] mt-0.5 font-bold">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block mb-1">National ID</label>
                    <input
                      value={form.nationalId}
                      onChange={handleInputChange("nationalId")}
                      placeholder="e.g. 199012345678"
                      className={`w-full border ${errors.nationalId ? 'border-red-500 bg-red-50' : 'border-slate-200'} rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all h-[38px]`}
                    />
                    {errors.nationalId && <p className="text-red-500 text-[9px] mt-0.5 font-bold">{errors.nationalId}</p>}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block">Date of Birth</label>
                      <span className="text-[9px] font-bold text-slate-400">Age: 18 - 60 yrs</span>
                    </div>
                    <input
                      type="date"
                      min={getDonorDobBounds().minDob}
                      max={getDonorDobBounds().maxDob}
                      value={form.dateOfBirth}
                      onChange={handleInputChange("dateOfBirth")}
                      className={`w-full border ${errors.dateOfBirth ? 'border-red-500 bg-red-50' : 'border-slate-200'} rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all h-[38px]`}
                    />
                    {errors.dateOfBirth && <p className="text-red-500 text-[9px] mt-0.5 font-bold">{errors.dateOfBirth}</p>}
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block mb-1">Blood Group</label>
                    <select
                      value={form.bloodGroup}
                      onChange={handleInputChange("bloodGroup")}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all cursor-pointer h-[38px] bg-white"
                    >
                      {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block mb-1">Contact</label>
                    <div className="flex gap-3">
                      {/* Country Code Select Dropdown */}
                      <div className="relative w-[180px] flex-shrink-0">
                        <select
                          value={selectedCountryCode}
                          onChange={(e) => handleCountryCodeChange(e.target.value)}
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all cursor-pointer h-[38px] bg-white appearance-none pr-8"
                        >
                          {sortedCountries.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.code} ({c.name})
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">
                          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                          </svg>
                        </div>
                      </div>

                      {/* Local Phone Number Input */}
                      <div className="relative flex-1">
                        <input
                          value={localPhone}
                          onChange={(e) => handleLocalPhoneChange(e.target.value)}
                          placeholder={getPhonePlaceholder()}
                          className={`w-full border ${errors.phone ? 'border-red-500 bg-red-50' : 'border-slate-200'} rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all h-[38px]`}
                        />
                      </div>
                    </div>
                    {errors.phone && <p className="text-red-500 text-[9px] mt-1.5 font-bold">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block mb-1">Last Donated Date</label>
                    <input
                      type="date"
                      value={form.lastDonated}
                      onChange={handleInputChange("lastDonated")}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] transition-all h-[38px]"
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 text-[11px] font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition-all">Cancel</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold rounded-xl cursor-pointer transition-all disabled:opacity-60 shadow-sm shadow-emerald-600/20">
                  {isSaving ? "Saving..." : (editingDonorId ? "Save Changes" : "Register Donor")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Donation History Modal */}
      {historyDonor && (
        <div className="fixed inset-0 bg-black/40 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#061E8A] text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <History size={18} className="text-white" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold leading-tight">Donor Blood Donation History</h3>
                  <p className="text-xs text-blue-200 font-medium mt-0.5">
                    Records and units collected for {historyDonor.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setHistoryDonor(null)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Donor Profile Header Card */}
              <div className="bg-gradient-to-r from-blue-50/60 to-slate-50 border border-blue-100/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#061E8A] text-white flex items-center justify-center text-lg font-black shrink-0 shadow-sm">
                    {historyDonor.bloodGroup}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-extrabold text-slate-900">{historyDonor.name}</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#061E8A]/10 text-[#061E8A]">
                        {historyDonor.donorId}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusColor(historyDonor.status)}`}>
                        {historyDonor.status || "Eligible"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-semibold mt-1">
                      <span>NIC: <strong className="text-slate-700">{historyDonor.nationalId || "N/A"}</strong></span>
                      <span>•</span>
                      <span>Age: <strong className="text-slate-700">{calculateAge(historyDonor.dateOfBirth)} yrs</strong></span>
                      <span>•</span>
                      <span>Contact: <strong className="text-slate-700">{historyDonor.phone || "N/A"}</strong></span>
                      <span>•</span>
                      <span>Type: <strong className="text-slate-700">{historyDonor.donorType || "Voluntary"}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-start md:self-center">
                  <div className="bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-center shadow-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Total Donations</span>
                    <span className="text-lg font-black text-[#061E8A]">{historyDonor.totalDonations || 0}</span>
                  </div>
                  <div className="bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-center shadow-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Last Donated</span>
                    <span className="text-xs font-black text-slate-700 mt-1 block">{historyDonor.lastDonated || "Never"}</span>
                  </div>
                </div>
              </div>

              {/* Donation Units Record Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Droplet size={15} className="text-[#061E8A]" />
                    <h4 className="text-sm font-extrabold text-slate-800">Donated Blood Units & Clinical Records</h4>
                  </div>
                  <span className="text-xs font-bold text-slate-400">
                    {getDonorDonationUnits(historyDonor).length} unit(s) found in blood bank system
                  </span>
                </div>

                {getDonorDonationUnits(historyDonor).length === 0 ? (
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-6 text-center">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-[#061E8A] flex items-center justify-center mx-auto mb-2">
                      <ClipboardList size={20} />
                    </div>
                    <h5 className="text-xs font-bold text-slate-700">Lifetime Donation Log</h5>
                    <p className="text-xs text-slate-500 font-medium mt-1 max-w-md mx-auto">
                      Donor has <strong>{historyDonor.totalDonations || 0}</strong> successful registered donation(s) on record. Last recorded donation date: <strong>{historyDonor.lastDonated || "Never"}</strong>.
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold">
                      <CheckCircle2 size={13} />
                      <span>Donor verified and eligible for future donations</span>
                    </div>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-600">
                          <th className="py-3 px-4">Unit ID</th>
                          <th className="py-3 px-4">Collection Date</th>
                          <th className="py-3 px-4">Component</th>
                          <th className="py-3 px-4 text-center">Volume</th>
                          <th className="py-3 px-4 text-center">Unit Status</th>
                          <th className="py-3 px-4">Storage Location</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                        {getDonorDonationUnits(historyDonor).map((unit) => (
                          <tr key={unit.id || unit.unitId} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 font-bold text-[#061E8A]">
                              {unit.unitId}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-600">
                              <div className="flex items-center gap-1">
                                <CalendarDays size={12} className="text-slate-400" />
                                {unit.collectionDate ? String(unit.collectionDate).slice(0, 10) : "N/A"}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-800">
                              {unit.componentType || "Whole Blood"}
                            </td>
                            <td className="py-3 px-4 text-center font-extrabold text-slate-700">
                              {unit.quantity || 450} ml
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                unit.status === "Available"
                                  ? "bg-blue-50 text-[#061E8A] border border-blue-200"
                                  : unit.status === "Transfused"
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}>
                                {unit.status || "Available"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-500 font-medium">
                              {unit.storageLocation || "Blood Bank Refrigerator"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400">
                Hospital Blood Donor Management • Antigravity System
              </span>
              <button
                type="button"
                onClick={() => setHistoryDonor(null)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Blood Components ───────────────────────────────────────────────────

function BloodComponentsTab({ samples = [], loading }) {
  const matchComponent = (sampleType, targetName) => {
    if (!sampleType) return false;
    const s = String(sampleType).toLowerCase().trim();
    if (targetName === "Whole Blood") return s.includes("whole");
    if (targetName === "Packed RBC") return s.includes("packed") || s.includes("prbc") || s.includes("rbc");
    if (targetName === "Platelets") return s.includes("platelet");
    if (targetName === "Fresh Plasma") return s.includes("plasma") || s.includes("ffp");
    if (targetName === "Cryoprecipitate") return s.includes("cryo");
    return s === targetName.toLowerCase();
  };

  const dynamicComponents = useMemo(() => {
    return [
      { name: "Whole Blood", icon: Droplet, units: samples.filter(s => matchComponent(s.componentType, "Whole Blood") && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0), threshold: 30, color: "text-red-500", bg: "bg-red-50", bar: "bg-red-400" },
      { name: "Packed RBC", icon: Layers, units: samples.filter(s => matchComponent(s.componentType, "Packed RBC") && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0), threshold: 30, color: "text-rose-500", bg: "bg-rose-50", bar: "bg-rose-400" },
      { name: "Platelets", icon: Beaker, units: samples.filter(s => matchComponent(s.componentType, "Platelets") && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0), threshold: 30, color: "text-amber-500", bg: "bg-amber-50", bar: "bg-amber-400" },
      { name: "Fresh Plasma", icon: FlaskConical, units: samples.filter(s => matchComponent(s.componentType, "Fresh Plasma") && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0), threshold: 30, color: "text-blue-500", bg: "bg-blue-50", bar: "bg-blue-400" },
      { name: "Cryoprecipitate", icon: HeartPulse, units: samples.filter(s => matchComponent(s.componentType, "Cryoprecipitate") && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0), threshold: 30, color: "text-purple-500", bg: "bg-purple-50", bar: "bg-purple-400" },
    ];
  }, [samples]);

  const componentStockByGroup = useMemo(() => {
    const groups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
    const componentNames = ["Whole Blood", "Packed RBC", "Platelets", "Fresh Plasma", "Cryoprecipitate"];
    return componentNames.map(name => {
      const vals = groups.map(g => {
        return samples.filter(s => matchComponent(s.componentType, name) && s.bloodGroup === g && s.status !== "Discarded" && s.status !== "Issued" && s.status !== "Transferred").reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0);
      });
      return { name, vals };
    });
  }, [samples]);

  return (
    <div className="space-y-5">
      {/* Component Inventory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {dynamicComponents.map((c) => {
          const pct = Math.round((c.units / (c.threshold * 2)) * 100);
          const low = c.units < c.threshold;
          return (
            <SectionCard key={c.name} className="!p-4">
              <div className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center mb-3`}>
                <c.icon size={18} className={c.color} />
              </div>
              <div className="text-[11px] font-bold text-slate-500 mb-1">{c.name}</div>
              <div className={`text-3xl font-black ${low ? "text-red-600" : "text-[#061E8A]"}`}>
                {loading ? "..." : String(c.units).padStart(2, "0")}
              </div>
              <div className="text-[10px] font-bold text-slate-400 mb-3">Units in stock</div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${low ? "bg-red-400" : c.bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[9px] font-bold text-slate-400">Min: {c.threshold}</span>
                {low && <span className="text-[9px] font-black text-red-500 uppercase">Low Stock</span>}
              </div>
            </SectionCard>
          );
        })}
      </div>

      {/* Component Breakdown Table */}
      <div className="bg-white border border-dashed border-[#1D4ED8]/30 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[10px] font-extrabold uppercase tracking-wider">
                <th className="py-3.5 px-5">Component</th>
                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => <th key={g} className="py-3.5 px-4 text-center">{g}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-10 text-center text-slate-400 font-semibold">Loading breakdown...</td>
                </tr>
              ) : (
                componentStockByGroup.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-5 font-bold text-slate-800">{row.name}</td>
                    {row.vals.map((v, i) => (
                      <td key={i} className="py-3 px-4 text-center">
                        <span className={`font-extrabold text-xs ${v === 0 ? "text-slate-300" : v <= 2 ? "text-red-600" : "text-[#061E8A]"}`}>{v}</span>
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Transfusion History ────────────────────────────────────────────────

function TransfusionHistoryTab() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [transfusionsList, setTransfusionsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  useEffect(() => {
    const fetchTransfusions = async () => {
      try {
        setLoading(true);
        const data = await getAllBloodRequests();
        // Filter for approved / issued / transferred or rejected units
        const processed = data.filter(
          (r) => r.status === "Approved" || r.status === "Issued" || r.status === "Transferred" || r.status === "Rejected"
        );

        // Group by patient
        const groupsMap = {};
        processed.forEach((req) => {
          const pid = req.patientId || "PID-N/A";
          if (!groupsMap[pid]) {
            groupsMap[pid] = {
              pid: pid,
              patient: req.patientName || "Unknown Patient",
              bloodGroup: req.bloodGroup || "N/A",
              transfusions: [],
            };
          }

          let dateText = "N/A";
          if (req.createdAt) {
            try {
              dateText = new Date(req.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });
            } catch (e) { }
          }

          groupsMap[pid].transfusions.push({
            date: dateText,
            unitId: req.requestId || "BLD-1",
            component: "Whole Blood",
            quantity: `${req.quantity} Unit${req.quantity > 1 ? "s" : ""}`,
            ward: req.urgency === "Emergency" ? "ICU / Emergency" : "General Ward",
            status: req.status,
            rejectionReason: req.rejectionReason || "",
          });
        });

        setTransfusionsList(Object.values(groupsMap));
      } catch (err) {
        console.error("Failed to load transfusion history:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTransfusions();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const filtered = transfusionsList.filter(
    (p) =>
      p.patient.toLowerCase().includes(search.toLowerCase()) ||
      p.pid.toLowerCase().includes(search.toLowerCase()) ||
      p.bloodGroup.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, currentPage, itemsPerPage]);

  return (
    <div className="space-y-5">
      {/* Search Bar */}
      <SectionCard className="!p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, PID or blood group..."
              className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 placeholder:text-slate-400 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/10 transition-all"
            />
          </div>
          <button className="flex items-center gap-1.5 px-4 py-2.5 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-600 bg-white hover:bg-slate-50 active:scale-95 cursor-pointer transition-all">
            <Filter size={13} /> Filter by Ward
          </button>
        </div>
      </SectionCard>

      {/* Patient Cards */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center text-slate-400 font-semibold text-xs flex items-center justify-center gap-2.5 shadow-xs">
            <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
            <span>Loading transfusion history...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center text-slate-400 font-semibold text-xs shadow-xs">
            No transfusion records found. Processed blood unit transfers from doctor requests will appear here.
          </div>
        ) : (
          paginatedList.map((patient) => (
            <div key={patient.pid} className="bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl shadow-xs hover:shadow-sm transition-all overflow-hidden">
              {/* Patient Header */}
              <div
                className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                onClick={() => setExpanded(expanded === patient.pid ? null : patient.pid)}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#061E8A]/10 text-[#061E8A] flex items-center justify-center font-bold shadow-xs">
                    <UserRound size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[14px] font-extrabold text-slate-900 leading-tight">{patient.patient}</p>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200/80">
                        {patient.bloodGroup}
                      </span>
                      {patient.transfusions.some((t) => t.status === "Rejected") && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                          <XCircle size={11} className="text-rose-500" /> Rejected
                        </span>
                      )}
                      {patient.transfusions.some((t) => t.status !== "Rejected") && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 size={11} className="text-emerald-500" /> Transferred
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 mt-1">
                      <span className="text-[11px] font-bold text-slate-400">PID: {patient.pid}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[11px] font-bold text-slate-500">{patient.transfusions.length} Record(s)</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">{expanded === patient.pid ? "Hide Details" : "View Details"}</span>
                  <div className={`w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center transition-transform duration-200 ${expanded === patient.pid ? "rotate-90 bg-[#061E8A]/10 text-[#061E8A]" : ""}`}>
                    <ChevronRight size={15} />
                  </div>
                </div>
              </div>

              {/* Transfusion Details Table */}
              {expanded === patient.pid && (
                <div className="border-t border-slate-100 bg-slate-50/40 p-4 sm:p-5">
                  <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/80 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-100">
                            {["Date", "Sample ID", "Component", "Quantity", "Ward", "Status / Details"].map((h) => (
                              <th key={h} className="py-3.5 px-5">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {patient.transfusions.map((t, i) => (
                            <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                              <td className="py-4 px-5 font-bold text-slate-600 whitespace-nowrap">{t.date}</td>
                              <td className="py-4 px-5 whitespace-nowrap">
                                <span className="font-mono text-slate-800 bg-slate-100/80 border border-slate-200/60 px-2.5 py-1 rounded-md text-[11px] font-bold">
                                  {t.unitId}
                                </span>
                              </td>
                              <td className="py-4 px-5 font-semibold text-slate-700 whitespace-nowrap">{t.component}</td>
                              <td className="py-4 px-5 font-extrabold text-slate-800 whitespace-nowrap">{t.quantity}</td>
                              <td className="py-4 px-5 font-semibold text-slate-600 whitespace-nowrap">{t.ward}</td>
                              <td className="py-4 px-5 min-w-[220px]">
                                {t.status === "Rejected" ? (
                                  <div className="space-y-1.5">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
                                      <XCircle size={12} className="text-rose-500" /> Rejected
                                    </span>
                                    {t.rejectionReason && (
                                      <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100 text-[11px] text-rose-800 flex items-start gap-2 max-w-sm">
                                        <AlertCircle size={13} className="text-rose-500 shrink-0 mt-0.5" />
                                        <div className="space-y-0.5">
                                          <span className="font-extrabold text-rose-900 block text-[9px] uppercase tracking-wider">Reason for Rejection</span>
                                          <p className="leading-tight font-semibold text-rose-800">{t.rejectionReason}</p>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                                    <CheckCircle2 size={12} className="text-emerald-500" /> Approved &amp; Transferred
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination Bar */}
      {!loading && filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80 text-xs text-slate-500 font-semibold px-1">
          <div className="flex items-center gap-3">
            <div>
              Showing <span className="font-extrabold text-slate-800">{Math.min(filtered.length, (currentPage - 1) * itemsPerPage + 1)}</span> to{" "}
              <span className="font-extrabold text-slate-800">{Math.min(filtered.length, currentPage * itemsPerPage)}</span> of{" "}
              <span className="font-extrabold text-slate-800">{filtered.length}</span> patient records
            </div>
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <span className="text-slate-400 font-semibold">Rows:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-0.5 font-bold text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#061E8A]"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
              title="Previous Page"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-3 py-1 border rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  currentPage === page
                    ? "bg-[#061E8A] border-[#061E8A] text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 text-slate-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
              title="Next Page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BloodBank() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSamples = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const data = await getAllBloodUnits();
      setSamples(data);
    } catch (err) {
      console.error("Failed to load blood samples:", err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchSamples(false);

    const interval = setInterval(() => {
      fetchSamples(true);
    }, 4000);

    const handleSync = () => {
      fetchSamples(true);
    };

    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchSamples(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeTab]);

  const renderTab = () => {
    switch (activeTab) {
      case "dashboard": return <DashboardTab samples={samples} loading={loading} fetchSamples={fetchSamples} />;
      case "samples": return <BloodSamplesTab samples={samples} loading={loading} fetchSamples={fetchSamples} />;
      case "donors": return <DonorManagementTab />;
      case "components": return <BloodComponentsTab samples={samples} loading={loading} />;
      case "transfusion": return <TransfusionHistoryTab />;
      default: return <DashboardTab samples={samples} loading={loading} />;
    }
  };

  return (
    <div className="space-y-6 p-6 font-sans">
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Blood Bank</h1>
          <p className="text-[11px] font-semibold text-slate-400 mt-0.5">Inventory • Donors • Components • Transfusions</p>
        </div>
        <button
          onClick={() => navigate("/admin/blood-bank/add")}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
        >
          <Plus size={14} />
          <span>Add Blood Unit</span>
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl w-fit overflow-x-auto">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${active
                ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                : "text-slate-500 hover:text-slate-700"
                }`}
            >
              <tab.icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {renderTab()}
    </div>
  );
}
