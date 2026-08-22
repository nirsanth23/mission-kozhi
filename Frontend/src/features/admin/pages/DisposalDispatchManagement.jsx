import React, { useEffect, useState, useMemo } from "react";
import {
  Trash2,
  Search,
  Filter,
  Calendar,
  Eye,
  Info,
  FileText,
  Clock,
  ShieldAlert,
  Boxes,
  HardDrive,
  Download,
  X,
  User,
  ChevronLeft,
  ChevronRight,
  Droplet,
  RotateCcw
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getAllDisposals, deleteDisposalRecord, restockDisposalRecord } from "../../../services/adminService";
import customSwal from "../../../utils/customSwal";
import Breadcrumbs from "../components/Breadcrumbs";
import AdminConfirmModal from "../components/AdminConfirmModal";

export default function DisposalDispatchManagement() {
  const [disposals, setDisposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [selectedReason, setSelectedReason] = useState("ALL");
  const [selectedRecord, setSelectedRecord] = useState(null); // For detail drawer modal

  // Confirmation Modals State
  const [restockTarget, setRestockTarget] = useState(null);
  const [hardDeleteTarget, setHardDeleteTarget] = useState(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    fetchDisposals();
  }, []);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedType, selectedReason]);

  const fetchDisposals = async () => {
    try {
      setLoading(true);
      const data = await getAllDisposals();
      setDisposals(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching disposals:", err);
      setError("Failed to load disposal and dispatch records.");
    } finally {
      setLoading(false);
    }
  };

  const handleRestockClick = (record) => {
    if (!record) return;
    setRestockTarget(record);
  };

  const handleHardDeleteClick = (record) => {
    if (!record) return;
    setHardDeleteTarget(record);
  };

  const executeRestock = async () => {
    if (!restockTarget) return;
    const target = restockTarget;
    setRestockTarget(null);
    try {
      await restockDisposalRecord(target.id);
      setDisposals(prev => prev.filter(d => d.id !== target.id));
      if (selectedRecord?.id === target.id) setSelectedRecord(null);
      customSwal.success(`"${target.itemName}" restocked successfully to active inventory.`);
    } catch (err) {
      console.error("Restock failed:", err);
      customSwal.error(err.response?.data?.message || "Failed to restock item.");
    }
  };

  const executeHardDelete = async () => {
    if (!hardDeleteTarget) return;
    const target = hardDeleteTarget;
    setHardDeleteTarget(null);
    try {
      await deleteDisposalRecord(target.id);
      setDisposals(prev => prev.filter(d => d.id !== target.id));
      if (selectedRecord?.id === target.id) setSelectedRecord(null);
      customSwal.success("Disposal record permanently deleted.");
    } catch (err) {
      console.error("Delete failed:", err);
      customSwal.error(err.response?.data?.message || "Failed to permanently delete disposal record.");
    }
  };

  // Extract unique reasons for filters
  const uniqueReasons = useMemo(() => {
    const reasons = disposals.map(d => d.reason).filter(Boolean);
    return ["ALL", ...new Set(reasons)];
  }, [disposals]);

  // Statistics calculation
  const stats = useMemo(() => {
    const total = disposals.length;
    const medicineCount = disposals.filter(d => d.recordType === "MEDICINE").length;
    const stockBatchCount = disposals.filter(d => d.recordType === "STOCK_BATCH").length;
    const assetCount = disposals.filter(d => d.recordType === "ASSET").length;
    const prescriptionCount = disposals.filter(d => d.recordType === "PRESCRIPTION").length;
    const bloodUnitCount = disposals.filter(d => d.recordType === "BLOOD_UNIT").length;

    return {
      total,
      pharmacyCount: medicineCount + stockBatchCount,
      bloodUnitCount,
      assetCount,
      prescriptionCount
    };
  }, [disposals]);

  // Filtered list
  const filteredDisposals = useMemo(() => {
    return disposals.filter(d => {
      // Type filter
      if (selectedType !== "ALL") {
        if (selectedType === "PHARMACY" && d.recordType !== "MEDICINE" && d.recordType !== "STOCK_BATCH") return false;
        if (selectedType === "BLOOD_UNIT" && d.recordType !== "BLOOD_UNIT") return false;
        if (selectedType === "ASSET" && d.recordType !== "ASSET") return false;
        if (selectedType === "PRESCRIPTION" && d.recordType !== "PRESCRIPTION") return false;
      }

      // Reason filter
      if (selectedReason !== "ALL" && d.reason !== selectedReason) return false;

      // Search query filter (matches name, reference code, authorized user, or details)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = d.itemName?.toLowerCase().includes(query);
        const matchesRef = d.referenceCode?.toLowerCase().includes(query);
        const matchesUser = d.disposedBy?.toLowerCase().includes(query);
        const matchesDetails = d.details?.toLowerCase().includes(query);

        return matchesName || matchesRef || matchesUser || matchesDetails;
      }

      return true;
    });
  }, [disposals, selectedType, selectedReason, searchQuery]);

  // Pagination Calculations
  const totalPages = Math.ceil(filteredDisposals.length / itemsPerPage) || 1;
  const paginatedDisposals = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredDisposals.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredDisposals, currentPage, itemsPerPage]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 2) {
        end = 4;
      }
      if (currentPage >= totalPages - 1) {
        start = totalPages - 3;
      }

      if (start > 2) {
        pages.push("...");
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push("...");
      }

      pages.push(totalPages);
    }
    return pages;
  };

  const shouldExcludeDetailKey = (key) => {
    if (!key) return false;
    const lower = key.trim().toLowerCase();
    return (
      lower.includes("item id") ||
      lower.includes("medicine id") ||
      lower.includes("serial") ||
      lower === "item_id" ||
      lower === "medicine_id" ||
      lower === "serialnumber" ||
      lower === "serial_number"
    );
  };

  const cleanDetailString = (detailStr) => {
    if (!detailStr) return "";
    return detailStr
      .split(", ")
      .filter((part) => {
        const key = part.split(": ")[0];
        return !shouldExcludeDetailKey(key);
      })
      .join(", ");
  };

  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const now = new Date();

      // Top Decorative Accent Bar (#061E8A)
      doc.setFillColor(6, 30, 138);
      doc.rect(36, 20, pageWidth - 72, 4, "F");

      // Hospital & Report Title
      doc.setFontSize(18);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Healing Nest Care", 36, 45);

      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text("DISPOSAL & DISPATCH MANAGEMENT REGISTRY REPORT", 36, 64);

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${now.toLocaleString("en-GB")}   |   Type Filter: ${selectedType}   |   Reason Filter: ${selectedReason}   |   Total Records: ${filteredDisposals.length}`, 36, 80);

      // Summary KPI Stat Card
      doc.setFillColor(243, 246, 250);
      doc.roundedRect(36, 92, pageWidth - 72, 44, 4, 4, "F");

      doc.setFontSize(8.5);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Total Disposals:", 52, 110);
      doc.text("Pharmacy / Stock:", 210, 110);
      doc.text("Lab & Diagnostics:", 380, 110);
      doc.text("Assets / Equipment:", 550, 110);
      doc.text("General / Other:", 710, 110);

      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text(`${stats.total}`, 52, 126);
      doc.text(`${stats.pharmacyCount}`, 210, 126);
      doc.text(`${stats.labCount}`, 380, 126);
      doc.text(`${stats.assetsCount}`, 550, 126);
      doc.text(`${stats.othersCount}`, 710, 126);

      // Table Header & Rows
      const tableHeaders = [
        ["ID", "Record Type", "Ref Code", "Item Name", "Reason", "Disposed Date", "Disposed By", "Details"]
      ];

      const tableRows = filteredDisposals.map((d) => [
        d.id,
        d.recordType || "-",
        d.referenceCode || "-",
        d.itemName || "-",
        d.reason || "-",
        d.disposedAt || "-",
        d.disposedBy || "System",
        cleanDetailString(d.details) || "-"
      ]);

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 148,
        styles: { fontSize: 8, cellPadding: 5, textColor: [30, 41, 59] },
        headStyles: { fillColor: [6, 30, 138], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        theme: "striped",
        margin: { left: 36, right: 36, bottom: 40 },
        columnStyles: {
          0: { cellWidth: 35 },
          1: { cellWidth: 70 },
          2: { cellWidth: 75 },
          3: { cellWidth: 120 },
          4: { cellWidth: 95 },
          5: { cellWidth: 90 },
          6: { cellWidth: 75 },
          7: { cellWidth: "auto" }
        },
        didDrawPage: (data) => {
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}`,
            pageWidth - 36,
            pageHeight - 20,
            { align: "right" }
          );
          doc.text(
            "Healing Nest Care — Confidential Healthcare Disposal Audit Report",
            36,
            pageHeight - 20
          );
        }
      });

      doc.save(`Disposal_Management_Report_${now.toISOString().split("T")[0]}.pdf`);
      customSwal.success("PDF Downloaded", "Successfully downloaded the Disposal Management PDF report.");
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      customSwal.error("Export Failed", "Could not generate PDF report.");
    }
  };

  // Helper for Item detail preview/sub-title
  const getDetailPreview = (record) => {
    if (!record.details) return "No properties logged";
    const cleaned = cleanDetailString(record.details);
    if (!cleaned) return "No properties logged";
    const items = cleaned.split(", ");
    return items.slice(0, 3).join(" • ");
  };

  // Custom styling helper for record types
  const getRecordTypeBadge = (type) => {
    switch (type) {
      case "MEDICINE":
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-blue-50 text-blue-700 border border-blue-100/50 rounded-md">Medicine</span>;
      case "STOCK_BATCH":
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-teal-50 text-teal-700 border border-teal-100/50 rounded-md">Inventory </span>;
      case "BLOOD_UNIT":
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-red-50 text-red-700 border border-red-100/50 rounded-md">Blood Bank</span>;
      case "ASSET":
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-orange-50 text-orange-700 border border-orange-100/50 rounded-md">Asset</span>;
      case "PRESCRIPTION":
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-purple-50 text-purple-700 border border-purple-100/50 rounded-md">Prescription</span>;
      default:
        return <span className="px-2 py-0.5 text-[9px] font-black tracking-wider uppercase bg-slate-50 text-slate-700 border border-slate-100 rounded-md">{type}</span>;
    }
  };

  // Helper for Lucide icons inside drawer
  const getRecordTypeIcon = (type) => {
    switch (type) {
      case "MEDICINE":
      case "STOCK_BATCH":
        return <Boxes className="w-5 h-5 text-blue-500" />;
      case "BLOOD_UNIT":
        return <Droplet className="w-5 h-5 text-red-500" />;
      case "ASSET":
        return <HardDrive className="w-5 h-5 text-orange-500" />;
      case "PRESCRIPTION":
        return <FileText className="w-5 h-5 text-purple-500" />;
      default:
        return <Trash2 className="w-5 h-5 text-slate-500" />;
    }
  };

  // Custom styling helper for reasons
  const getReasonBadge = (reason) => {
    const cleanReason = (reason || "").trim().toLowerCase();

    let colorClasses = "bg-amber-50 text-amber-700 border-amber-100/60"; // default
    if (cleanReason.includes("expired")) {
      colorClasses = "bg-red-50 text-red-700 border-red-100/60";
    } else if (cleanReason.includes("damaged") || cleanReason.includes("broken")) {
      colorClasses = "bg-rose-50 text-rose-700 border-rose-100/60";
    } else if (cleanReason.includes("dispatch") || cleanReason.includes("ward") || cleanReason.includes("transfer")) {
      colorClasses = "bg-emerald-50 text-emerald-700 border-emerald-100/60";
    } else if (cleanReason.includes("recall")) {
      colorClasses = "bg-orange-50 text-orange-700 border-orange-100/60";
    } else if (cleanReason.includes("write") || cleanReason.includes("off") || cleanReason.includes("waste")) {
      colorClasses = "bg-slate-100 text-slate-700 border-slate-200/80";
    } else if (cleanReason.includes("incorrect") || cleanReason.includes("entry") || cleanReason.includes("cancel")) {
      colorClasses = "bg-slate-50 text-slate-600 border-slate-200/80";
    }

    return (
      <span className={`px-2.5 py-1 rounded-md text-[10px] font-black border tracking-wider uppercase inline-block ${colorClasses}`}>
        {reason}
      </span>
    );
  };

  // Helper for premium user card layout inside cell
  const renderUserAvatar = (username) => {
    const name = username || "System";
    const initials = name.slice(0, 2).toUpperCase();

    let avatarCls = "bg-[#061E8A]/5 text-[#061E8A] border-[#061E8A]/10";
    if (name.toLowerCase() === "system") {
      avatarCls = "bg-slate-100 text-slate-500 border-slate-200/60";
    } else if (name.toLowerCase().includes("admin")) {
      avatarCls = "bg-rose-50 text-rose-700 border-rose-100/50";
    } else if (name.toLowerCase().includes("pharm")) {
      avatarCls = "bg-blue-50 text-blue-700 border-blue-100/50";
    }

    return (
      <div className="flex items-center gap-2.5">
        <div className={`w-7 h-7 rounded-full border flex items-center justify-center text-[10px] font-black shrink-0 ${avatarCls}`}>
          {initials}
        </div>
        <div>
          <div className="font-bold text-slate-700 text-xs leading-none">{name}</div>
          <div className="text-[9px] text-slate-400 font-semibold mt-0.5 uppercase tracking-wider">Authorized Log</div>
        </div>
      </div>
    );
  };

  const formatDate = (isoString) => {
    if (!isoString) return "-";
    try {
      return new Date(isoString).toLocaleString("en-GB", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true
      });
    } catch (e) {
      return isoString;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 p-6 font-sans">

      {/* Breadcrumbs & Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "Inventory", to: "/admin/inventory-control" },
              { label: "Disposal Management" }
            ]}
          />
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight mt-1">
            Disposal Management Registry
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Comprehensive audit logs of soft-deleted, decommissioned, dispatched, or written-off system entities.
          </p>
        </div>

        <button
          onClick={handleExportPDF}
          disabled={filteredDisposals.length === 0}
          className="flex items-center gap-2 border border-slate-200 hover:border-[#061E8A] px-4 py-2.5 bg-white hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 hover:text-[#061E8A] shadow-xs transition-all cursor-pointer disabled:opacity-50"
          title="Export Disposal PDF Report"
        >
          <Download size={14} className="text-[#061E8A]" />
          <span>Export PDF Report</span>
        </button>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">

        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0">
            <Trash2 size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Total Disposals</span>
            <span className="text-xl font-black text-[#061E8A] block mt-0.5">{stats.total}</span>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
            <Boxes size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Pharmacy / Stock</span>
            <span className="text-xl font-black text-[#061E8A] block mt-0.5">{stats.pharmacyCount}</span>
          </div>
        </div>

        {/* Card 3: Blood Bank */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl shrink-0">
            <Droplet size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Blood Bank Units</span>
            <span className="text-xl font-black text-[#061E8A] block mt-0.5">{stats.bloodUnitCount}</span>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl shrink-0">
            <HardDrive size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assets Disposed</span>
            <span className="text-xl font-black text-[#061E8A] block mt-0.5">{stats.assetCount}</span>
          </div>
        </div>

        {/* Card 5 */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0">
            <FileText size={22} />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Cancelled Orders</span>
            <span className="text-xl font-black text-[#061E8A] block mt-0.5">{stats.prescriptionCount}</span>
          </div>
        </div>
      </div>

      {/* Filter and Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

        {/* Filter Controls Header */}
        <div className="p-6 bg-slate-50/50 border-b border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">

          {/* Search bar */}
          <div className="relative col-span-1 md:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, reference code, details..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] transition-all text-slate-700 h-[38px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Type Filter */}
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs font-bold outline-none focus:border-[#061E8A] appearance-none text-slate-600 cursor-pointer h-[38px]"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              <option value="PHARMACY">Pharmacy / Stock</option>
              <option value="BLOOD_UNIT">Blood Bank</option>
              <option value="ASSET">Assets</option>
              <option value="PRESCRIPTION">Prescriptions</option>
            </select>
          </div>

          {/* Reason Filter */}
          <div className="relative">
            <ShieldAlert size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs font-bold outline-none focus:border-[#061E8A] appearance-none text-slate-600 cursor-pointer h-[38px]"
              value={selectedReason}
              onChange={(e) => setSelectedReason(e.target.value)}
            >
              <option value="ALL">All Reasons</option>
              {uniqueReasons.filter(r => r !== "ALL").map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        {/* List Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-20 text-center text-slate-400 italic">
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                <span>Loading disposal logs...</span>
              </div>
            </div>
          ) : error ? (
            <div className="py-20 text-center text-red-500 font-bold">
              {error}
            </div>
          ) : filteredDisposals.length === 0 ? (
            <div className="py-20 text-center text-slate-400 italic font-semibold">
              No matching records found in the disposal database.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-extrabold text-slate-505 uppercase tracking-wider select-none">
                  <th className="py-4 px-6">Disposed Item</th>
                  <th className="py-4 px-6">Reference / Type</th>
                  <th className="py-4 px-6">Date & Time</th>
                  <th className="py-4 px-6">Authorized By</th>
                  <th className="py-4 px-6 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700 bg-white">
                {paginatedDisposals.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/60 transition-colors">

                    {/* Disposed Item & details preview */}
                    <td className="py-4 px-6">
                      <div className="font-extrabold text-slate-800 text-sm">{record.itemName}</div>
                      <div className="text-[10px] text-slate-400 font-semibold mt-1 flex items-center gap-1.5">
                        <Info size={11} className="text-slate-300" />
                        <span className="truncate max-w-xs">{getDetailPreview(record)}</span>
                      </div>
                    </td>

                    {/* Reference & Badge */}
                    <td className="py-4 px-6">
                      <div className="font-mono font-bold text-[#061E8A] text-xs bg-slate-50 border border-slate-200/60 px-2 py-0.5 rounded-md inline-block">
                        {record.referenceCode || "N/A"}
                      </div>
                      <div className="mt-1.5 block">
                        {getRecordTypeBadge(record.recordType)}
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-700">
                        {new Date(record.disposedAt).toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                        {new Date(record.disposedAt).toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </div>
                    </td>

                    {/* Disposed By */}
                    <td className="py-4 px-6">
                      {renderUserAvatar(record.disposedBy)}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedRecord(record)}
                          className="p-1.5 hover:bg-[#061E8A] text-[#061E8A] hover:text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => handleRestockClick(record)}
                          className="p-1.5 hover:bg-emerald-600 text-emerald-700 bg-emerald-50 hover:text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                          title="Restock to original inventory"
                        >
                          <RotateCcw size={14} />
                        </button>
                        <button
                          onClick={() => handleHardDeleteClick(record)}
                          className="p-1.5 hover:bg-red-600 text-red-600 bg-red-50 hover:text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                          title="Delete permanently from database"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {!loading && filteredDisposals.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-slate-50/50 border-t border-slate-100 text-xs gap-4">

            {/* Limit Selector */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-semibold">Show</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-200 rounded px-1.5 py-1 font-semibold text-slate-600 bg-white cursor-pointer focus:outline-none focus:border-[#061E8A]"
              >
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>

            {/* Showing status */}
            <div className="text-slate-500 font-semibold text-center sm:text-left">
              Showing <span className="font-extrabold text-[#061E8A]">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
              <span className="font-extrabold text-[#061E8A]">{Math.min(filteredDisposals.length, currentPage * itemsPerPage)}</span> of{" "}
              <span className="font-extrabold text-[#061E8A]">{filteredDisposals.length}</span> records
            </div>

            {/* Pages Navigation */}
            <div className="flex items-center gap-1.5 text-slate-500 font-bold">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-2 py-1 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Previous Page"
              >
                <ChevronLeft size={14} className="inline" />
              </button>

              {getPageNumbers().map((pageNum, idx) => {
                if (pageNum === "...") {
                  return <span key={`dots-${idx}`} className="px-1.5 select-none text-slate-400">...</span>;
                }
                const isCurrent = pageNum === currentPage;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`px-3 py-1 border rounded cursor-pointer transition-all ${isCurrent
                      ? "bg-[#061E8A] border-[#061E8A] text-white"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-2 py-1 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Next Page"
              >
                <ChevronRight size={14} className="inline" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Side-Drawer/Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/40  z-[100] flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">

            {/* Drawer Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-[#061E8A] text-white">
              <div className="flex items-center gap-3">
                {getRecordTypeIcon(selectedRecord.recordType)}
                <div>
                  <h2 className="text-base font-black">Audit Detail Inspector</h2>
                </div>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-all"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">

              {/* Basic Fields Card */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Item Category</span>
                    <div className="mt-1">{getRecordTypeBadge(selectedRecord.recordType)}</div>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Reference Code</span>
                    <span className="font-bold text-slate-700 mt-1 block">{selectedRecord.referenceCode || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Date of Action</span>
                    <span className="font-bold text-slate-600 mt-1 block">{formatDate(selectedRecord.disposedAt)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Authorized By</span>
                    <span className="font-bold text-slate-700 mt-1 block">{selectedRecord.disposedBy || "System"}</span>
                  </div>
                </div>

                <div className="border-t border-slate-200/60 pt-3">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Action Reason</span>
                  <span className="inline-block mt-1">
                    {getReasonBadge(selectedRecord.reason)}
                  </span>
                </div>
              </div>

              {/* Title Section */}
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description / Name</span>
                <p className="text-sm font-extrabold text-[#061E8A] mt-1 bg-white border border-slate-100 p-3.5 rounded-xl shadow-sm">
                  {selectedRecord.itemName}
                </p>
              </div>

              {/* Detail fields breakdown */}
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">Original Snapshot Details</span>
                <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden text-xs">
                  {selectedRecord.details ? (
                    <div className="divide-y divide-slate-100 font-semibold text-slate-600">
                      {selectedRecord.details
                        .split(", ")
                        .filter((detail) => {
                          const key = detail.split(": ")[0];
                          return !shouldExcludeDetailKey(key);
                        })
                        .map((detail, idx) => {
                          const parts = detail.split(": ");
                          if (parts.length >= 2) {
                            const key = parts[0];
                            const val = parts.slice(1).join(": ");
                            return (
                              <div key={idx} className="p-3 flex justify-between gap-4">
                                <span className="text-slate-400 font-bold">{key}</span>
                                <span className="text-slate-700 font-extrabold text-right">{val}</span>
                              </div>
                            );
                          }
                          return (
                            <div key={idx} className="p-3 text-slate-600">
                              {detail}
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-slate-400 italic">No snapshot details stored.</div>
                  )}
                </div>
              </div>

              {/* Warning Alert */}
              <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-4 flex gap-3 text-xs text-amber-800">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold block">Soft-Deleted Audit Trail</span>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-amber-700/90 font-medium">
                    This record has been safely marked inactive in the primary database. The soft-delete protocol prevents hard purging to satisfy medical compliance and system audit procedures.
                  </p>
                </div>
              </div>

            </div>

            {/* Drawer Footer */}
            <div className="p-6 border-t border-slate-100 flex items-center gap-3 bg-slate-50">
              <button
                onClick={() => handleRestockClick(selectedRecord)}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <RotateCcw size={14} /> Restock Item
              </button>
              <button
                onClick={() => handleHardDeleteClick(selectedRecord)}
                className="py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title="Delete permanently"
              >
                <Trash2 size={14} /> Delete
              </button>
              <button
                onClick={() => setSelectedRecord(null)}
                className="py-2.5 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Admin Confirm Modal for Restock */}
      <AdminConfirmModal
        open={!!restockTarget}
        title="Restock Item to Inventory"
        message={
          restockTarget ? (
            <span>
              Are you sure you want to restock <strong className="text-slate-800 font-bold">{restockTarget.itemName}</strong> (Reference: <code className="text-[#061E8A] font-black">{restockTarget.referenceCode || "N/A"}</code>)? This will restore the item/batch back to active inventory with updated stock totals.
            </span>
          ) : ""
        }
        confirmText="Yes, Restock Item"
        cancelText="Cancel"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
        iconType="success"
        onConfirm={executeRestock}
        onCancel={() => setRestockTarget(null)}
      />

      {/* Admin Confirm Modal for Hard Delete */}
      <AdminConfirmModal
        open={!!hardDeleteTarget}
        title="Permanently Delete Log Record"
        message={
          hardDeleteTarget ? (
            <span>
              Are you sure you want to permanently purge the disposal log for <strong className="text-red-700 font-bold">{hardDeleteTarget.itemName}</strong>? This action cannot be undone and will permanently remove this record from the database.
            </span>
          ) : ""
        }
        confirmText="Yes, Delete Permanently"
        cancelText="Cancel"
        confirmColor="bg-[#BA1A1A] hover:bg-[#a11616] focus:ring-red-500/20"
        iconType="danger"
        onConfirm={executeHardDelete}
        onCancel={() => setHardDeleteTarget(null)}
      />

    </div>
  );
}
