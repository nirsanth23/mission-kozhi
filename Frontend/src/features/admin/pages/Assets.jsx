import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Download,
  Plus,
  Edit,
  Trash2,
  Filter,
  Check,
  HardDrive,
  Activity,
  Calendar,
  DollarSign,
  MapPin,
  X,
  ClipboardList,
  Wrench,
  Percent,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import customSwal from "../../../utils/customSwal.js";
import { getAllAssets, createAsset, updateAsset, deleteAsset, getAllAssetLogs, createAssetLog } from "../../../services/adminService";
import ConfirmDisposalModal from "../../pharmacist/components/ConfirmDisposalModal.jsx";
import AdminConfirmModal from "../components/AdminConfirmModal";

const INITIAL_LOGS = [
  {
    id: "LOG-9982-RV",
    message: "MRI Scanner G-500 moved to Radiology Dept. by Admin Sarah J.",
    time: "2 mins ago"
  },
  {
    id: "LOG-1132-ERR",
    message: "Ventilator V-12 reported malfunctioning in ICU Unit 2. Maintenance ticket M8812 opened.",
    time: "1 hour ago"
  },
  {
    id: "LOG-4412-MNT",
    message: "Batch Update: 45 clinical monitors checked in for bi-annual calibration.",
    time: "4 hours ago"
  }
];

export const getCategoryCode = (categoryName) => {
  if (!categoryName) return "GEN";
  const cat = categoryName.trim().toLowerCase();
  if (cat.includes("equipment")) return "EQU";
  if (cat.includes("furniture")) return "FUR";
  if (cat.includes("facility")) return "FAC";
  if (cat.includes("it") || cat.includes("hardware")) return "ITH";
  const clean = categoryName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return clean.slice(0, 3) || "GEN";
};

export const generateAssetId = (categoryName, currentAssets = []) => {
  const code = getCategoryCode(categoryName);
  const regex = new RegExp(`^AST-${code}-(\\d+)$`, "i");
  let maxNum = 0;
  (currentAssets || []).forEach((a) => {
    const idStr = a.assetId || a.id || "";
    const match = String(idStr).match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  });
  return `AST-${code}-${maxNum + 1}`;
};

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  const getAdminName = () => {
    try {
      const sessionString = localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");
      if (sessionString) {
        const session = JSON.parse(sessionString);
        return session.fullName || "Admin";
      }
    } catch (e) {
      console.error("Failed to parse session:", e);
    }
    return "Admin";
  };

  const [logs, setLogs] = useState([]);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All"); // All, Clinical Equipment, Furniture, Facility Asset, IT Hardware
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, activeTab, categoryFilter]);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [disposalTarget, setDisposalTarget] = useState(null);
  const [maintenanceTarget, setMaintenanceTarget] = useState(null);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [restoreValue, setRestoreValue] = useState("");

  // Form states
  const [form, setForm] = useState({
    id: "",
    name: "",
    badge: "",
    badgeType: "standard",
    serialNumber: "",
    category: "Clinical Equipment",
    purchaseDate: "",
    purchaseValue: "",
    currentValue: "",
    location: "",
    subLocation: ""
  });

  // Fetch assets from backend database
  const fetchAssets = async () => {
    try {
      const data = await getAllAssets();
      setAssets(data);
    } catch (err) {
      console.error("Failed to load assets from backend:", err);
      setAssets([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch asset logs from backend database
  const fetchLogs = async () => {
    try {
      const data = await getAllAssetLogs();
      if (Array.isArray(data) && data.length > 0) {
        const formatted = data.map((l) => ({
          id: l.logId || `LOG-${l.id}`,
          message: l.message,
          time: l.timeDisplay || "Recently",
          createdAt: l.createdAt
        }));
        setLogs(formatted);
      } else {
        setLogs(INITIAL_LOGS);
      }
    } catch (err) {
      console.error("Failed to load asset logs from backend:", err);
      setLogs(INITIAL_LOGS);
    }
  };

  const addAssetLog = async (actionType, message, assetId = "", assetName = "", logIdSuffix = "AST") => {
    const randomId = `LOG-${Math.floor(1000 + Math.random() * 9000)}-${logIdSuffix}`;
    const adminUser = getAdminName();
    const logPayload = {
      logId: randomId,
      assetId: assetId || "",
      assetName: assetName || "",
      actionType: actionType || "ACTIVITY",
      message: message,
      performedBy: adminUser,
      timeDisplay: "Just now",
      createdAt: new Date().toISOString()
    };

    try {
      const savedLog = await createAssetLog(logPayload);
      setLogs((prev) => [
        {
          id: savedLog.logId || randomId,
          message: savedLog.message,
          time: savedLog.timeDisplay || "Just now",
          createdAt: savedLog.createdAt
        },
        ...prev.filter(l => l.id !== (savedLog.logId || randomId)).slice(0, 49)
      ]);
    } catch (e) {
      console.error("Failed to save asset log to DB:", e);
      setLogs((prev) => [
        {
          id: randomId,
          message: message,
          time: "Just now"
        },
        ...prev.slice(0, 49)
      ]);
    }
  };

  useEffect(() => {
    fetchAssets();
    fetchLogs();
  }, []);

  // Handle open modal for adding asset
  const handleAddClick = () => {
    setEditingAsset(null);
    const initialCategory = "Clinical Equipment";
    const generatedId = generateAssetId(initialCategory, assets);

    setForm({
      id: generatedId,
      name: "",
      badge: "STANDARD",
      badgeType: "standard",
      serialNumber: "",
      category: initialCategory,
      purchaseDate: new Date().toISOString().split("T")[0],
      purchaseValue: "",
      currentValue: "",
      location: "",
      subLocation: ""
    });
    setIsModalOpen(true);
  };

  const handleCategoryChange = (newCategory) => {
    setForm(prev => {
      const newId = editingAsset ? prev.id : generateAssetId(newCategory, assets);
      return {
        ...prev,
        category: newCategory,
        id: newId
      };
    });
  };

  // Handle open modal for editing
  const handleEditClick = (asset) => {
    setEditingAsset(asset);
    setForm({
      id: asset.assetId || "",
      name: asset.name,
      badge: asset.badge || "STANDARD",
      badgeType: asset.badgeType || "standard",
      serialNumber: "",
      category: asset.category,
      purchaseDate: asset.purchaseDate,
      purchaseValue: String(asset.purchaseValue),
      currentValue: asset.currentValue !== undefined && asset.currentValue !== null ? String(asset.currentValue) : String(asset.purchaseValue),
      location: asset.location,
      subLocation: asset.subLocation || ""
    });
    setIsModalOpen(true);
  };

  // Handle delete asset
  const handleDeleteClick = (assetDbId, assetName) => {
    setDisposalTarget({ id: assetDbId, name: assetName });
  };

  // Handle maintenance status toggle
  const handleMaintenanceClick = (asset) => {
    const isCurrentlyInMaintenance = asset.badge === "MAINTENANCE DUE";

    if (isCurrentlyInMaintenance) {
      setRestoreTarget(asset);
      setRestoreValue(String(asset.currentValue !== undefined && asset.currentValue !== null ? asset.currentValue : (asset.purchaseValue || 0)));
    } else {
      setMaintenanceTarget(asset);
    }
  };

  const confirmRestoreAction = async () => {
    if (!restoreTarget) return;
    const asset = restoreTarget;
    const newCurrentValue = parseFloat(restoreValue);
    if (isNaN(newCurrentValue) || newCurrentValue < 0) {
      customSwal.error("Please enter a valid positive number for asset value.");
      return;
    }
    setRestoreTarget(null);

    try {
      const payload = {
        ...asset,
        assetId: asset.assetId || asset.id,
        name: asset.name,
        badge: "STANDARD",
        badgeType: "standard",
        serialNumber: "",
        category: asset.category,
        purchaseDate: asset.purchaseDate,
        purchaseValue: asset.purchaseValue,
        currentValue: newCurrentValue,
        location: asset.location,
        subLocation: asset.subLocation
      };

      await updateAsset(asset.id, payload);

      await addAssetLog(
        "MAINTENANCE",
        `Asset ${asset.name} was returned to active service with a value of Rs ${newCurrentValue} by ${getAdminName()}.`,
        asset.assetId || String(asset.id),
        asset.name,
        "MNT"
      );

      customSwal.success(`${asset.name} is now Operational.`);
      fetchAssets();
    } catch (err) {
      console.error("Failed to update asset status:", err);
      customSwal.error("Failed to restore asset to service.");
    }
  };

  const confirmMaintenanceAction = async (reason) => {
    if (!maintenanceTarget) return;
    const asset = maintenanceTarget;
    setMaintenanceTarget(null);

    try {
      const payload = {
        ...asset,
        assetId: asset.assetId || asset.id,
        name: asset.name,
        badge: "MAINTENANCE DUE",
        badgeType: "warning",
        serialNumber: "",
        category: asset.category,
        purchaseDate: asset.purchaseDate,
        purchaseValue: asset.purchaseValue,
        currentValue: asset.currentValue,
        location: asset.location,
        subLocation: asset.subLocation
      };

      await updateAsset(asset.id, payload);

      await addAssetLog(
        "MAINTENANCE",
        `Asset ${asset.name} was checked in for maintenance (Reason: ${reason || "Routine Check"}) by ${getAdminName()}.`,
        asset.assetId || String(asset.id),
        asset.name,
        "MNT"
      );

      customSwal.success(`${asset.name} sent to Maintenance.`);
      fetchAssets();
    } catch (err) {
      console.error("Failed to send asset to maintenance:", err);
      customSwal.error("Failed to update maintenance status.");
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.location.trim() || !form.purchaseValue) {
      customSwal.error("Please fill out all required fields.");
      return;
    }

    const purchaseVal = parseFloat(form.purchaseValue);
    if (isNaN(purchaseVal) || purchaseVal < 0) {
      customSwal.error("Purchase value cannot be negative.");
      return;
    }

    if (form.currentValue) {
      const currentVal = parseFloat(form.currentValue);
      if (isNaN(currentVal) || currentVal < 0) {
        customSwal.error("Current value cannot be negative.");
        return;
      }
    }

    const payload = {
      assetId: form.id,
      name: form.name.trim(),
      badge: form.badge.trim().toUpperCase(),
      badgeType: form.badgeType,
      serialNumber: "",
      category: form.category,
      purchaseDate: form.purchaseDate,
      purchaseValue: parseFloat(form.purchaseValue) || 0,
      currentValue: form.currentValue ? parseFloat(form.currentValue) : (parseFloat(form.purchaseValue) || 0),
      location: form.location.trim(),
      subLocation: form.subLocation.trim()
    };

    try {
      if (editingAsset) {
        // Edit
        await updateAsset(editingAsset.id, payload);

        await addAssetLog(
          "UPDATED",
          `Asset ${payload.name} was updated by ${getAdminName()}.`,
          payload.assetId || String(editingAsset.id),
          payload.name,
          "EDT"
        );

        customSwal.success("Asset updated successfully.");
      } else {
        // Add
        const created = await createAsset(payload);

        await addAssetLog(
          "CREATED",
          `New asset ${payload.name} logged under ${payload.location} by ${getAdminName()}.`,
          created?.assetId || payload.assetId || "",
          payload.name,
          "ADD"
        );

        customSwal.success("Asset registered successfully.");
      }
      fetchAssets();
      setIsModalOpen(false);
    } catch (err) {
      console.error("Failed to save asset:", err);
      customSwal.error("Failed to save asset to database.");
    }
  };

  // PDF Export
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const now = new Date();

      // Top Decorative Accent Line (#061E8A)
      doc.setFillColor(6, 30, 138);
      doc.rect(36, 20, pageWidth - 72, 4, "F");

      // Hospital & Report Header
      doc.setFontSize(18);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Healing Nest Care", 36, 45);

      doc.setFontSize(12);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text("ASSETS & CLINICAL EQUIPMENT INVENTORY REPORT", 36, 64);

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.text(`Generated on: ${now.toLocaleString("en-GB")}   |   Active Tab: ${activeTab}   |   Category: ${categoryFilter}   |   Total Listed Assets: ${filteredAssets.length}`, 36, 80);

      // Summary Info Card
      doc.setFillColor(243, 246, 250);
      doc.roundedRect(36, 92, pageWidth - 72, 44, 4, 4, "F");

      doc.setFontSize(8.5);
      doc.setTextColor(6, 30, 138);
      doc.setFont("helvetica", "bold");
      doc.text("Total Assets:", 52, 110);
      doc.text("Active Clinical:", 220, 110);
      doc.text("In Maintenance:", 390, 110);
      doc.text("Total Asset Value:", 560, 110);

      const totalVal = filteredAssets.reduce((sum, a) => {
        const val = parseFloat(a.currentValue !== undefined && a.currentValue !== null ? a.currentValue : a.purchaseValue);
        return sum + (isNaN(val) ? 0 : val);
      }, 0);

      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.setFont("helvetica", "bold");
      doc.text(`${stats.total.toLocaleString()}`, 52, 126);
      doc.text(`${stats.activeClinical} (${stats.clinicalPercent}%)`, 220, 126);
      doc.text(`${stats.inMaintenance}`, 390, 126);
      doc.text(`Rs ${totalVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 560, 126);

      const tableHeaders = [
        ["Asset ID", "Asset Name", "Category", "Purchase Date", "Purchase Value", "Current Value", "Location", "Sub-location", "Status"]
      ];

      const tableRows = filteredAssets.map((a) => [
        a.assetId || a.id || "-",
        a.name || "-",
        a.category || "-",
        a.purchaseDate || "-",
        `Rs ${Number(a.purchaseValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        `Rs ${Number(a.currentValue !== undefined && a.currentValue !== null ? a.currentValue : a.purchaseValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        a.location || "-",
        a.subLocation || "-",
        a.badge || "ACTIVE"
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
          0: { cellWidth: 70 },
          1: { cellWidth: 130 },
          2: { cellWidth: 85 },
          3: { cellWidth: 65 },
          4: { cellWidth: 75 },
          5: { cellWidth: 75 },
          6: { cellWidth: 85 },
          7: { cellWidth: 80 },
          8: { cellWidth: "auto" }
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
            "Healing Nest Care — Official Hospital Assets & Equipment Inventory Report",
            36,
            pageHeight - 20
          );
        }
      });

      doc.save(`HNS_Assets_Inventory_${now.toISOString().split("T")[0]}.pdf`);
      customSwal.success("PDF Downloaded", "Successfully downloaded the Assets Inventory PDF report.");
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      customSwal.error("Export Failed", "Could not generate PDF report.");
    }
  };

  // Filtered Assets list
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      // Search term
      const term = search.toLowerCase();
      const matchesSearch =
        asset.name.toLowerCase().includes(term) ||
        (asset.assetId && asset.assetId.toLowerCase().includes(term)) ||
        asset.location.toLowerCase().includes(term);

      // Active Tab
      const matchesTab = activeTab === "All" || asset.category === activeTab;

      // Category Dropdown
      const matchesCategory = categoryFilter === "All" || asset.category === categoryFilter;

      return matchesSearch && matchesTab && matchesCategory;
    });
  }, [assets, search, activeTab, categoryFilter]);

  // Paginated Assets list
  const paginatedAssets = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAssets.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAssets, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredAssets.length / itemsPerPage) || 1;

  // Generate pagination page numbers window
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

  // Derived KPI Stats (Connected directly to backend database)
  const stats = useMemo(() => {
    const totalCount = assets.length;
    const clinicalCount = assets.filter(a => a.category === "Clinical Equipment").length;
    const maintenanceCount = assets.filter(a => a.badge === "MAINTENANCE DUE").length;

    // Calculate operational clinical percentage
    const operationalClinical = assets.filter(a => a.category === "Clinical Equipment" && a.badge !== "MAINTENANCE DUE").length;
    const clinicalPercent = clinicalCount > 0 ? ((operationalClinical / clinicalCount) * 100).toFixed(1) : "100.0";

    // Calculate critical assets in maintenance (Clinical Equipment currently in maintenance)
    const criticalInMaintenance = assets.filter(a => a.badge === "MAINTENANCE DUE" && a.category === "Clinical Equipment").length;

    // Calculate assets added in the current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const addedThisMonth = assets.filter(a => {
      if (!a.purchaseDate) return false;
      const pDate = new Date(a.purchaseDate);
      return pDate >= startOfMonth && pDate <= now;
    }).length;

    // Calculate average annualized depreciation rate dynamically
    let totalDepreciationRateSum = 0;
    let countWithRate = 0;

    assets.forEach(a => {
      const pVal = parseFloat(a.purchaseValue) || 0;
      const cVal = parseFloat(a.currentValue !== undefined && a.currentValue !== null ? a.currentValue : a.purchaseValue) || 0;
      if (pVal > 0) {
        // Calculate total depreciation percentage
        const totalDeprPercent = ((pVal - cVal) / pVal) * 100;

        // Calculate years elapsed since purchase date
        let yearsElapsed = 1; // default to 1 year minimum
        if (a.purchaseDate) {
          const pDate = new Date(a.purchaseDate);
          const diffTime = Math.abs(new Date() - pDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          yearsElapsed = diffDays / 365.25;
          if (yearsElapsed < 0.1) yearsElapsed = 0.1; // avoid division by zero
        }

        const annualRate = totalDeprPercent / yearsElapsed;
        // Cap the rate between 0% and 100% per year for sane displays
        const boundedRate = Math.max(0, Math.min(100, annualRate));
        totalDepreciationRateSum += boundedRate;
        countWithRate++;
      }
    });

    const averageDepreciation = countWithRate > 0 ? (totalDepreciationRateSum / countWithRate).toFixed(1) + "%" : "0.0%";

    return {
      total: totalCount,
      activeClinical: clinicalCount,
      inMaintenance: maintenanceCount,
      addedThisMonth,
      clinicalPercent,
      criticalInMaintenance,
      depreciation: averageDepreciation
    };
  }, [assets]);

  // Categories Share Data percentages (Connected directly to backend database)
  const categoriesShare = useMemo(() => {
    const clinicalCount = assets.filter(a => a.category === "Clinical Equipment").length;
    const furnitureCount = assets.filter(a => a.category === "Furniture").length;
    const facilityCount = assets.filter(a => a.category === "Facility Asset").length;
    const itCount = assets.filter(a => a.category === "IT Hardware").length;
    const total = clinicalCount + furnitureCount + facilityCount + itCount || 1;

    return [
      { name: "Clinical Equipment", value: Math.round((clinicalCount / total) * 100), color: "bg-[#061E8A]" },
      { name: "IT Hardware", value: Math.round((itCount / total) * 100), color: "bg-sky-400" },
      { name: "Furniture", value: Math.round((furnitureCount / total) * 100), color: "bg-indigo-300" },
      { name: "Facility Assets", value: Math.round((facilityCount / total) * 100), color: "bg-emerald-500" }
    ];
  }, [assets]);

  // Styles helpers
  const badgeCls = (type) => {
    switch (type) {
      case "critical":
        return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "warning":
        return "text-red-700 bg-red-50 border-red-200";
      case "info":
        return "text-purple-700 bg-purple-50 border-purple-200";
      default:
        return "text-slate-600 bg-slate-50 border-slate-200";
    }
  };

  const labelCls = "text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block";
  const inputCls = "w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all font-semibold text-slate-800";

  return (
    <div className="space-y-6 animate-in fade-in duration-300 p-6 font-sans">

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight tracking-tight">Assets Management</h1>
          <p className="text-[11px] font-semibold text-slate-400 mt-0.5">Track, manage and audit clinical equipment and facility assets.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 hover:border-[#061E8A] rounded-xl text-xs font-bold text-slate-700 hover:text-[#061E8A] bg-white hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
            title="Export Assets PDF Report"
          >
            <Download size={14} className="text-[#061E8A]" />
            <span>Export PDF Report</span>
          </button>

          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus size={14} />
            <span>Add New Asset</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Assets */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Assets</div>
            <div className="text-3xl font-black text-[#061E8A] mt-1">{stats.total.toLocaleString()}</div>
            <div className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-1 mt-1">
              <span>+{stats.addedThisMonth} this month</span>
            </div>
          </div>
          <div className="w-11 h-11 bg-blue-50 text-[#061E8A] rounded-xl flex items-center justify-center">
            <HardDrive size={18} />
          </div>
        </div>

        {/* Active Clinical */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Clinical</div>
            <div className="text-3xl font-black text-[#061E8A] mt-1">{stats.activeClinical}</div>
            <div className="text-[10px] text-[#061E8A] font-extrabold flex items-center gap-1 mt-1">
              <span>{stats.clinicalPercent}% operational</span>
            </div>
          </div>
          <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <Activity size={18} />
          </div>
        </div>

        {/* In Maintenance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">In Maintenance</div>
            <div className="text-3xl font-black text-red-600 mt-1">{stats.inMaintenance}</div>
            <div className="text-[10px] text-red-500 font-extrabold flex items-center gap-1 mt-1">
              <span className="bg-red-50 px-1.5 py-0.5 rounded border border-red-200">{stats.criticalInMaintenance} Critical</span>
            </div>
          </div>
          <div className="w-11 h-11 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
            <Wrench size={18} />
          </div>
        </div>

        {/* Depreciation Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Depreciation Rate</div>
            <div className="text-3xl font-black text-[#061E8A] mt-1">{stats.depreciation}</div>
            <div className="text-[10px] text-slate-400 font-semibold mt-1">Annual average</div>
          </div>
          <div className="w-11 h-11 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center">
            <Percent size={18} />
          </div>
        </div>
      </div>

      {/* Filter and Tab Section */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 border-b border-slate-100 gap-4">

          {/* Tabs */}
          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl w-fit overflow-x-auto max-w-full">
            {["All", "Clinical Equipment", "Furniture", "Facility Asset", "IT Hardware"].map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    setCategoryFilter(tab);
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${active
                    ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                    }`}
                >
                  {tab === "All" ? "All Assets" : tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">

            {/* Search Input */}
            <div className="relative flex-grow md:flex-grow-0">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search asset serial, location..."
                className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-none focus:border-[#061E8A] w-full md:w-48 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Assets Inventory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="py-4 px-6">Asset Name</th>
                <th className="py-4 px-6">Asset ID</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6">Purchase Date</th>
                <th className="py-4 px-6">Purchase Value</th>
                <th className="py-4 px-6">Current Value</th>
                <th className="py-4 px-6">Location</th>
                <th className="py-4 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-14 text-center text-slate-400 font-semibold">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                      <span>Loading assets from database...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredAssets.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-16 text-center text-slate-400 font-semibold">
                    No assets matched your search filters.
                  </td>
                </tr>
              ) : (
                paginatedAssets.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors bg-white">
                    {/* Asset Name & Badge */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-800 text-sm">{row.name}</div>
                      {row.badge && (
                        <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md border mt-1.5 inline-block tracking-wider uppercase ${badgeCls(row.badgeType)}`}>
                          {row.badge}
                        </span>
                      )}
                    </td>

                    {/* Asset ID */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-[#061E8A]">{row.assetId || row.id}</div>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg font-bold text-[10px]">
                        {row.category}
                      </span>
                    </td>

                    {/* Purchase Date */}
                    <td className="py-4 px-6 font-semibold text-slate-500">
                      {new Date(row.purchaseDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "2-digit"
                      })}
                    </td>

                    {/* Purchase Value */}
                    <td className="py-4 px-6 font-semibold text-slate-500">
                      Rs {Number(row.purchaseValue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Current Value */}
                    <td className="py-4 px-6 font-extrabold text-slate-800">
                      Rs {Number(row.currentValue !== undefined && row.currentValue !== null ? row.currentValue : row.purchaseValue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    {/* Location */}
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-700">{row.location}</div>
                      {row.subLocation && (
                        <div className="text-[10px] text-slate-400 font-semibold mt-0.5">{row.subLocation}</div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleMaintenanceClick(row)}
                          className={`p-1.5 rounded-md transition-all cursor-pointer ${row.badge === "MAINTENANCE DUE"
                            ? "text-emerald-600 hover:bg-emerald-50"
                            : "text-amber-600 hover:bg-amber-50"
                            }`}
                          title={row.badge === "MAINTENANCE DUE" ? "Mark as Operational" : "Send to Maintenance"}
                        >
                          <Wrench size={13} />
                        </button>
                        <button
                          onClick={() => handleEditClick(row)}
                          className="p-1.5 rounded-md text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
                          title="Edit Asset"
                        >
                          <Edit size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(row.id, row.name)}
                          className="p-1.5 rounded-md text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete Asset"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Working Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-slate-50/50 border-t border-slate-100 text-xs gap-4">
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
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>

          <div className="text-slate-500 font-semibold text-center sm:text-left">
            {filteredAssets.length > 0 ? (
              <>
                Showing <span className="font-extrabold text-[#061E8A]">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-extrabold text-[#061E8A]">{Math.min(filteredAssets.length, currentPage * itemsPerPage)}</span> of{" "}
                <span className="font-extrabold text-[#061E8A]">{filteredAssets.length}</span> assets
              </>
            ) : (
              "No assets to show"
            )}
          </div>

          <div className="flex items-center gap-1.5 text-slate-500 font-bold">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="Previous Page"
            >
              &lt;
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
                  className={`px-3 py-1 border rounded transition-all cursor-pointer ${isCurrent
                    ? "bg-[#061E8A] text-white border-[#061E8A] shadow-sm shadow-[#061E8A]/10"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-500"
                    }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="Next Page"
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Layout Split (Log & Next Audit & Share) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">

        {/* Recent Asset Logs */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardList size={16} className="text-[#061E8A]" />
              <h3 className="font-extrabold text-[#061E8A] text-sm">Recent Asset Log</h3>
            </div>
            <button
              onClick={() => setIsActivityModalOpen(true)}
              className="text-[11px] font-extrabold text-[#061E8A] hover:underline cursor-pointer"
            >
              View All Activity
            </button>
          </div>

          <div className="space-y-4">
            {logs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-xs leading-relaxed">
                <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A] mt-1.5 shrink-0" />
                <div className="flex-1">
                  <span className="font-bold text-slate-700">{log.message.split(" by ")[0]}</span>
                  {log.message.includes(" by ") && (
                    <span className="text-slate-500"> by {log.message.split(" by ")[1]}</span>
                  )}
                  <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                    {log.time} • <span className="text-slate-500 font-bold">{log.id}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/*Categories Column */}
        <div className="space-y-6">

          {/* Categories Share Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <h4 className="text-[11px] font-black text-[#061E8A] uppercase tracking-wider border-b border-slate-50 pb-2">Asset Categories Share</h4>
            <div className="space-y-3">
              {categoriesShare.map((cat) => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1.5">
                    <span>{cat.name}</span>
                    <span className="font-extrabold text-slate-800">{cat.value}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${cat.color} transition-all duration-500`} style={{ width: `${cat.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* MODAL 1: Add / Edit Asset Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-slate-900/50 " onClick={() => setIsModalOpen(false)} />

          {/* Modal Content */}
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="bg-[#061E8A] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-extrabold text-sm">{editingAsset ? "Edit System Asset" : "Register New Asset"}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">

              <div>
                <label className={labelCls}>Asset ID (Generated)</label>
                <input
                  type="text"
                  value={form.id}
                  readOnly
                  className={`${inputCls} bg-slate-100 text-slate-500 cursor-not-allowed`}
                />
              </div>

              <div>
                <label className={labelCls}>Asset Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  className={inputCls}
                  placeholder="e.g. Ventillator V-12"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className={labelCls}>Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className={`${inputCls} bg-white cursor-pointer h-10`}
                  >
                    <option value="Clinical Equipment">Clinical Equipment</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Facility Asset">Facility Asset</option>
                    <option value="IT Hardware">IT Hardware</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Purchase Date *</label>
                  <input
                    type="date"
                    required
                    value={form.purchaseDate}
                    onChange={(e) => setForm(prev => ({ ...prev, purchaseDate: e.target.value }))}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Purchase Value ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.purchaseValue}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm(prev => ({
                        ...prev,
                        purchaseValue: val,
                        currentValue: editingAsset ? prev.currentValue : val
                      }));
                    }}
                    className={inputCls}
                    placeholder="e.g. 15000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Current Value ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.currentValue}
                    onChange={(e) => setForm(prev => ({ ...prev, currentValue: e.target.value }))}
                    className={inputCls}
                    placeholder="Defaults to Purchase Value"
                  />
                </div>
                <div>
                  <label className={labelCls}>Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
                    className={inputCls}
                    placeholder="e.g. ICU Unit 2"
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Sub-location (Floor/Wing)</label>
                <input
                  type="text"
                  value={form.subLocation}
                  onChange={(e) => setForm(prev => ({ ...prev, subLocation: e.target.value }))}
                  className={inputCls}
                  placeholder="e.g. Floor 2, South Wing"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-50">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl font-bold hover:bg-slate-50 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl font-bold cursor-pointer text-xs"
                >
                  {editingAsset ? "Save Changes" : "Register Asset"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Audit Checklist Modal */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 " onClick={() => setIsAuditModalOpen(false)} />

          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="bg-[#061E8A] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">System Audit Checklist</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Upcoming audit target: Feb 14, 2024</p>
              </div>
              <button onClick={() => setIsAuditModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-3">
                {[
                  { text: "Verify IT Hardware Serial IDs", status: "completed" },
                  { text: "Calibrate Clinical Monitors", status: "progress" },
                  { text: "Inspect Radiology Room Shielding", status: "completed" },
                  { text: "Audit Pharmacy Refrigerator Temp Logs", status: "pending" },
                  { text: "Verify Ward 3 Beds Allocation", status: "pending" }
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                    {item.status === "completed" && <CheckCircle2 size={16} className="text-emerald-600" />}
                    {item.status === "progress" && <Activity size={16} className="text-blue-500 animate-pulse" />}
                    {item.status === "pending" && <AlertCircle size={16} className="text-slate-300" />}

                    <span className={`text-xs font-semibold ${item.status === "completed" ? "text-slate-400 line-through" : "text-slate-700"}`}>
                      {item.text}
                    </span>

                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ml-auto uppercase tracking-wide ${item.status === "completed" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                      item.status === "progress" ? "bg-blue-50 text-blue-600 border-blue-100" :
                        "bg-slate-50 text-slate-400 border-slate-100"
                      }`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAuditModalOpen(false)}
                  className="px-5 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl font-bold cursor-pointer text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Activity Log Modal */}
      {isActivityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 " onClick={() => setIsActivityModalOpen(false)} />

          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
            <div className="bg-[#061E8A] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm">Asset Activity Log</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Logged activities for today</p>
              </div>
              <button onClick={() => setIsActivityModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Activity List Container */}
              <div className="max-h-[350px] overflow-y-auto space-y-3.5 pr-1">
                {logs.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 font-semibold">
                    No activity logs recorded today.
                  </div>
                ) : (
                  logs.map((log) => {
                    const suffix = log.id.split("-").pop();
                    let badgeColor = "bg-slate-50 text-slate-500 border-slate-100";
                    let badgeLabel = "ACTIVITY";

                    if (suffix === "ADD") {
                      badgeColor = "bg-emerald-50 text-emerald-600 border-emerald-100";
                      badgeLabel = "REGISTERED";
                    } else if (suffix === "EDT") {
                      badgeColor = "bg-blue-50 text-blue-600 border-blue-100";
                      badgeLabel = "UPDATED";
                    } else if (suffix === "DEL") {
                      badgeColor = "bg-red-50 text-red-600 border-red-100";
                      badgeLabel = "DELETED";
                    } else if (suffix === "MNT") {
                      badgeColor = "bg-amber-50 text-amber-600 border-amber-100";
                      badgeLabel = "MAINTENANCE";
                    } else if (suffix === "RV") {
                      badgeColor = "bg-purple-50 text-purple-600 border-purple-100";
                      badgeLabel = "RELOCATED";
                    } else if (suffix === "ERR") {
                      badgeColor = "bg-rose-50 text-rose-600 border-rose-100";
                      badgeLabel = "MALFUNCTION";
                    }

                    return (
                      <div key={log.id} className="flex items-start gap-3 p-3 border border-slate-100 rounded-xl hover:bg-slate-50/50 transition-colors">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#061E8A] mt-2 shrink-0" />
                        <div className="flex-1 space-y-1">
                          <div className="text-xs leading-normal">
                            <span className="font-bold text-slate-700">{log.message.split(" by ")[0]}</span>
                            {log.message.includes(" by ") && (
                              <span className="text-slate-500"> by {log.message.split(" by ")[1]}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                            <span>{log.time}</span>
                            <span>•</span>
                            <span className="text-slate-500 font-bold">{log.id}</span>
                          </div>
                        </div>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider ${badgeColor}`}>
                          {badgeLabel}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsActivityModalOpen(false)}
                  className="px-5 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl font-bold cursor-pointer text-xs"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Disposal Modal */}
      <ConfirmDisposalModal
        open={!!disposalTarget}
        title={`Dispose / Dispatch ${disposalTarget?.name}`}
        message={`Are you sure you want to delete ${disposalTarget?.name}? This action will soft-delete the record and log it in the Disposal Report.`}
        type="asset"
        onConfirm={async (reason) => {
          if (!disposalTarget) return;
          try {
            await deleteAsset(disposalTarget.id, reason);

            // Add delete entry to database activity logs
            await addAssetLog(
              "DELETED",
              `Asset ${disposalTarget.name} was decommissioned and soft-deleted (reason: ${reason}) by ${getAdminName()}.`,
              disposalTarget.assetId || String(disposalTarget.id),
              disposalTarget.name,
              "DEL"
            );

            customSwal.success(`${disposalTarget.name} disposed successfully.`);
            fetchAssets();
          } catch (err) {
            console.error("Failed to delete asset:", err);
            customSwal.error("Failed to delete asset from database.");
          } finally {
            setDisposalTarget(null);
          }
        }}
        onCancel={() => setDisposalTarget(null)}
      />

      <AdminConfirmModal
        open={!!restoreTarget}
        title="Restore Asset to Service"
        message={
          restoreTarget ? (
            <div className="space-y-3 text-left">
              <p className="text-xs text-slate-600">
                Enter the updated valuation for <strong>{restoreTarget.name}</strong> (Original Purchase Value: ${restoreTarget.purchaseValue}):
              </p>
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Current Valuation ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={restoreValue}
                  onChange={(e) => setRestoreValue(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-[#061E8A] focus:bg-white"
                  placeholder="0.00"
                />
              </div>
            </div>
          ) : ""
        }
        confirmText="Restore to Service"
        cancelText="Cancel"
        confirmColor="bg-[#10B981] hover:bg-[#059669]"
        iconType="success"
        onConfirm={confirmRestoreAction}
        onCancel={() => setRestoreTarget(null)}
      />

      <AdminConfirmModal
        open={!!maintenanceTarget}
        title="Send Asset to Maintenance"
        message={`Are you sure you want to send "${maintenanceTarget?.name}" to maintenance?`}
        confirmText="Send to Maintenance"
        cancelText="Cancel"
        confirmColor="bg-[#F59E0B] hover:bg-[#D97706] focus:ring-amber-500/20"
        iconType="warning"
        showReason={true}
        reasonPlaceholder="-- Select Reason for Maintenance --"
        reasons={[
          { value: "Routine Calibration", label: "Routine Calibration / Service" },
          { value: "Hardware Malfunction", label: "Hardware Malfunction" },
          { value: "Software / Firmware Update", label: "Software / Firmware Update" },
          { value: "Physical Damage Repair", label: "Physical Damage Repair" },
          { value: "Other", label: "Other (Specify...)" }
        ]}
        onConfirm={confirmMaintenanceAction}
        onCancel={() => setMaintenanceTarget(null)}
      />
    </div>
  );
}
