import React, { useState, useMemo, useEffect } from "react";
import customSwal from "../../../utils/customSwal.js";
import axios from "axios";
import { getAllInventoryItems, getAdminInventoryMedicines, transferAdminInventoryMedicineToPharmacy, createStockMovement, getPendingNurseSupplyRequests, approveNurseSupplyRequest, rejectNurseSupplyRequest, getPendingPharmacySupplyRequests, approvePharmacySupplyRequest, rejectPharmacySupplyRequest } from "../../../services/adminService";
import { markReadByKeyword } from "../services/adminNotificationService";
import AdminConfirmModal from "../components/AdminConfirmModal";

import {
  ClipboardList,
  Wallet,
  AlertOctagon,
  Clock,
  Check,
  X,
  Package,
  Activity,
  Droplet,
  Truck,
  User,
  Calendar,
  AlertTriangle,
  Heart,
  Boxes,
  FileText
} from "lucide-react";

// INITIAL_PENDING_REQUESTS is kept empty to delete all mock pending request data
const INITIAL_PENDING_REQUESTS = [];

export default function PendingRequests() {
  const [requests, setRequests] = useState([]);

  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [approveTarget, setApproveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [outOfStockTarget, setOutOfStockTarget] = useState(null);

  const loadRequests = async () => {
    try {
      const [dbNurseRequests, dbPharmacyRequests, items, meds] = await Promise.all([
        getPendingNurseSupplyRequests().catch(() => []),
        getPendingPharmacySupplyRequests().catch(() => []),
        getAllInventoryItems().catch(() => []),
        getAdminInventoryMedicines().catch(() => [])
      ]);

      const mappedMeds = (meds || []).map(med => ({
        ...med,
        rawId: med.id,
        cost: med.price ? Number(med.price) : 0,
        isAdminMed: true
      }));
      const adminMeds = [...items, ...mappedMeds];
      
      const mappedDbNurseRequests = (dbNurseRequests || []).map((req) => {
        const med = adminMeds.find(m => 
          String(m.id) === String(req.itemId) || 
          (m.rawId && String(m.rawId) === String(req.itemId))
        );
        const price = med ? (med.cost || 0) : 10;
        
        return {
          id: req.id,
          dbId: req.id,
          priority: req.priority || "ROUTINE",
          department: req.wardCode || "Ward Unit",
          requester: req.requesterName || "Nurse",
          requestedOn: new Date(req.requestedAt).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          }),
          value: req.requestedQuantity * price,
          items: [
            { name: req.itemName, qty: req.requestedQuantity, unit: "Units", price: price }
          ],
          medicineId: req.itemId,
          requestedQty: req.requestedQuantity,
          medicineName: req.itemName,
          isDbRequest: true
        };
      });

      const mappedDbPharmacyRequests = (dbPharmacyRequests || []).map((req) => {
        const med = adminMeds.find(m => 
          String(m.id) === String(req.medicineId) || 
          (m.rawId && String(m.rawId) === String(req.medicineId)) ||
          (req.medicineSku && m.sku && m.sku.toLowerCase() === req.medicineSku.toLowerCase())
        );
        const price = req.estimatedUnitCost || (med ? (med.cost || 0) : 15);
        const dateFormatted = req.requestedAt ? new Date(req.requestedAt).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        }) : "Recently";

        const formattedReqId = req.requestId || (req.id ? `PR-${String(req.id).padStart(4, "0")}` : `PR-${req.id}`);
        return {
          id: formattedReqId,
          dbId: req.id,
          requestId: formattedReqId,
          priority: req.priority || "ROUTINE",
          department: "Pharmacy",
          requester: req.requesterName || "Pharmacist Portal",
          requestedOn: dateFormatted,
          vendor: req.vendorName || "Central Pharma Logistics",
          value: req.totalValue || (req.requestedQuantity * price),
          items: [
            { name: `${req.medicineName} (${req.medicineSku || `SKU-${req.medicineId}`})`, qty: req.requestedQuantity, unit: "Units", price: price }
          ],
          medicineId: req.medicineId,
          requestedQty: req.requestedQuantity,
          medicineName: req.medicineName,
          medicineSku: req.medicineSku,
          notes: req.notes,
          isDbPharmacyRequest: true
        };
      });

      let localRequests = [];
      const saved = localStorage.getItem("hms_pending_requests");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            // Keep only local pharmacist requests that aren't already represented in DB requests
            localRequests = parsed.filter(
              (r) => !r.isDbRequest && !r.isDbPharmacyRequest && r.id !== "PR-9023" && r.id !== "PR-9024" &&
                     !mappedDbPharmacyRequests.some(d => String(d.id) === String(r.id))
            );
          }
        } catch (e) {}
      }

      const mergedRaw = [...mappedDbPharmacyRequests, ...mappedDbNurseRequests, ...localRequests];
      const merged = mergedRaw.map((req) => ({
        ...req,
        id: req.id || req.dbId || `REQ-${Math.floor(1000 + Math.random() * 9000)}`
      }));
      setRequests(merged);
      if (merged.length > 0) {
        setSelectedRequestId(prev => merged.some(m => m.id === prev) ? prev : merged[0].id);
      } else {
        setSelectedRequestId("");
      }
      
    } catch (err) {
      console.error("Failed to load requests from DB:", err);
      const saved = localStorage.getItem("hms_pending_requests");
      if (saved) {
        setRequests(JSON.parse(saved));
      }
    }
  };

  useEffect(() => {
    loadRequests();

    const interval = setInterval(() => {
      loadRequests();
    }, 4000);
    
    // Auto-update list when a new request is added from another tab
    window.addEventListener("storage", loadRequests);
    window.addEventListener("hms_request_updated", loadRequests);
    window.addEventListener("focus", loadRequests);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadRequests();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", loadRequests);
      window.removeEventListener("hms_request_updated", loadRequests);
      window.removeEventListener("focus", loadRequests);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Keep selected request in sync if list updates
  const selectedRequest = useMemo(() => {
    const req = requests.find((r) => r.id === selectedRequestId);
    return req || requests[0] || null;
  }, [requests, selectedRequestId]);

  const updateRequestsState = (nextRequests) => {
    setRequests(nextRequests);
    
    // Save only local pharmacist requests back to localStorage to avoid contaminating it with DB requests
    const onlyLocal = nextRequests.filter((r) => !r.isDbRequest);
    localStorage.setItem("hms_pending_requests", JSON.stringify(onlyLocal));
    
    window.dispatchEvent(new Event("storage"));
    window.dispatchEvent(new Event("hms_request_updated"));
    if (nextRequests.length > 0) {
      if (!nextRequests.some((r) => r.id === selectedRequestId)) {
        setSelectedRequestId(nextRequests[0].id);
      }
    } else {
      setSelectedRequestId("");
    }
  };

  // Metrics Calculations (stat cards)
  const stats = useMemo(() => {
    const pendingCount = requests.length;
    const totalValSum = requests.reduce((sum, r) => sum + r.value, 0);
    const urgentOrdersCount = requests.filter((r) => r.priority === "EMERGENCY" || r.priority === "HIGH").length;

    // Formatting currency for stat card (e.g. $45.2k)
    let formattedVal = "$0";
    if (totalValSum >= 1000) {
      formattedVal = `$${(totalValSum / 1000).toFixed(1)}k`;
    } else {
      formattedVal = `$${totalValSum.toFixed(2)}`;
    }

    return {
      pendingCount: pendingCount.toString().padStart(2, "0"),
      totalValue: formattedVal,
      urgentOrders: urgentOrdersCount.toString().padStart(2, "0")
    };
  }, [requests]);

  const cleanLocalStoragePendingRequests = (req) => {
    if (!req) return;
    try {
      const saved = localStorage.getItem("hms_pending_requests");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(item => {
            if (String(item.id) === String(req.id) || String(item.requestId) === String(req.id) || String(item.id) === String(req.requestId)) {
              return false;
            }
            if (req.medicineId && String(item.medicineId) === String(req.medicineId)) {
              return false;
            }
            if (req.medicineName && item.medicineName && item.medicineName.toLowerCase().trim() === req.medicineName.toLowerCase().trim()) {
              return false;
            }
            return true;
          });
          localStorage.setItem("hms_pending_requests", JSON.stringify(filtered));
        }
      }
    } catch (e) {}
  };

  // Helper for rejecting stock requests
  const executeReject = async (request, reason = "Out of stock in Admin Inventory") => {
    cleanLocalStoragePendingRequests(request);
    if (request.isDbPharmacyRequest) {
      try {
        await rejectPharmacySupplyRequest(request.dbId, reason, "System Administrator");
      } catch (dbErr) {
        console.error("Failed to reject pharmacy supply request in DB:", dbErr);
      }
    } else if (request.isDbRequest) {
      try {
        await rejectNurseSupplyRequest(request.dbId, reason);
      } catch (dbErr) {
        console.error("Failed to update status in DB:", dbErr);
      }
    }
    const next = requests.filter((r) => r.id !== request.id);
    updateRequestsState(next);

    // Clear matching admin notification
    if (request.id || request.requestId || request.medicineName) {
      markReadByKeyword(request.id || request.requestId || request.medicineName);
      markReadByKeyword("Stock Request");
    }

    // Only send pharmacy notification if this request was strictly from the pharmacy portal
    const isPharmacyRequest = request.isDbPharmacyRequest || (!request.isDbRequest && request.department === "Pharmacy");
    if (isPharmacyRequest) {
      try {
        const savedApproved = localStorage.getItem("hms_approved_notifications");
        const approvedList = savedApproved ? JSON.parse(savedApproved) : [];
        const qty = request.requestedQty || (request.items && request.items[0]?.qty) || 100;
        const medName = request.medicineName || (request.items && request.items[0]?.name) || "Stock";
        const newNotif = {
          id: `rejected-${request.id || Date.now()}`,
          type: "rejected-stock",
          department: "Pharmacy",
          severity: "error",
          title: "Stock Request Rejected (Out of Stock)",
          message: `Admin rejected request #${request.id} for ${medName} (${qty} units). Reason: ${reason}`,
          medicineId: request.medicineId,
          route: request.medicineId ? `/medicines/${request.medicineId}` : "/inventory",
          firstSeenAt: Date.now()
        };
        localStorage.setItem("hms_approved_notifications", JSON.stringify([newNotif, ...approvedList]));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("hms_notification_added"));
        window.dispatchEvent(new Event("pharmacist-notifications-sync"));
      } catch (e) {
        console.error("Failed to save rejected notification:", e);
      }
    }
  };

  // Handle Approve Action
  const handleApprove = async (request) => {
    if (!request) return;

    const requestedQty = request.requestedQty || (request.items && request.items[0]?.qty) || 1;
    const medName = request.medicineName || (request.items && request.items[0]?.name) || "";

    let adminMed = null;
    try {
      const [items, meds] = await Promise.all([
        getAllInventoryItems().catch(() => []),
        getAdminInventoryMedicines().catch(() => [])
      ]);
      const mappedMeds = (meds || []).map(med => ({
        ...med,
        rawId: med.id,
        cost: med.price ? Number(med.price) : 0,
        isAdminMed: true
      }));
      const adminMeds = [...items, ...mappedMeds];

      if (Array.isArray(adminMeds)) {
        adminMed = adminMeds.find(m => {
          // If it's a DB request (Nurse supply request), match by database ID
          if (request.isDbRequest) {
            return (
              String(m.id) === String(request.medicineId) ||
              (m.rawId && String(m.rawId) === String(request.medicineId))
            );
          }

          // If it's a pharmacy request, match by exact requested medicine name or SKU
          let targetSku = request.medicineSku || "";
          if (!targetSku && request.items && request.items[0]?.name) {
            const match = request.items[0].name.match(/\(([^)]+)\)/);
            if (match) {
              targetSku = match[1];
            }
          }

          const mSku = (m.sku || "").toLowerCase().trim();
          const reqSku = targetSku.toLowerCase().trim();

          if (reqSku && mSku && mSku === reqSku) {
            return true;
          }

          const mName = (m.name || "").toLowerCase().trim();
          const reqName = (medName || "").toLowerCase().trim();
          
          if (mName && reqName) {
            const cleanReqName = reqName.replace(/\s*\([^)]*\)\s*$/, "").trim();
            const cleanMName = mName.replace(/\s*\([^)]*\)\s*$/, "").trim();
            if (cleanMName === cleanReqName || cleanMName.includes(cleanReqName) || cleanReqName.includes(cleanMName)) {
              return true;
            }
          }

          return false;
        });
      }
    } catch (e) {
      console.error("Failed to fetch admin inventory for stock check:", e);
    }

    const availableStock = adminMed ? (adminMed.stock || 0) : 0;

    if (!adminMed || availableStock < requestedQty) {
      setOutOfStockTarget({ request, requestedQty, availableStock });
      return;
    }

    setApproveTarget({ request, adminMed, requestedQty, availableStock });
  };

  const executeApprove = async () => {
    if (!approveTarget) return;
    const { request, adminMed, requestedQty, availableStock } = approveTarget;
    setApproveTarget(null);

    if (request.isDbPharmacyRequest) {
      try {
        await approvePharmacySupplyRequest(request.dbId, requestedQty, "System Administrator");
      } catch (dbErr) {
        console.error("Failed to update status in DB:", dbErr);
      }
    } else if (request.isDbRequest) {
      try {
        await approveNurseSupplyRequest(request.dbId, requestedQty);
      } catch (dbErr) {
        console.error("Failed to update status in DB:", dbErr);
      }
    } else {
      try {
        const transferId = adminMed.rawId || adminMed.id;
        await transferAdminInventoryMedicineToPharmacy(transferId, requestedQty, "Admin (Approved Request)");
      } catch (err) {
        console.warn("Error transferring admin stock to pharmacy:", err);
      }
    }

    cleanLocalStoragePendingRequests(request);

    const next = requests.filter((r) => r.id !== request.id);
    updateRequestsState(next);

    // Only send pharmacy notification if this request was strictly from the pharmacy portal
    const isPharmacyRequest = request.isDbPharmacyRequest || (!request.isDbRequest && request.department === "Pharmacy");
    if (isPharmacyRequest) {
      try {
        const savedApproved = localStorage.getItem("hms_approved_notifications");
        const approvedList = savedApproved ? JSON.parse(savedApproved) : [];
        const confirmedMedName = request.medicineName || (adminMed ? adminMed.name : "") || (request.items && request.items[0]?.name) || "Medicine";
        const newNotif = {
          id: `approved-${request.id || Date.now()}`,
          type: "approved-stock",
          department: "Pharmacy",
          severity: "success",
          title: "Stock Request Approved by Admin",
          message: `Admin approved request #${request.id} for ${confirmedMedName} (${requestedQty} units). Stocks dispatched to inventory.`,
          medicineId: request.medicineId || (adminMed ? adminMed.id : undefined),
          medicineName: confirmedMedName,
          route: request.medicineId ? `/medicines/${request.medicineId}` : "/inventory",
          firstSeenAt: Date.now()
        };
        localStorage.setItem("hms_approved_notifications", JSON.stringify([newNotif, ...approvedList]));
        window.dispatchEvent(new Event("stock_movements_updated"));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new Event("hms_notification_added"));
        window.dispatchEvent(new Event("pharmacist-notifications-sync"));
        window.dispatchEvent(new Event("hms_request_updated"));
      } catch (e) {
        console.error("Failed to save approved notification:", e);
      }
    }

    // Clear matching admin notification
    if (request.id || request.requestId || request.medicineName) {
      markReadByKeyword(request.id || request.requestId || request.medicineName);
      markReadByKeyword("Stock Request");
    }

    const medDisplayName = adminMed?.name || request.medicineName || (request.items && request.items[0]?.name) || "Medicine";
    await customSwal.fire({
      icon: "success",
      title: "Stock Request Approved!",
      html: `Stock request for <b class="text-slate-800 font-extrabold">${requestedQty} units</b> of <b class="text-slate-800 font-extrabold">${medDisplayName}</b> (Req #${request.id}) has been approved and dispatched.`,
      showConfirmButton: false,
      timer: 2000,
      timerProgressBar: false
    });
  };

  // Handle Reject Action
  const handleReject = (request) => {
    if (!request) return;
    setRejectTarget(request);
  };

  const confirmRejectAction = (reason) => {
    if (!rejectTarget) return;
    const request = rejectTarget;
    setRejectTarget(null);

    executeReject(request, reason);
    customSwal.error(`Request #${request.id} rejected.`);
  };

  // Priority color formatting helper
  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "EMERGENCY":
        return "bg-[#FFEBEE] text-[#D84B4B] border border-red-100";
      case "HIGH":
        return "bg-orange-50 text-orange-500 border border-orange-100";
      default: // ROUTINE
        return "bg-blue-50 text-[#061E8A] border border-blue-150";
    }
  };

  // Details items icon helper
  const getItemIcon = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes("monitor") || lower.includes("defibrillator") || lower.includes("vital")) {
      return <Activity className="text-blue-500 shrink-0" size={16} />;
    }
    if (lower.includes("blood") || lower.includes("infusion")) {
      return <Droplet className="text-red-500 shrink-0" size={16} />;
    }
    return <Package className="text-slate-500 shrink-0" size={16} />;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header section */}
      <div>
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1 select-none">
          <span>Inventory</span>
          <span className="text-[9px] text-slate-300">&#9658;</span>
          <span className="text-[#061E8A]">Pending Approvals</span>
        </div>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">
          Pending Approvals
        </h1>
      </div>

      {/* Top Stat Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <PendingStatCard
          label="Pending Requests"
          value={stats.pendingCount}
          icon={ClipboardList}
          isBlueBorder
        />
        <PendingStatCard
          label="Total Value"
          value={stats.totalValue}
          icon={Wallet}
          isBlueBorder
        />
        <PendingStatCard
          label="Urgent Orders"
          value={stats.urgentOrders}
          icon={AlertOctagon}
          isOrangeBorder={parseInt(stats.urgentOrders) > 0}
        />
      </div>

      {/* Main content layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left Section: Pending Approvals list table */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden xl:col-span-2">
          {/* Table Header toolbar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 select-none">
            <h2 className="text-xs font-black text-[#061E8A] uppercase tracking-wider">
              Pending Approvals
            </h2>
          </div>

          {/* Approvals Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider select-none">
                  <th className="py-3 px-6">ID & Priority</th>
                  <th className="py-3 px-6">Department</th>
                  <th className="py-3 px-6">Value</th>
                  <th className="py-3 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-16 text-center text-gray-400 font-medium bg-white">
                      <Check className="mx-auto text-emerald-500 mb-2" size={24} />
                      All pending approvals have been successfully processed!
                    </td>
                  </tr>
                ) : (
                  requests.map((req) => (
                    <tr
                      key={req.id}
                      onClick={() => setSelectedRequestId(req.id)}
                      className={`transition-colors cursor-pointer ${
                        selectedRequestId === req.id ? "bg-slate-50/80" : "hover:bg-slate-50/30 bg-white"
                      }`}
                    >
                      {/* ID and Priority Badge */}
                      <td className="py-4 px-6">
                        <div className="space-y-1.5">
                          <p className="font-bold text-[#061E8A] text-xs">#{req.id}</p>
                          <span
                            className={`text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wide select-none ${getPriorityStyle(
                              req.priority
                            )}`}
                          >
                            {req.priority}
                          </span>
                        </div>
                      </td>

                      {/* Department and Requester */}
                      <td className="py-4 px-6">
                        <p className="font-bold text-slate-800">{req.department}</p>
                        <p className="text-[10px] text-gray-400 mt-1 font-semibold flex items-center gap-1 select-none">
                          <User size={10} className="text-gray-300" />
                          <span>Requested by {req.requester}</span>
                        </p>
                      </td>

                      {/* Value */}
                      <td className="py-4 px-6">
                        <p className="font-bold text-slate-700">
                          ${req.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </td>

                      {/* Direct Inline Action Buttons */}
                      <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => handleApprove(req)}
                            className="p-1.5 text-[#0D7A5F] hover:text-[#09624d] hover:bg-[#0D7A5F]/10 rounded-lg border border-transparent hover:border-[#0D7A5F]/20 transition-all cursor-pointer"
                            title="Approve & Send"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={() => handleReject(req)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-100 transition-all cursor-pointer"
                            title="Reject Request"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Section: Request Details Inspector Sidebar */}
        <div className="xl:col-span-1">
          {selectedRequest ? (
            <div className="flex flex-col rounded-2xl shadow-sm border border-gray-200 overflow-hidden bg-white">
              {/* Sidebar Header */}
              <div className="bg-[#061E8A] text-white p-5 flex flex-col gap-1.5 select-none relative">
                <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                  Request Details
                </p>
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base tracking-wide">
                    #{selectedRequest.id}
                  </h3>
                  <span className="bg-red-500/25 text-red-200 border border-red-500/30 text-[8px] px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                    Priority: {selectedRequest.priority}
                  </span>
                </div>
              </div>

              {/* Sidebar Body */}
              <div className="p-6 space-y-6">
                {/* Meta details list */}
                <div className="grid grid-cols-2 gap-2 border-b border-slate-100 pb-5 text-left select-none">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                      Dept
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-800 mt-1 block leading-tight">
                      {selectedRequest.department.replace(" Unit", "").replace(" Dept", "").replace(" Room", "")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                      Requested On
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-800 mt-1 block leading-tight">
                      {selectedRequest.requestedOn.split(",")[0]}
                    </span>
                  </div>
                </div>

                {/* List items requested */}
                <div className="space-y-3">
                  <h4 className="text-[9px] font-black text-slate-450 uppercase tracking-widest select-none">
                    Link Items ({selectedRequest.items.length})
                  </h4>

                  <div className="space-y-2.5 max-h-[200px] overflow-y-auto pr-1">
                    {selectedRequest.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-slate-100 hover:border-slate-200 transition-all rounded-xl p-3 flex items-center justify-between shadow-sm"
                      >
                        <div className="flex items-center gap-3 text-left">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                            {getItemIcon(item.name)}
                          </div>
                          <div>
                            <p className="font-extrabold text-[#061E8A] text-[11px] leading-tight max-w-[150px] truncate">
                              {item.name}
                            </p>
                            <p className="text-[9px] text-gray-400 mt-0.5 font-bold">
                              Qty: {item.qty} {item.unit}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-slate-800 text-[11px]">
                            ${(item.qty * item.price).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Subtotals breakdown */}
                <div className="border-t border-slate-100 pt-5 space-y-2 text-left select-none">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Subtotal</span>
                    <span className="text-slate-700">
                      ${selectedRequest.value.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Shipping & Tax</span>
                    <span className="text-emerald-600 font-bold">Included</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-black">
                    <span className="text-slate-800 uppercase tracking-wide">Total Amount</span>
                    <span className="text-[#061E8A] text-sm font-black">
                      ${selectedRequest.value.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleReject(selectedRequest)}
                    className="flex-1 px-4 py-2.5 border border-rose-200 text-rose-500 hover:bg-rose-50 transition-all font-bold text-xs rounded-xl flex items-center justify-center cursor-pointer"
                  >
                    Reject Request
                  </button>
                  <button
                    onClick={() => handleApprove(selectedRequest)}
                    className="flex-1 px-4 py-2.5 bg-[#0D7A5F] hover:bg-[#09624d] text-white transition-all font-bold text-xs rounded-xl shadow-lg shadow-[#0D7A5F]/15 flex items-center justify-center cursor-pointer"
                  >
                    Approve & Send
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400 select-none">
              <Check className="mx-auto text-slate-300 mb-2" size={30} />
              <p className="text-xs font-bold">No Request Selected</p>
              <p className="text-[10px] text-slate-400 mt-1">
                Select a request from the table to view links and process.
              </p>
            </div>
          )}
        </div>
      </div>
      
      <AdminConfirmModal
        open={!!approveTarget}
        title={`Approve Pharmacy Item: ${approveTarget?.adminMed?.name}`}
        message={`Are you sure you want to approve request #${approveTarget?.request?.id} and dispatch ${approveTarget?.requestedQty} units of ${approveTarget?.adminMed?.name}?`}
        confirmText="Confirm Approval"
        cancelText="Cancel"
        confirmColor="bg-[#061E8A] hover:bg-[#0A2BA8] focus:ring-[#061E8A]/20"
        iconType="success"
        onConfirm={executeApprove}
        onCancel={() => setApproveTarget(null)}
      />

      <AdminConfirmModal
        open={!!rejectTarget}
        title={`Reject Request: #${rejectTarget?.id}`}
        message={`Are you sure you want to reject and cancel purchase request #${rejectTarget?.id}?`}
        confirmText="Confirm Rejection"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Rejection --"
        reasons={[
          { value: "Out of Stock", label: "Out of Stock in Admin Inventory" },
          { value: "Expired Stock", label: "Expired Stock" },
          { value: "Supplier Delay", label: "Supplier Delay / Delayed Delivery" },
          { value: "Discontinued Item", label: "Discontinued Medicine" },
          { value: "Invalid Request", label: "Invalid Request Details" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmRejectAction}
        onCancel={() => setRejectTarget(null)}
      />

      <AdminConfirmModal
        open={!!outOfStockTarget}
        title="Cannot Approve: Out of Stock"
        message={
          outOfStockTarget ? (
            <span>
              Insufficient stock in Admin Inventory. Requested: <strong className="text-red-600">{outOfStockTarget.requestedQty} units</strong>, Available: <strong className="text-slate-700">{outOfStockTarget.availableStock} units</strong>. Would you like to reject this request now?
            </span>
          ) : ""
        }
        confirmText="Reject Request"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        onConfirm={() => {
          if (outOfStockTarget) {
            executeReject(outOfStockTarget.request, `Out of stock in Admin Inventory (Available: ${outOfStockTarget.availableStock}, Requested: ${outOfStockTarget.requestedQty})`);
            customSwal.error(`Request #${outOfStockTarget.request.id} rejected due to insufficient stock.`);
            setOutOfStockTarget(null);
          }
        }}
        onCancel={() => setOutOfStockTarget(null)}
      />
    </div>
  );
}

// ─── Shared Sub-components ────────────────────────────────────────────────────

function PendingStatCard({ label, value, icon: Icon, isBlueBorder, isOrangeBorder }) {
  const borderClass = isBlueBorder
    ? "border-l-[#061E8A]"
    : isOrangeBorder
    ? "border-l-orange-500"
    : "border-l-transparent";

  return (
    <div
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex items-center justify-between min-h-[105px] ${borderClass}`}
    >
      <div className="space-y-1">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider select-none">
          {label}
        </p>
        <span className="text-3xl font-black text-[#061E8A] leading-none block select-none">
          {value}
        </span>
      </div>
      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-[#061E8A] shrink-0">
        <Icon size={18} />
      </div>
    </div>
  );
}
