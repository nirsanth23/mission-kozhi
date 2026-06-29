import React, { useState, useMemo, useEffect } from "react";
import { getAdminInventoryMedicines } from "../../../services/adminService";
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
import Swal from "sweetalert2";
import {
  Calendar,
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
  RefreshCw
} from "lucide-react";

// Mock Ledger Data representing hospital stock moves
const INITIAL_LEDGER_ENTRIES = [
  {
    dateTime: "2023-10-24 09:15",
    item: "Propofol 1% 20ml",
    category: "Anesthesia",
    batchNo: "PF-11209",
    type: "OUT",
    qty: -20,
    sourceTarget: "Surgical OT-1",
    expiry: "2026-01-15",
    user: "A. Miller"
  },
  {
    dateTime: "2023-10-24 10:30",
    item: "Saline Solution 500ml",
    category: "Fluids/IV",
    batchNo: "SL-5541",
    type: "IN",
    qty: 500,
    sourceTarget: "Supplier: PharmaCorp",
    expiry: "2025-05-10",
    user: "Inventory Bot"
  },
  {
    dateTime: "2023-10-24 11:12",
    item: "Nitrile Gloves (M)",
    category: "Consumables",
    batchNo: "GL-002",
    type: "XFER",
    qty: 100,
    sourceTarget: "Store -> ER Ward",
    expiry: "N/A",
    user: "R. Chen"
  },
  {
    dateTime: "2023-10-24 13:45",
    item: "Ceftriaxone 1g Inj.",
    category: "Antibiotics",
    batchNo: "CX-88712",
    type: "OUT",
    qty: -10,
    sourceTarget: "ICU Cluster A",
    expiry: "2024-09-20",
    user: "S. James"
  },
  {
    dateTime: "2023-10-24 14:20",
    item: "Ventolin Inhaler",
    category: "Respiratory",
    batchNo: "VT-2211",
    type: "OUT",
    qty: -5,
    sourceTarget: "OPD Pharmacy",
    expiry: "2025-08-30",
    user: "L. Peterson"
  },
  {
    dateTime: "2023-10-24 15:10",
    item: "Adrenaline 1mg/ml",
    category: "Emergency",
    batchNo: "AD-9981",
    type: "OUT",
    qty: -15,
    sourceTarget: "Crash Cart B",
    expiry: "2026-06-12",
    user: "A. Miller"
  },
  {
    dateTime: "2023-10-24 16:05",
    item: "Paracetamol 500mg",
    category: "Antibiotics",
    batchNo: "PC-0091",
    type: "IN",
    qty: 1000,
    sourceTarget: "Supplier: Global Bio-Care",
    expiry: "2027-02-18",
    user: "Inventory Bot"
  },
  {
    dateTime: "2023-10-24 16:40",
    item: "Lidocaine HCl 2%",
    category: "Anesthesia",
    batchNo: "LD-9021",
    type: "XFER",
    qty: 50,
    sourceTarget: "Main Pharmacy -> OT-3",
    expiry: "2024-06-29",
    user: "Nurse Martha"
  }
];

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
  const [ledgerEntries, setLedgerEntries] = useState(INITIAL_LEDGER_ENTRIES);

  useEffect(() => {
    const loadLedger = async () => {
      let activeMovements = [];
      try {
        const savedMovements = localStorage.getItem("hms_stock_movements");
        if (savedMovements) {
          activeMovements = JSON.parse(savedMovements);
        }
      } catch (e) {
        console.error(e);
      }

      try {
        const data = await getAdminInventoryMedicines();
        if (data && Array.isArray(data) && data.length > 0) {
          const syncedEntries = data.map((m) => ({
            dateTime: new Date().toISOString().replace("T", " ").slice(0, 16),
            item: m.name,
            category: m.group || "Medicines",
            batchNo: m.batchId || (m.sku ? `${m.sku}-B1` : "N/A"),
            type: "OUT",
            qty: m.stock !== undefined ? m.stock : 0,
            sourceTarget: "Pharmacist Catalog (Out of Stock)",
            expiry: m.expirationDate ? String(m.expirationDate).split("T")[0] : "N/A",
            user: "Pharmacist"
          }));
          setLedgerEntries([...activeMovements, ...syncedEntries, ...INITIAL_LEDGER_ENTRIES]);
        } else {
          setLedgerEntries([...activeMovements, ...INITIAL_LEDGER_ENTRIES]);
        }
      } catch (err) {
        console.error("Failed to load admin medicines for ledger:", err);
        setLedgerEntries([...activeMovements, ...INITIAL_LEDGER_ENTRIES]);
      }
    };

    loadLedger();

    const handleStorageChange = () => loadLedger();
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Filtered ledger entries
  const filteredEntries = useMemo(() => {
    return ledgerEntries.filter((entry) => {
      const matchesSearch =
        entry.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.batchNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.sourceTarget.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "ALL" || entry.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [ledgerEntries, searchQuery, typeFilter]);

  // Paginated ledger entries
  const paginatedEntries = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredEntries.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredEntries, currentPage]);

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

      Swal.fire({
        icon: "success",
        title: "PDF Report Generated",
        text: "Successfully downloaded the comprehensive inventory ledger report.",
        confirmButtonColor: "#061E8A"
      });
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      Swal.fire({
        icon: "error",
        title: "PDF Generation Failed",
        text: "Could not compile pdf report. Check browser console."
      });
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
          <div className="flex items-center justify-between mb-4 border-b border-slate-50 pb-3 select-none">
            <h3 className="font-extrabold text-[#061E8A] text-xs uppercase tracking-wider">
              Stock Levels by Category
            </h3>
            <span className="text-[9px] font-black bg-blue-50 text-[#061E8A] px-2 py-0.5 rounded border border-blue-100">
              UNIT QUANTITY
            </span>
          </div>

          {/* Chart Wrapper Container */}
          <div className="w-full flex-1 min-h-[260px] relative mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={CHART_DATA}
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
                {/* 3 Bars corresponding to Medics, Critical, Consumables */}
                <Bar dataKey="Medics" fill="#061E8A" name="Medics" radius={[3, 3, 0, 0]} maxBarSize={16} />
                <Bar dataKey="Critical" fill="#D84B4B" name="Critical" radius={[3, 3, 0, 0]} maxBarSize={16} />
                <Bar dataKey="Consumables" fill="#4FC3F7" name="Consumables" radius={[3, 3, 0, 0]} maxBarSize={16} />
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

          <div className="space-y-3 flex-1 overflow-y-auto pr-1">
            {/* Alert Item 1: Low Stock */}
            <div className="bg-white border border-slate-100 border-l-4 border-l-[#D84B4B] rounded-xl p-3 flex gap-3.5 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-1.5 h-1.5 rounded-full bg-[#D84B4B] shrink-0 mt-1"></div>
              <div className="text-left">
                <span className="text-[8px] font-black text-[#D84B4B] uppercase bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded tracking-wide">
                  Low Stock — 2 Units left
                </span>
                <h4 className="font-bold text-xs text-[#061E8A] mt-1.5">
                  Adrenaline Injection BP
                </h4>
                <p className="text-[10px] text-gray-400 font-semibold mt-1">
                  Main Pharmacy Warehouse
                </p>
              </div>
            </div>

            {/* Alert Item 2: Expiry Impending */}
            <div className="bg-white border border-slate-100 border-l-4 border-l-orange-500 rounded-xl p-3 flex gap-3.5 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0 mt-1"></div>
              <div className="text-left">
                <span className="text-[8px] font-black text-orange-500 uppercase bg-orange-50 border border-orange-100 px-1.5 py-0.5 rounded tracking-wide">
                  Expiry Impending — 11 Days
                </span>
                <h4 className="font-bold text-xs text-[#061E8A] mt-1.5">
                  Lidocaine HCl 2%
                </h4>
                <p className="text-[10px] text-gray-400 font-semibold mt-1">
                  Batch PL-9021 | OT Stock
                </p>
              </div>
            </div>

            {/* Alert Item 3: Reorder Limit reached */}
            <div className="bg-white border border-slate-100 border-l-4 border-l-slate-400 rounded-xl p-3 flex gap-3.5 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-1"></div>
              <div className="text-left">
                <span className="text-[8px] font-black text-slate-500 uppercase bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded tracking-wide">
                  Re-Order Point reached
                </span>
                <h4 className="font-bold text-xs text-[#061E8A] mt-1.5">
                  Disposable Syringes 5ml
                </h4>
                <p className="text-[10px] text-gray-400 font-semibold mt-1">
                  Reached threshold 100 units
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <ReportStatCard
          label="Total Value"
          value="$128,450.00"
          trend="+12% from last month"
          trendColor="text-emerald-500"
          icon={Wallet}
          isBlueBorder
        />
        <ReportStatCard
          label="Active Batches"
          value="1,402"
          trend="Tracking in 12 departments"
          icon={FileText}
          isBlueBorder
        />
        <ReportStatCard
          label="Movement Index"
          value="0.92"
          trend="High turnover rate (Medical)"
          icon={Activity}
          isBlueBorder
        />
      </div>

      {/* Bottom Section: Stock Movement Ledger table */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">
        {/* Ledger Toolbar Toolbar */}
        <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4 border-b border-slate-100">
          <h2 className="text-xs font-black text-[#061E8A] uppercase tracking-wider select-none">
            Stock Movement Ledger
          </h2>

          {/* Table queries and buttons */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Search description, batch, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-1.5 pl-9 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#061E8A]/5 transition-all outline-none text-gray-700 font-semibold"
              />
            </div>

            {/* Type selector filters */}
            <div className="flex border border-gray-200 rounded-xl overflow-hidden p-0.5 bg-white select-none">
              {["ALL", "IN", "OUT", "XFER"].map((type) => (
                <button
                  key={type}
                  onClick={() => handleFilterTypeChange(type)}
                  className={`px-3 py-1 text-[10px] font-black rounded-lg transition-colors cursor-pointer ${typeFilter === type
                    ? "bg-[#061E8A] text-white"
                    : "text-gray-400 hover:text-slate-700 bg-white"
                    }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Direct print button trigger */}
            <button
              onClick={() => {
                window.print();
              }}
              className="p-1.5 border border-gray-200 hover:border-[#061E8A] rounded-xl text-gray-450 hover:text-[#061E8A] bg-white hover:bg-slate-50 transition-all cursor-pointer"
              title="Print Ledger"
            >
              <Printer size={15} />
            </button>
          </div>
        </div>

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
                            : "bg-blue-50 text-[#061E8A] border border-blue-100"
                          }`}
                      >
                        {entry.type}
                      </span>
                    </td>
                    <td
                      className={`py-4 px-6 font-bold ${entry.qty > 0 ? "text-emerald-600" : entry.qty < 0 ? "text-rose-600" : "text-slate-600"
                        }`}
                    >
                      {entry.qty > 0 ? `+${entry.qty}` : entry.qty}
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
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
          <p className="text-[11px] text-gray-400 font-bold select-none">
            Showing {Math.min(filteredEntries.length, (currentPage - 1) * itemsPerPage + 1)}-
            {Math.min(filteredEntries.length, currentPage * itemsPerPage)} of {filteredEntries.length}{" "}
            movements in ledger
          </p>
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
        <p className={`text-[10px] pt-1 font-bold leading-none ${trendColor ? trendColor : "text-slate-400"}`}>
          {trend}
        </p>
      </div>
      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-[#061E8A] shrink-0">
        <Icon size={18} />
      </div>
    </div>
  );
}
