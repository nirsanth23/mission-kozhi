import React, { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from "recharts";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import customSwal from "../../../utils/customSwal.js";
import {
  Calendar,
  CalendarRange,
  Download,
  AlertTriangle,
  Info,
  Wallet,
  FileText,
  Activity,
  Search,
  Filter,
  Printer,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { getAllInventoryItems, getAdminInventoryMedicines, getStockMovements } from "../../../services/adminService";


// INITIAL_LEDGER_ENTRIES is kept empty to delete all mock stock movement entries
const INITIAL_LEDGER_ENTRIES = [];

// Category stock distribution chart data matching Figma colors
const CHART_DATA = [
  { name: "Antibiotics", Medics: 850, Critical: 45, Consumables: 120 },
  { name: "Anesthesia", Medics: 420, Critical: 15, Consumables: 80 },
  { name: "Emergency", Medics: 680, Critical: 90, Consumables: 240 },
  { name: "Surgical", Medics: 310, Critical: 80, Consumables: 350 },
  { name: "Fluids/IV", Medics: 950, Critical: 30, Consumables: 400 },
  { name: "Gloves", Medics: 1200, Critical: 10, Consumables: 600 }
];

export default function ReportsAnalytics() {
  const [timeframe, setTimeframe] = useState("Last 30 Days");
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [datePreset, setDatePreset] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [ledgerEntries, setLedgerEntries] = useState(INITIAL_LEDGER_ENTRIES);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [medicineItems, setMedicineItems] = useState([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);

  useEffect(() => {
    const loadInventoryData = async () => {
      try {
        const [items, meds] = await Promise.all([
          getAllInventoryItems(),
          getAdminInventoryMedicines()
        ]);
        setInventoryItems(items || []);
        setMedicineItems(meds || []);
      } catch (err) {
        console.error("Failed to load inventory data for alerts:", err);
      } finally {
        setLoadingAlerts(false);
      }
    };
    loadInventoryData();
  }, []);

  // Generate real-time alerts based on actual database stock levels
  const criticalAlerts = useMemo(() => {
    const alerts = [];
    const now = new Date();

    const processItem = (item, isMedicine) => {
      const stock = item.stock !== undefined && item.stock !== null ? item.stock : 0;
      const name = item.name || "Unknown Item";
      const location = item.storageLocation || (isMedicine ? "Pharmacy Vault" : "Central Store");
      const batchInfo = item.batchId ? `Batch ${item.batchId}` : "";

      // 1. Check Expiry
      if (item.expirationDate) {
        const expDate = new Date(item.expirationDate);
        const diffTime = expDate - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays >= 0 && diffDays <= 30) {
          alerts.push({
            type: "EXPIRY",
            priority: diffDays <= 7 ? 1 : 3, // Expiry within 7 days is higher priority
            badgeText: `Expiry Impending — ${diffDays} Days`,
            badgeColor: diffDays <= 7 ? "red" : "orange",
            title: name,
            details: batchInfo ? `${batchInfo} | ${location}` : location
          });
        }
      }

      // 2. Check Stock Level
      if (stock === 0) {
        alerts.push({
          type: "OUT_OF_STOCK",
          priority: 1,
          badgeText: "Out of Stock",
          badgeColor: "red",
          title: name,
          details: `Reorder immediately | ${location}`
        });
      } else if (stock <= 15) {
        alerts.push({
          type: "LOW_STOCK",
          priority: stock <= 5 ? 1 : 2, // Stock <= 5 is higher priority
          badgeText: `Low Stock — ${stock} ${item.unit || 'Units'} left`,
          badgeColor: stock <= 5 ? "red" : "orange",
          title: name,
          details: location
        });
      }
    };

    inventoryItems.forEach(item => processItem(item, false));
    medicineItems.forEach(item => processItem(item, true));

    // Sort by priority (1 first), then name
    return alerts.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return a.title.localeCompare(b.title);
    });
  }, [inventoryItems, medicineItems]);

  const [chartView, setChartView] = useState("levels"); // "levels" or "movements"

  // Aggregate current stock levels dynamically by category
  const stockLevelsChartData = useMemo(() => {
    const categories = {
      "Consumables": { name: "Consumables", Stock: 0 },
      "Equipment": { name: "Equipment", Stock: 0 },
      "Medicines": { name: "Medicines", Stock: 0 }
    };

    // Group general items
    inventoryItems.forEach(item => {
      const cat = item.category || "";
      if (categories[cat]) {
        categories[cat].Stock += (item.stock || 0);
      }
    });

    // Group medicines under "Medicines"
    medicineItems.forEach(med => {
      categories["Medicines"].Stock += (med.stock || 0);
    });

    return Object.values(categories);
  }, [inventoryItems, medicineItems]);

  // Aggregate stock movements dynamically by category from ledger entries
  const stockMovementsChartData = useMemo(() => {
    const categories = {
      "Consumables": { name: "Consumables", Received: 0, Dispatched: 0 },
      "Equipment": { name: "Equipment", Received: 0, Dispatched: 0 },
      "Medicines": { name: "Medicines", Received: 0, Dispatched: 0 }
    };

    ledgerEntries.forEach(entry => {
      const cat = entry.category || "";
      // Map general inventory categories, any other category (e.g. medicine groups, pharmacy) maps to Medicines
      const chartCat = ["Consumables", "Equipment"].includes(cat) ? cat : "Medicines";

      if (categories[chartCat]) {
        const qty = entry.qty || 0;
        if (qty > 0) {
          categories[chartCat].Received += qty;
        } else {
          categories[chartCat].Dispatched += Math.abs(qty);
        }
      }
    });

    return Object.values(categories);
  }, [ledgerEntries]);

  // Aggregate Equipment Lifecycle (Transferred vs Returned vs Retained) for Equipment ONLY
  const equipmentLifecycleChartData = useMemo(() => {
    const equipmentMap = {};

    // 1. Pre-populate with all Equipment from inventoryItems
    inventoryItems
      .filter(item => (item.category || "").trim().toLowerCase() === "equipment")
      .forEach(item => {
        const name = (item.name || "").trim();
        if (name) {
          equipmentMap[name.toLowerCase()] = {
            name: name,
            Transferred: 0,
            Returned: 0,
            Retained: 0,
            CurrentStock: item.stock || 0
          };
        }
      });

    // 2. Aggregate from ledger entries exclusively for Equipment
    ledgerEntries.forEach(entry => {
      const isEquipment = (entry.category || "").trim().toLowerCase() === "equipment";
      if (!isEquipment) return;

      const name = (entry.item || "").trim();
      if (!name) return;
      const key = name.toLowerCase();

      if (!equipmentMap[key]) {
        equipmentMap[key] = {
          name: name,
          Transferred: 0,
          Returned: 0,
          Retained: 0,
          CurrentStock: 0
        };
      }

      const qty = Math.abs(Number(entry.qty) || 0);
      const user = (entry.user || "").toLowerCase();
      const target = (entry.sourceTarget || "").toLowerCase();
      const type = (entry.type || "").toUpperCase();

      if (type === "RETAINED" || target.includes("retention") || user.includes("kept") || user.includes("retained")) {
        equipmentMap[key].Retained += qty;
      } else if (user.includes("returned") || target.includes("admin store") || (type === "XFER" && qty > 0 && target.includes("nurse"))) {
        equipmentMap[key].Returned += qty;
      } else if (type === "XFER" || type === "OUT" || user.includes("transfer") || user.includes("approved")) {
        equipmentMap[key].Transferred += qty;
      }
    });

    const list = Object.values(equipmentMap).filter(item => 
      (Number(item.Transferred) || 0) > 0 || (Number(item.Returned) || 0) > 0 || (Number(item.Retained) || 0) > 0
    );
    list.sort((a, b) => (b.Transferred + b.Retained + b.Returned) - (a.Transferred + a.Retained + a.Returned));

    return list;
  }, [inventoryItems, ledgerEntries]);

  const equipmentSummaryTotals = useMemo(() => {
    let transferred = 0;
    let returned = 0;
    let retained = 0;
    equipmentLifecycleChartData.forEach(item => {
      transferred += item.Transferred || 0;
      returned += item.Returned || 0;
      retained += item.Retained || 0;
    });
    return { transferred, returned, retained };
  }, [equipmentLifecycleChartData]);

  // Compute dynamic KPI stats for summary cards
  const summaryStats = useMemo(() => {
    // 1. Total Value
    let totalValue = 0;
    inventoryItems.forEach(item => {
      const stock = item.stock || 0;
      const cost = parseFloat(item.cost) || 0;
      totalValue += stock * cost;
    });
    medicineItems.forEach(med => {
      const stock = med.stock || 0;
      const price = parseFloat(med.price) || 0;
      totalValue += stock * price;
    });

    // 2. Active Batches (count unique non-empty batchIds)
    const uniqueBatches = new Set();
    inventoryItems.forEach(item => {
      if (item.batchId && item.batchId.trim()) {
        uniqueBatches.add(item.batchId.trim());
      }
    });
    medicineItems.forEach(med => {
      if (med.batchId && med.batchId.trim()) {
        uniqueBatches.add(med.batchId.trim());
      }
    });
    const activeBatchesCount = uniqueBatches.size;

    // 3. Unique locations count
    const uniqueLocations = new Set();
    inventoryItems.forEach(item => {
      if (item.storageLocation) uniqueLocations.add(item.storageLocation);
    });
    medicineItems.forEach(med => {
      if (med.storageLocation) uniqueLocations.add(med.storageLocation);
    });
    const locationsCount = uniqueLocations.size || 1;

    // 4. Movement Index
    let totalEndingStock = 0;
    inventoryItems.forEach(item => {
      totalEndingStock += (item.stock || 0);
    });
    medicineItems.forEach(med => {
      totalEndingStock += (med.stock || 0);
    });

    let totalOutflow = 0;
    let netChange = 0;
    ledgerEntries.forEach(entry => {
      const qty = entry.qty || 0;
      netChange += qty;
      if (qty < 0) {
        totalOutflow += Math.abs(qty);
      }
    });

    const beginningStock = Math.max(0, totalEndingStock - netChange);
    const averageStock = (beginningStock + totalEndingStock) / 2 || totalEndingStock || 1;
    const movementIndex = totalOutflow / averageStock;

    let trendText = "No recent movements";
    if (movementIndex > 0.8) {
      trendText = "High turnover rate";
    } else if (movementIndex > 0.4) {
      trendText = "Medium turnover rate";
    } else if (movementIndex > 0) {
      trendText = "Low turnover rate";
    }

    return {
      totalValue: `$${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      activeBatches: activeBatchesCount.toLocaleString(),
      movementIndex: movementIndex.toFixed(2),
      movementTrend: trendText,
      locationsCount
    };
  }, [inventoryItems, medicineItems, ledgerEntries]);

  useEffect(() => {
    const loadLedger = async () => {
      let dbMovements = [];
      let localMovements = [];
      try {
        const savedMovements = localStorage.getItem("hms_stock_movements");
        if (savedMovements) {
          localMovements = JSON.parse(savedMovements);
        }
      } catch (localError) {
        console.error("Failed to parse local stock movements:", localError);
      }

      try {
        const data = await getStockMovements();
        if (data && Array.isArray(data)) {
          dbMovements = data;
        }
      } catch (e) {
        console.error("Failed to fetch stock movements from database:", e);
      }

      // Combine db and local entries without duplication
      const rawCombined = [...dbMovements];
      localMovements.forEach(local => {
        const isDuplicate = rawCombined.some(db =>
          db.item === local.item &&
          Number(db.qty) === Number(local.qty) &&
          (db.dateTime === local.dateTime || String(db.id) === String(local.id) || (db.batchNo === local.batchNo && db.type === local.type))
        );
        if (!isDuplicate) {
          rawCombined.push(local);
        }
      });

      // Smart consolidation & deduplication
      const deduplicated = [];
      const sortedAll = [...rawCombined].sort((a, b) => {
        const dateA = new Date(a.dateTime || a.createdAt || 0);
        const dateB = new Date(b.dateTime || b.createdAt || 0);
        return dateB - dateA;
      });

      for (const entry of sortedAll) {
        const itemKey = (entry.item || "").trim().toLowerCase();
        const dateKey = (entry.dateTime || "").substring(0, 16); // up to minute YYYY-MM-DD HH:mm
        const qtyKey = String(entry.qty);
        const userKey = String(entry.user || "");

        // Check if there is an existing entry for same item, same qty, and same minute
        const existingIdx = deduplicated.findIndex(d => {
          const dItemKey = (d.item || "").trim().toLowerCase();
          const dDateKey = (d.dateTime || "").substring(0, 16);
          const dQtyKey = String(d.qty);
          return dItemKey === itemKey && dQtyKey === qtyKey && dDateKey === dateKey;
        });

        if (existingIdx >= 0) {
          const existing = deduplicated[existingIdx];
          const existingUserKey = String(existing.user || "");
          // If the incoming entry has "Admin (Approved Request)" and existing has "Admin (Stock Transfer)", prefer "Admin (Approved Request)"
          if (userKey.includes("Approved Request") && existingUserKey.includes("Stock Transfer")) {
            deduplicated[existingIdx] = entry;
          }
          // Otherwise, it's a duplicate of the same action, so skip
        } else {
          deduplicated.push(entry);
        }
      }

      const cleanEntries = [...deduplicated, ...INITIAL_LEDGER_ENTRIES].map(entry => ({
        ...entry,
        sourceTarget: (entry.sourceTarget || "")
          .replace(/^Pharmacy\s*\((.*)\)$/i, "$1")
          .replace(/^Pharmacy\s*Unit$/i, "Pharmacy")
      }));
      setLedgerEntries(cleanEntries);
    };

    loadLedger();

    window.addEventListener("storage", loadLedger);
    window.addEventListener("stock_movements_updated", loadLedger);
    return () => {
      window.removeEventListener("storage", loadLedger);
      window.removeEventListener("stock_movements_updated", loadLedger);
    };
  }, []);

  // Helper to extract YYYY-MM-DD from ledger entry dateTime
  const parseEntryDate = (dateTimeStr) => {
    if (!dateTimeStr) return "";
    const str = String(dateTimeStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      return str.substring(0, 10);
    }
    try {
      const d = new Date(str);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split("T")[0];
      }
    } catch (e) {}
    return "";
  };

  const handleDatePresetChange = (preset) => {
    setDatePreset(preset);
    setCurrentPage(1);

    const today = new Date().toISOString().split("T")[0];

    if (preset === "ALL") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "TODAY") {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === "7DAYS") {
      const start = new Date();
      start.setDate(start.getDate() - 7);
      setStartDate(start.toISOString().split("T")[0]);
      setEndDate(today);
    } else if (preset === "30DAYS") {
      const start = new Date();
      start.setDate(start.getDate() - 30);
      setStartDate(start.toISOString().split("T")[0]);
      setEndDate(today);
    } else if (preset === "MONTH") {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
      setStartDate(firstDay);
      setEndDate(today);
    }
  };

  const handleCustomStartDateChange = (val) => {
    setStartDate(val);
    setDatePreset("CUSTOM");
    setCurrentPage(1);
  };

  const handleCustomEndDateChange = (val) => {
    setEndDate(val);
    setDatePreset("CUSTOM");
    setCurrentPage(1);
  };

  const handleClearDateFilter = () => {
    setStartDate("");
    setEndDate("");
    setDatePreset("ALL");
    setCurrentPage(1);
  };

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Filtered ledger entries
  const filteredEntries = useMemo(() => {
    return ledgerEntries.filter((entry) => {
      const matchesSearch =
        entry.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.batchNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.sourceTarget.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "ALL" || entry.type === typeFilter;

      let matchesDate = true;
      if (startDate || endDate) {
        const entryDate = parseEntryDate(entry.dateTime);
        if (entryDate) {
          if (startDate && entryDate < startDate) matchesDate = false;
          if (endDate && entryDate > endDate) matchesDate = false;
        }
      }

      return matchesSearch && matchesType && matchesDate;
    });
  }, [ledgerEntries, searchQuery, typeFilter, startDate, endDate]);

  // Paginated ledger entries
  const paginatedEntries = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredEntries.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredEntries, currentPage, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / itemsPerPage));

  // Reset to page 1 on filter update
  const handleFilterTypeChange = (type) => {
    setTypeFilter(type);
    setCurrentPage(1);
  };

  // Check if expiry date is close or past
  const isExpiryCritical = (expiryStr) => {
    if (expiryStr === "N/A") return false;
    try {
      const expDate = new Date(expiryStr);
      const today = new Date();
      const diffTime = expDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 30; // Mark critical if expiring within 30 days
    } catch (e) {
      return false;
    }
  };

  // jsPDF report generator
  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });

      // Document Title & Metadata
      doc.setFontSize(16);
      doc.setTextColor(11, 34, 101); // Primary Theme Color
      doc.setFont("helvetica", "bold");
      doc.text("Stock Reports & Analytics", 40, 50);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.setFont("helvetica", "normal");
      doc.text(`Timeframe: ${timeframe}  |  Generated on: ${new Date().toLocaleString()}`, 40, 70);

      // Stat card information block
      doc.setFillColor(243, 246, 250);
      doc.rect(40, 90, 515, 60, "F");

      doc.setTextColor(11, 34, 101);
      doc.setFont("helvetica", "bold");
      doc.text("Total Value:", 60, 115);
      doc.text("Active Batches:", 240, 115);
      doc.text("Movement Index:", 410, 115);

      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.text("$128,450.00", 60, 135);
      doc.text("1,402 Batches", 240, 135);
      doc.text("0.92 Index", 410, 135);

      // Stock Ledger Table Header
      const tableHeaders = [
        ["Date/Time", "Item Description", "Batch No", "Type", "Qty", "Source/Target", "Expiry", "User"]
      ];

      // Format table rows
      const tableRows = filteredEntries.map((e) => [
        e.dateTime,
        e.item,
        e.batchNo,
        e.type,
        e.qty > 0 ? `+${e.qty}` : e.qty,
        e.sourceTarget,
        e.expiry,
        e.user
      ]);

      // Render autotable
      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 170,
        styles: { fontSize: 8, cellPadding: 6 },
        headStyles: { fillColor: [11, 34, 101], textColor: [255, 255, 255], fontStyle: "bold" },
        theme: "striped",
        margin: { left: 40, right: 40 }
      });

      // Save PDF output
      doc.save(`Stock_Report_Ledger_${new Date().toISOString().split("T")[0]}.pdf`);
      customSwal.success("Successfully downloaded the comprehensive inventory ledger report.");
    } catch (err) {
      console.error("Failed to generate combined PDF:", err);
      customSwal.error("Could not compile PDF report.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-1 select-none">
            <span>Inventory</span>
            <span className="text-[9px] text-slate-300">&#9658;</span>
            <span className="text-[#061E8A]">Stock Reports & Analytics</span>
          </div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">
            Stock Reports & Analytics
          </h1>
          <p className="text-slate-500 font-medium text-xs mt-1">
            Comprehensive inventory oversight and predictive insights.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Timeframe selector dropdown */}
          <div className="relative">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="appearance-none flex items-center gap-1.5 pl-3 pr-8 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer h-[38px] outline-none"
            >
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="Last 12 Months">Last 12 Months</option>
            </select>
            <div className="absolute pointer-events-none right-3 top-1/2 -translate-y-1/2 text-gray-400">
              <Calendar size={13} />
            </div>
          </div>

          {/* Export PDF Button */}
          <button
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#061E8A] hover:bg-[#04155f] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Download size={14} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Middle Top Grid Layout (Chart on left, alerts list on right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Recharts Bar Chart Card (Takes 2 columns on large screens) */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm lg:col-span-2 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center justify-between mb-3 border-b border-slate-50 pb-3 select-none flex-wrap gap-2">
            <div>
              <h3 className="font-extrabold text-[#061E8A] text-xs uppercase tracking-wider">
                {chartView === "levels"
                  ? "Stock Levels by Category"
                  : chartView === "movements"
                    ? "Stock Movements (IN vs OUT)"
                    : "Equipment Tracking (Transferred vs Returned vs Retained)"}
              </h3>
              {chartView === "equipment" && (
                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                  Exclusive tracking for hospital equipment lifecycle & room retention
                </p>
              )}
            </div>
            
            {/* Toggle controls */}
            <div className="flex items-center gap-1 bg-slate-100/80 p-0.5 rounded-lg">
              <button
                onClick={() => setChartView("levels")}
                className={`px-3 py-1 rounded-md text-[9px] font-black transition-all cursor-pointer whitespace-nowrap ${
                  chartView === "levels"
                    ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Stock Levels
              </button>
              <button
                onClick={() => setChartView("movements")}
                className={`px-3 py-1 rounded-md text-[9px] font-black transition-all cursor-pointer whitespace-nowrap ${
                  chartView === "movements"
                    ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Movements
              </button>
              <button
                onClick={() => setChartView("equipment")}
                className={`px-3 py-1 rounded-md text-[9px] font-black transition-all cursor-pointer whitespace-nowrap ${
                  chartView === "equipment"
                    ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Equipment Tracking
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar for Equipment View */}
          {chartView === "equipment" && (
            <div className="flex items-center gap-2 mb-2 px-0.5 flex-wrap">
              <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
                Transferred: {equipmentSummaryTotals.transferred} Units
              </span>
              <span className="text-[10px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                Returned: {equipmentSummaryTotals.returned} Units
              </span>
              <span className="text-[10px] font-extrabold text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-0.5 rounded-md">
                Retained in Rooms: {equipmentSummaryTotals.retained} Units
              </span>
            </div>
          )}

          {/* Chart Wrapper Container */}
          <div className="w-full flex-1 min-h-[260px] relative mt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  chartView === "levels"
                    ? stockLevelsChartData
                    : chartView === "movements"
                      ? stockMovementsChartData
                      : equipmentLifecycleChartData
                }
                margin={{ top: 10, right: 5, left: -20, bottom: 5 }}
                barCategoryGap="25%"
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94A3B8", fontSize: 9, fontWeight: "700" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94A3B8", fontSize: 9, fontWeight: "700" }}
                />
                <Tooltip
                  cursor={{ fill: "#F8FAFC" }}
                  formatter={(value, name) => [`${value} Units`, name]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: "600",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)"
                  }}
                  labelStyle={{ color: "#061E8A", fontWeight: "800", marginBottom: "4px" }}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{
                    fontSize: "10px",
                    fontWeight: "750",
                    color: "#64748B",
                    paddingBottom: "10px"
                  }}
                />
                {chartView === "levels" ? (
                  <Bar dataKey="Stock" fill="#061E8A" name="Total Stock Level" radius={[3, 3, 0, 0]} maxBarSize={20} />
                ) : chartView === "movements" ? (
                  <>
                    <Bar dataKey="Received" fill="#10B981" name="Stock Received (+)" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="Dispatched" fill="#EF4444" name="Stock Dispatched (-)" radius={[3, 3, 0, 0]} maxBarSize={14} />
                  </>
                ) : (
                  <>
                    <Bar dataKey="Transferred" fill="#2563EB" name="Transferred to Ward" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="Returned" fill="#EAB308" name="Returned to Store" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="Retained" fill="#0D9488" name="Retained in Room" radius={[3, 3, 0, 0]} maxBarSize={14} />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Critical Alerts List Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm lg:col-span-1 flex flex-col">
          <div className="flex items-center gap-2 text-red-500 mb-4 pb-2 border-b border-slate-50 select-none">
            <AlertTriangle size={15} />
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
              Critical Alerts
            </h3>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto pr-1 max-h-[350px]">
            {loadingAlerts ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-slate-400 text-xs">
                <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin" />
                <span>Loading real-time alerts...</span>
              </div>
            ) : criticalAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400 text-xs font-semibold">
                <Info size={20} className="text-slate-300 mb-2" />
                <span>No critical inventory alerts at this time. All stock levels are optimal.</span>
              </div>
            ) : (
              criticalAlerts.map((alert, index) => {
                const isRed = alert.badgeColor === "red";
                const borderCls = isRed ? "border-l-4 border-l-[#D84B4B]" : "border-l-4 border-l-orange-500";
                const dotCls = isRed ? "bg-[#D84B4B]" : "bg-orange-500";
                const textCls = isRed
                  ? "text-[8px] font-black text-[#D84B4B] uppercase bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded tracking-wide"
                  : "text-[8px] font-black text-orange-500 uppercase bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded tracking-wide";

                return (
                  <div key={index} className={`bg-white border border-slate-100 ${borderCls} rounded-xl p-3 flex gap-3.5 shadow-sm hover:shadow-md transition-shadow`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${dotCls} shrink-0 mt-1`}></div>
                    <div className="text-left">
                      <span className={textCls}>
                        {alert.badgeText}
                      </span>
                      <h4 className="font-bold text-xs text-[#061E8A] mt-1.5">
                        {alert.title}
                      </h4>
                      <p className="text-[10px] text-gray-400 font-semibold mt-1">
                        {alert.details}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Statistics Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <ReportStatCard
          label="Total Value"
          value={summaryStats.totalValue}
          trend="Real-time valuation"
          trendColor="text-slate-500"
          icon={Wallet}
          isBlueBorder
        />
        <ReportStatCard
          label="Active Batches"
          value={summaryStats.activeBatches}
          icon={FileText}
          isBlueBorder
        />
        <ReportStatCard
          label="Movement Index"
          value={summaryStats.movementIndex}
          trend={summaryStats.movementTrend}
          icon={Activity}
          isBlueBorder
        />
      </div>

      {/* Bottom Section: Stock Movement Ledger table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">
        
        {/* Ledger Card Title & Actions Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <h2 className="text-xs font-black text-[#061E8A] uppercase tracking-wider select-none">
              Stock Movement Ledger
            </h2>
            <span className="text-[10px] font-extrabold bg-[#061E8A]/10 text-[#061E8A] px-2.5 py-0.5 rounded-full">
              {filteredEntries.length} Records
            </span>
          </div>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 border border-slate-200 hover:border-[#061E8A] rounded-xl text-xs font-bold text-slate-600 hover:text-[#061E8A] bg-white hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
            title="Print Ledger"
          >
            <Printer size={14} />
            <span>Print Ledger</span>
          </button>
        </div>

        {/* Filter Controls Toolbar */}
        <div className="p-4 bg-slate-50/70 border-b border-slate-100 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Left: Search input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search description, batch, source..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs font-semibold text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/5 transition-all shadow-xs"
            />
          </div>

          {/* Right Controls: Type selector + Date Preset + Date Range */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* Type selector filters */}
            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-xs select-none">
              {["ALL", "IN", "OUT", "XFER", "RETAINED"].map((type) => (
                <button
                  key={type}
                  onClick={() => handleFilterTypeChange(type)}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${
                    typeFilter === type
                      ? "bg-[#061E8A] text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Date Preset Selector */}
            <div className="relative">
              <select
                value={datePreset}
                onChange={(e) => handleDatePresetChange(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-xs font-bold text-slate-700 outline-none focus:border-[#061E8A] shadow-xs cursor-pointer h-[32px]"
              >
                <option value="ALL">All Dates</option>
                <option value="TODAY">Today</option>
                <option value="7DAYS">Last 7 Days</option>
                <option value="30DAYS">Last 30 Days</option>
                <option value="MONTH">This Month</option>
                <option value="CUSTOM">Custom Range</option>
              </select>
            </div>

            {/* Date Range Inputs */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1 shadow-xs h-[32px]">
              <Calendar size={13} className="text-[#061E8A] shrink-0" />
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={startDate}
                  max={endDate || new Date().toISOString().split("T")[0]}
                  onChange={(e) => handleCustomStartDateChange(e.target.value)}
                  className="text-[11px] font-semibold text-slate-700 bg-transparent outline-none cursor-pointer"
                  title="Start Date"
                />
                <span className="text-slate-400 font-bold text-[10px]">&rarr;</span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(e) => handleCustomEndDateChange(e.target.value)}
                  className="text-[11px] font-semibold text-slate-700 bg-transparent outline-none cursor-pointer"
                  title="End Date"
                />
              </div>

              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={handleClearDateFilter}
                  className="p-0.5 text-slate-400 hover:text-red-500 rounded transition-colors cursor-pointer"
                  title="Reset date filter"
                >
                  <X size={12} />
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Active Date Filter Banner */}
        {(startDate || endDate) && (
          <div className="flex items-center justify-between px-6 py-2 bg-blue-50/60 border-b border-blue-100 text-[11px] font-bold text-[#061E8A]">
            <div className="flex items-center gap-2">
              <CalendarRange size={14} className="text-blue-600" />
              <span>
                Date Filter: <span className="font-extrabold text-slate-800">{startDate || "Earliest"}</span> &rarr; <span className="font-extrabold text-slate-800">{endDate || "Today"}</span> &bull; {filteredEntries.length} record{filteredEntries.length !== 1 ? "s" : ""}
              </span>
            </div>
            <button
              onClick={handleClearDateFilter}
              className="text-[11px] text-blue-600 hover:text-red-600 font-extrabold transition-colors cursor-pointer flex items-center gap-1"
            >
              <X size={12} /> Reset Dates
            </button>
          </div>
        )}

        {/* Ledger Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider select-none">
                <th className="py-3 px-6">Date/Time</th>
                <th className="py-3 px-6">Item Description</th>
                <th className="py-3 px-6">Batch No.</th>
                <th className="py-3 px-6">Type</th>
                <th className="py-3 px-6">Qty</th>
                <th className="py-3 px-6">Source/Target</th>
                <th className="py-3 px-6">User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-750">
              {paginatedEntries.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-gray-400 font-medium bg-white">
                    No transactions found matching filters.
                  </td>
                </tr>
              ) : (
                paginatedEntries.map((entry, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors bg-white">
                    <td className="py-4 px-6 font-semibold text-gray-400">{entry.dateTime}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-[#061E8A] leading-tight hover:underline cursor-pointer">
                        {entry.item}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1 font-semibold">{entry.category}</p>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-500">{entry.batchNo}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide select-none ${entry.type === "IN"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : entry.type === "OUT"
                            ? "bg-rose-50 text-rose-600 border border-rose-100"
                            : entry.type === "RETAINED"
                              ? "bg-teal-50 text-teal-700 border border-teal-200"
                              : "bg-blue-50 text-[#061E8A] border border-blue-100"
                          }`}
                      >
                        {entry.type}
                      </span>
                    </td>
                    <td
                      className={`py-4 px-6 font-bold ${entry.type === "RETAINED"
                        ? "text-teal-700"
                        : entry.qty > 0
                          ? "text-emerald-600"
                          : entry.qty < 0
                            ? "text-rose-600"
                            : "text-slate-600"
                        }`}
                    >
                      {entry.type === "RETAINED"
                        ? `${Math.abs(entry.qty)} (Retained)`
                        : entry.qty > 0
                          ? `+${entry.qty}`
                          : entry.qty}
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-650">{entry.sourceTarget}</td>
                    <td className="py-4 px-6 font-bold text-gray-500">{entry.user}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Ledger Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-100 bg-white gap-3">
          <div className="flex items-center gap-3">
            <p className="text-[11px] text-gray-400 font-bold select-none">
              Showing {Math.min(filteredEntries.length, (currentPage - 1) * itemsPerPage + 1)}-
              {Math.min(filteredEntries.length, currentPage * itemsPerPage)} of {filteredEntries.length}{" "}
              movements in ledger
            </p>
            <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200 text-xs">
              <span className="text-gray-400 font-bold text-[11px]">Rows:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-gray-200 rounded-lg px-2 py-0.5 font-bold text-gray-700 bg-white cursor-pointer focus:outline-none focus:border-[#061E8A]"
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
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-1.5 rounded-lg border border-gray-200 transition-all ${currentPage === 1 ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
                }`}
            >
              <ChevronLeft size={13} />
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPage(idx + 1)}
                className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer ${currentPage === idx + 1
                  ? "bg-[#061E8A] text-white shadow-sm shadow-[#061E8A]/20"
                  : "border border-gray-200 text-gray-600 hover:bg-slate-50"
                  }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-1.5 rounded-lg border border-gray-200 transition-all ${currentPage === totalPages ? "text-gray-250 cursor-not-allowed" : "text-gray-500 hover:bg-slate-50 cursor-pointer"
                }`}
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Stat Card Subcomponent ──────────────────────────────────────────────────

function ReportStatCard({ label, value, trend, trendColor, icon: Icon, isBlueBorder }) {
  const borderLeftClass = isBlueBorder ? "border-l-[#061E8A]" : "border-l-transparent";

  return (
    <div
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex items-center justify-between min-h-[105px] ${borderLeftClass}`}
    >
      <div className="space-y-1">
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1 select-none">
          {label}
        </p>
        <span className="text-2xl font-black text-[#061E8A] leading-none block select-none">
          {value}
        </span>
        {trend ? (
          <p className={`text-[10px] pt-1 font-bold leading-none ${trendColor ? trendColor : "text-slate-400"}`}>
            {trend}
          </p>
        ) : null}
      </div>
      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-[#061E8A] shrink-0">
        <Icon size={18} />
      </div>
    </div>
  );
}
