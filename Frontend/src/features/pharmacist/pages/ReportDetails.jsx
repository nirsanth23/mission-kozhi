import React, { useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Wallet,
  TrendingUp,
  Download,
  Eye,
} from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount, parseQuantity } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime, parseDispensedDate } from "../utils/dateUtils.js";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import TransactionDetailModal from "../components/TransactionDetailModal.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

function StatCard({ label, value, subtext, icon }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all text-left">
      <div className="flex justify-between items-start mb-4">
        <p className="text-[10px] font-black tracking-wider text-slate-400 uppercase">{label}</p>
        {icon}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-3xl font-black text-[#061E8A]">{value}</span>
      </div>
      <p className="text-[10px] mt-2 font-bold text-blue-600 uppercase tracking-wider">{subtext}</p>
    </div>
  );
}

export default function ReportDetails() {
  // Fetch prescription history and medicines from global context so reports can filter/analyze all data.
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();

  // Track filter selections so the pharmacist can narrow down reports by specific medicine, patient, or doctor.
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [dateRange, setDateRange] = useState("15days");
  const [viewingTransaction, setViewingTransaction] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Check if a prescription entry matches all active filters so we can show only relevant transactions.
  const matchesActiveFilters = useCallback((entry) => {
    if (selectedPatientId && entry.pid !== selectedPatientId) {
      return false;
    }

    if (selectedDoctorId && entry.doctorId !== selectedDoctorId) {
      return false;
    }

    if (selectedMedicine) {
      const hasMedicine = (entry.items || []).some((item) => item.medicine === selectedMedicine);
      if (!hasMedicine) {
        return false;
      }
    }

    // Filter by Date Range
    const dispensedDate = parseDispensedDate(entry);
    if (!dispensedDate) {
      return false;
    }

    const today = new Date();
    const dispensedMs = dispensedDate.getTime();

    if (dateRange === "15days") {
      const startLimit = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 14, 0, 0, 0, 0);
      if (dispensedMs < startLimit.getTime()) {
        return false;
      }
    } else if (dateRange === "12weeks") {
      const currentDay = today.getDay();
      const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const mondayOfThisWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + distanceToMonday);
      const startLimit = new Date(mondayOfThisWeek.getFullYear(), mondayOfThisWeek.getMonth(), mondayOfThisWeek.getDate() - 11 * 7, 0, 0, 0, 0);
      if (dispensedMs < startLimit.getTime()) {
        return false;
      }
    } else if (dateRange === "12months") {
      const startLimit = new Date(today.getFullYear(), today.getMonth() - 11, 1, 0, 0, 0, 0);
      if (dispensedMs < startLimit.getTime()) {
        return false;
      }
    }

    return true;
  }, [selectedPatientId, selectedDoctorId, selectedMedicine, dateRange]);

  // Extract unique medicine names from inventory, sorted alphabetically for the medicine filter dropdown.
  // Only cache when medicines change to avoid recalculating on every render.
  const medicineOptions = useMemo(() => {
    return [...new Set((medicines || []).map((medicine) => medicine.name).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [medicines]);

  // Extract unique patient IDs from history, sorted alphabetically for the patient filter dropdown.
  // Only cache when history changes to avoid recalculating on every render.
  const patientIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.pid).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  // Extract unique doctor IDs from history, sorted alphabetically for the doctor filter dropdown.
  // Only cache when history changes to avoid recalculating on every render.
  const doctorIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.doctorId).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  // Helper to calculate revenue for a list of medicine items (Quantity * Selling Price)
  const getRevenueForItems = useCallback((items) => {
    return (items || []).reduce((sum, item) => {
      if (selectedMedicine && item.medicine !== selectedMedicine) {
        return sum;
      }
      const qty = parseQuantity(item.qty);
      const med = (medicines || []).find((m) => m.name?.trim().toLowerCase() === item.medicine?.trim().toLowerCase());

      let sellingPrice = Number(item.unitPrice || med?.price || 0);
      if (Number.isNaN(sellingPrice)) {
        sellingPrice = 0;
      }

      const itemRevenue = item.lineTotal ? Number(item.lineTotal) : sellingPrice * qty;
      return sum + itemRevenue;
    }, 0);
  }, [medicines, selectedMedicine]);

  // Helper to calculate profit for a list of medicine items ((Selling Price - Contract Price) * Quantity)
  const getProfitForItems = useCallback((items) => {
    return (items || []).reduce((sum, item) => {
      if (selectedMedicine && item.medicine !== selectedMedicine) {
        return sum;
      }
      const qty = parseQuantity(item.qty);
      const med = (medicines || []).find((m) => m.name?.trim().toLowerCase() === item.medicine?.trim().toLowerCase());

      let sellingPrice = Number(item.unitPrice || med?.price || 0);
      if (Number.isNaN(sellingPrice)) {
        sellingPrice = 0;
      }

      let contractPrice = 0;
      if (med && med.contractPrice !== undefined && med.contractPrice !== null && med.contractPrice !== "") {
        contractPrice = Number(med.contractPrice);
      }
      if (Number.isNaN(contractPrice)) {
        contractPrice = 0;
      }

      const profit = (sellingPrice - contractPrice) * qty;
      return sum + profit;
    }, 0);
  }, [medicines, selectedMedicine]);

  // Apply all active filters to prescription history so charts and tables only show relevant transactions.
  // Recalculate whenever any filter or history changes to keep data synchronized.
  const filteredHistory = useMemo(() => {
    return (patientHistory || []).filter(matchesActiveFilters);
  }, [patientHistory, matchesActiveFilters]);

  // Calculate today's revenue, profit, and unique customers so the pharmacist sees current day performance metrics.
  // If no transactions exist for today yet, it defaults to 0.
  const { lastDayRevenue, lastDayProfit, lastDayCustomers, lastUpdated } = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

    const latestDispensedDate = filteredHistory
      .map((entry) => parseDispensedDate(entry))
      .filter(Boolean)
      .sort((a, b) => b.getTime() - a.getTime())[0];

    const updatedLabel = (latestDispensedDate || now).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    const todayEntries = filteredHistory.filter((entry) => {
      const dispensedDate = parseDispensedDate(entry);
      return dispensedDate && dispensedDate >= todayStart && dispensedDate < todayEnd;
    });

    const revenue = todayEntries.reduce(
      (sum, entry) => sum + getRevenueForItems(entry.items),
      0
    );

    const profit = todayEntries.reduce(
      (sum, entry) => sum + getProfitForItems(entry.items),
      0
    );

    const customers = new Set(todayEntries.map((entry) => entry.pid)).size;

    return {
      lastDayRevenue: revenue,
      lastDayProfit: profit,
      lastDayCustomers: customers,
      lastUpdated: updatedLabel,
    };
  }, [filteredHistory, getRevenueForItems, getProfitForItems]);


  // Group transactions by selected date range and aggregate COGS and Gross Revenue amounts.
  const chartData = useMemo(() => {
    const today = new Date();

    const aggregateEntryItems = (entry, targetObj) => {
      (entry.items || []).forEach((item) => {
        if (selectedMedicine && item.medicine !== selectedMedicine) {
          return;
        }

        const med = medicines.find((m) => m.name?.trim().toLowerCase() === item.medicine?.trim().toLowerCase());
        const qty = parseQuantity(item.qty);

        let sellingPrice = 0;
        if (med) {
          sellingPrice = Number(med.price);
        } else {
          sellingPrice = Number(item.unitPrice);
        }
        if (Number.isNaN(sellingPrice) || sellingPrice === undefined || sellingPrice === null) {
          sellingPrice = 0;
        }

        let contractPrice = sellingPrice;
        if (med && med.contractPrice !== undefined && med.contractPrice !== null && med.contractPrice !== "") {
          contractPrice = Number(med.contractPrice);
        }
        if (Number.isNaN(contractPrice) || contractPrice === undefined || contractPrice === null) {
          contractPrice = sellingPrice;
        }

        targetObj["Cost of Goods Sold (COGS)"] += contractPrice * qty;
        targetObj["Gross Revenue"] += sellingPrice * qty;
      });
    };

    if (dateRange === "12weeks") {
      const weeks = [];
      const currentDay = today.getDay();
      const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const mondayOfThisWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + distanceToMonday);

      for (let i = 11; i >= 0; i--) {
        const startOfWeek = new Date(mondayOfThisWeek.getTime());
        startOfWeek.setDate(mondayOfThisWeek.getDate() - i * 7);

        const endOfWeek = new Date(startOfWeek.getTime());
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        weeks.push({
          start: startOfWeek,
          end: endOfWeek,
          name: `${startOfWeek.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
          "Cost of Goods Sold (COGS)": 0,
          "Gross Revenue": 0,
        });
      }

      filteredHistory.forEach((entry) => {
        const dispensedDate = parseDispensedDate(entry);
        if (!dispensedDate) return;

        const dispensedMs = dispensedDate.getTime();
        const weekObj = weeks.find((w) => {
          const startMs = new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate(), 0, 0, 0, 0).getTime();
          const endMs = new Date(w.end.getFullYear(), w.end.getMonth(), w.end.getDate(), 23, 59, 59, 999).getTime();
          return dispensedMs >= startMs && dispensedMs <= endMs;
        });

        if (weekObj) {
          aggregateEntryItems(entry, weekObj);
        }
      });

      return weeks.map((w) => ({
        name: w.name,
        "Cost of Goods Sold (COGS)": Number((w["Cost of Goods Sold (COGS)"] || 0).toFixed(2)),
        "Gross Revenue": Number((w["Gross Revenue"] || 0).toFixed(2)),
      }));
    }

    if (dateRange === "12months") {
      const months = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const year = d.getFullYear();
        const monthIndex = d.getMonth();
        const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

        months.push({
          key,
          name: d.toLocaleDateString("en-GB", {
            month: "short",
            year: "2-digit",
          }),
          "Cost of Goods Sold (COGS)": 0,
          "Gross Revenue": 0,
        });
      }

      filteredHistory.forEach((entry) => {
        const dispensedDate = parseDispensedDate(entry);
        if (!dispensedDate) return;

        const year = dispensedDate.getFullYear();
        const month = String(dispensedDate.getMonth() + 1).padStart(2, "0");
        const monthKey = `${year}-${month}`;

        const monthObj = months.find((m) => m.key === monthKey);
        if (monthObj) {
          aggregateEntryItems(entry, monthObj);
        }
      });

      return months.map((m) => ({
        name: m.name,
        "Cost of Goods Sold (COGS)": Number((m["Cost of Goods Sold (COGS)"] || 0).toFixed(2)),
        "Gross Revenue": Number((m["Gross Revenue"] || 0).toFixed(2)),
      }));
    }

    // Default: "15days"
    const last15Days = [];
    for (let i = 14; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const key = `${year}-${month}-${day}`;

      last15Days.push({
        key,
        name: d.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        }),
        "Cost of Goods Sold (COGS)": 0,
        "Gross Revenue": 0,
      });
    }

    filteredHistory.forEach((entry) => {
      const dispensedDate = parseDispensedDate(entry);
      if (!dispensedDate) return;

      const year = dispensedDate.getFullYear();
      const month = String(dispensedDate.getMonth() + 1).padStart(2, "0");
      const day = String(dispensedDate.getDate()).padStart(2, "0");
      const dayKey = `${year}-${month}-${day}`;

      const dayObj = last15Days.find((day) => day.key === dayKey);
      if (dayObj) {
        aggregateEntryItems(entry, dayObj);
      }
    });

    return last15Days.map((day) => ({
      name: day.name,
      "Cost of Goods Sold (COGS)": Number((day["Cost of Goods Sold (COGS)"] || 0).toFixed(2)),
      "Gross Revenue": Number((day["Gross Revenue"] || 0).toFixed(2)),
    }));
  }, [filteredHistory, medicines, selectedMedicine, dateRange]);

  // Transform filtered history into table rows with transaction IDs and formatted dates so the pharmacist
  // can quickly review and drill into recent transactions. Sort newest first so latest work appears on top.
  const transactions = useMemo(() => {
    return [...filteredHistory]
      .sort((a, b) => {
        const aDate = parseDispensedDate(a);
        const bDate = parseDispensedDate(b);

        if (aDate && bDate) {
          return bDate.getTime() - aDate.getTime();
        }

        if (aDate && !bDate) return -1;
        if (!aDate && bDate) return 1;

        return Number(b.dbId || 0) - Number(a.dbId || 0);
      })
      .slice(0, 5)
      .map((entry, index) => ({
        key: entry.dbId ? `rx-${entry.dbId}` : `rx-${entry.pid}-${index}`,
        id: entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`),
        date: formatDispensedDateTime(entry),
        raw: entry,
      }));
  }, [filteredHistory]);

  // Generate PDF report with filtered transactions as a table so the pharmacist can download
  const handleDownloadReport = () => {
    const downloadHistory = (patientHistory || []).filter(matchesActiveFilters);
    if (!downloadHistory.length) return;

    // Sort transactions by date (newest first) so the PDF shows recent activity at the top.
    const sortedEntries = [...downloadHistory].sort((a, b) => {
      const aDate = parseDispensedDate(a);
      const bDate = parseDispensedDate(b);
      if (aDate && bDate) return bDate.getTime() - aDate.getTime();
      if (aDate && !bDate) return -1;
      if (!aDate && bDate) return 1;
      return Number(b.dbId || 0) - Number(a.dbId || 0);
    });

    // Create PDF document in standard A4 format with project Blue & White theme
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const now = new Date();

    // Top primary accent bar (#061E8A)
    doc.setFillColor(6, 30, 138);
    doc.rect(40, 20, pageWidth - 80, 4, "F");

    // Hospital Header & Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(6, 30, 138);
    doc.text("Healing Nest Care", 40, 45);

    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.text("PHARMACY DISPENSING & TRANSACTION REPORT", 40, 64);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    const activeFilterText = selectedMedicine ? `Medicine: ${selectedMedicine}` : "All Medicines";
    doc.text(`Generated on: ${now.toLocaleString("en-GB")}   |   Filter: ${activeFilterText}   |   Total Records: ${sortedEntries.length}`, 40, 80);

    // Summary Card
    doc.setFillColor(243, 246, 250);
    doc.roundedRect(40, 92, pageWidth - 80, 42, 4, 4, "F");

    const totalRevenue = getRevenueForItems(
      sortedEntries.flatMap(e => (Array.isArray(e.items) ? e.items : []))
    );

    doc.setFontSize(8.5);
    doc.setTextColor(6, 30, 138);
    doc.setFont("helvetica", "bold");
    doc.text("Total Prescriptions:", 55, 110);
    doc.text("Active Medicine Filter:", 230, 110);
    doc.text("Total Revenue (Rs):", 410, 110);

    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.setFont("helvetica", "bold");
    doc.text(`${sortedEntries.length}`, 55, 124);
    doc.text(selectedMedicine || "All Inventory", 230, 124);
    doc.text(`Rs ${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 410, 124);

    // Define column headers for the data table
    const headers = ["Txn ID", "Dispensed At", "Patient ID", "Medicine", "Revenue (Rs)"];

    // Transform each transaction into PDF table rows
    const rows = sortedEntries.flatMap((entry, index) => {
      const transactionId = entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`);
      const dispensedAt = formatDispensedDateTime(entry);

      // Get all medicines in this prescription, or show a placeholder if there are none.
      const allItems = Array.isArray(entry.items) && entry.items.length > 0
        ? entry.items
        : [{ medicine: "-", qty: "-", duration: "-" }];

      // If a specific medicine filter is active, only export that medicine; otherwise export all medicines.
      const items = selectedMedicine
        ? allItems.filter((item) => item.medicine === selectedMedicine)
        : allItems;
      const exportItems = items.length > 0 ? items : [{ medicine: "-", qty: "-", duration: "-" }];

      return exportItems.map((item) => {
        const itemRevenue = getRevenueForItems([item]);
        return [
          transactionId,
          dispensedAt,
          entry.pid || "-",
          item.medicine || "-",
          `Rs ${itemRevenue.toFixed(2)}`,
        ];
      });
    });

    // Add the table to the PDF with #061E8A styled headers and alternating row colors
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 146,
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [30, 41, 59] },
      headStyles: { fillColor: [6, 30, 138], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "striped",
      margin: { left: 40, right: 40, bottom: 40 },
      didDrawPage: (data) => {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Page ${data.pageNumber} of ${pageCount}`,
          pageWidth - 40,
          pageHeight - 20,
          { align: "right" }
        );
        doc.text(
          "Healing Nest Care — Official Pharmacist Report",
          40,
          pageHeight - 20
        );
      }
    });

    // Generate filename with today's date
    const today = new Date().toISOString().slice(0, 10);
    doc.save(`pharmacist-report-${today}.pdf`);
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <div className="max-w-7xl mx-auto">

        {/* BREADCRUMB HEADER NAV */}
        <Breadcrumbs
          items={[
            { label: "Dashboard", to: "/pharmacist" },
            { label: "Report Details" },
          ]}
        />

        {/* TOP ACTIONS CONTROL HEADER ROW */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Report Details</h1>
            <p className="text-slate-500 font-medium text-xs mt-1">
              Last Updated on {lastUpdated}
            </p>
          </div>

          <div>
            <button
              onClick={handleDownloadReport}
              disabled={filteredHistory.length === 0}
              className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download size={16} />
              Download Report
            </button>
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatCard
            label="Total Revenue"
            value={formatBillAmount(lastDayRevenue)}
            subtext="Current Day"
            icon={<Wallet size={20} className="text-slate-300" />}
          />
          <StatCard
            label="Total Profit"
            value={formatBillAmount(lastDayProfit)}
            subtext="Current Day"
            icon={<TrendingUp size={20} className="text-slate-300" />}
          />
          <StatCard
            label="Total Customers"
            value={lastDayCustomers}
            subtext="Current Day"
            icon={<Users size={20} className="text-slate-300" />}
          />
        </div>

        {/* Filter Controls */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Filter Reports</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Date Range</label>
              <div className="relative">
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="15days">Last 15 Days</option>
                  <option value="12weeks">Last 12 Weeks</option>
                  <option value="12months">Last 12 Months</option>
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Medicine Name</label>
              <div className="relative">
                <select
                  value={selectedMedicine}
                  onChange={(e) => setSelectedMedicine(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Medicines -</option>
                  {medicineOptions.map((medicineName) => (
                    <option key={medicineName} value={medicineName}>{medicineName}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Patient ID</label>
              <div className="relative">
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Patients -</option>
                  {patientIdOptions.map((patientId) => (
                    <option key={patientId} value={patientId}>{patientId}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Doctor ID</label>
              <div className="relative">
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Doctors -</option>
                  {doctorIdOptions.map((doctorId) => (
                    <option key={doctorId} value={doctorId}>{doctorId}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Graph + Table Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Sales Grouped Bar Graph */}
          <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-extrabold text-[#061E8A] text-sm">
                {dateRange === "15days" ? "15-Day Transaction Summary" : dateRange === "12weeks" ? "12-Week Transaction Summary" : "12-Month Transaction Summary"}
              </h3>
              <span className="text-[10px] font-black bg-blue-50 text-[#061E8A] px-2 py-0.5 rounded border border-blue-100">AMOUNT (RS)</span>
            </div>
            {/* Custom legend */}
            <div className="flex items-center gap-5 mb-4">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: "#F97316" }} />
                Cost of Goods Sold (COGS)
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: "#061E8A" }} />
                Gross Revenue
              </span>
            </div>
            <div className="w-full flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 5, left: 5, bottom: 5 }}
                  barCategoryGap="30%"
                  barGap={3}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94A3B8", fontSize: 9, fontWeight: "600" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94A3B8", fontSize: 9, fontWeight: "600" }}
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}
                  />
                  <Tooltip
                    cursor={{ fill: "#F8FAFC" }}
                    formatter={(value, name) => [`Rs. ${Number(value).toFixed(2)}`, name]}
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
                  <Bar dataKey="Cost of Goods Sold (COGS)" fill="#F97316" radius={[4, 4, 0, 0]} maxBarSize={18} minPointSize={3} />
                  <Bar dataKey="Gross Revenue" fill="#061E8A" radius={[4, 4, 0, 0]} maxBarSize={18} minPointSize={3} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
                <h2 className="text-sm font-extrabold text-[#061E8A]">
                  Dispensed Transactions
                </h2>
                <span className="bg-slate-50 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded border border-slate-100">
                  {filteredHistory.length} ITEMS
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                    <tr>
                      <th className="px-6 py-4">TRANSACTION ID</th>
                      <th className="px-4 py-4">DATE & TIME</th>
                      <th className="px-6 py-4 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-20 text-center font-semibold text-slate-400">
                          No dispensed transactions found matching criteria.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((t) => (
                        <tr key={t.key} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 text-[#061E8A] font-extrabold">
                            {t.id}
                          </td>
                          <td className="px-4 py-4 font-semibold text-slate-500">
                            {t.date}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setViewingTransaction(t.raw || t);
                                setIsModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors inline-flex cursor-pointer"
                              title="View Transaction Details"
                            >
                              <Eye size={15} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3 bg-slate-50/50 border-t border-slate-50 flex justify-end">
              <Link
                to="/pharmacist/transactions"
                className="text-xs font-extrabold text-[#061E8A] hover:underline"
              >
                View All Transactions ↗
              </Link>
            </div>
          </div>

        </div>

        {/* Transaction Detail View Modal */}
        <TransactionDetailModal
          open={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setViewingTransaction(null);
          }}
          transaction={viewingTransaction}
        />

      </div>
    </div>
  );
}
