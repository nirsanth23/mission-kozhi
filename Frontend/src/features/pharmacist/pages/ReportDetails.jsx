import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Wallet,
  Download,
} from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime, parseDispensedDate } from "../utils/dateUtils.js";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  
} from "recharts";

export default function ReportDetails() {
  // Fetch prescription history and medicines from global context so reports can filter/analyze all data.
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();
  
  // Track filter selections so the pharmacist can narrow down reports by specific medicine, patient, or doctor.
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  // Check if a prescription entry matches all active filters so we can show only relevant transactions.
  const matchesActiveFilters = (entry) => {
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

    return true;
  };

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

  // Apply all active filters to prescription history so charts and tables only show relevant transactions.
  // Recalculate whenever any filter or history changes to keep data synchronized.
  const filteredHistory = useMemo(() => {
    return (patientHistory || []).filter(matchesActiveFilters);
  }, [patientHistory, selectedMedicine, selectedPatientId, selectedDoctorId]);

  // Calculate yesterday's revenue and unique customers so the pharmacist sees key performance metrics.
  // Also find the most recent transaction date to show when the report was last updated.
  // Recalculate when filtered data changes to always show current numbers.
  const { lastDayRevenue, lastDayCustomers, lastUpdated } = useMemo(() => {
    const now = new Date();
    const lastDayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
    const lastDayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const lastDayEntries = filteredHistory.filter((entry) => {
      const dispensedDate = parseDispensedDate(entry);
      return dispensedDate && dispensedDate >= lastDayStart && dispensedDate < lastDayEnd;
    });

    const revenue = lastDayEntries.reduce(
      (sum, entry) => sum + Number(entry.billedAmount ?? 0),
      0
    );

    const customers = new Set(lastDayEntries.map((entry) => entry.pid)).size;

    const latestDispensedDate = filteredHistory
      .map((entry) => parseDispensedDate(entry))
      .filter(Boolean)
      .sort((a, b) => b.getTime() - a.getTime())[0];

    const updatedLabel = latestDispensedDate
      ? latestDispensedDate.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "-";

    return {
      lastDayRevenue: revenue,
      lastDayCustomers: customers,
      lastUpdated: updatedLabel,
    };
  }, [filteredHistory]);


  // Group transactions by day and sum revenue to build a 7-day sales trend for the graph.
  // Show the last 7 days only so the trend is clear and recent (not cluttered with old data).
    const chartData = useMemo(() => {
    // Group sales by date (YYYY-MM-DD) and accumulate revenue for each day.
    // This groups multiple transactions on the same day into one chart point.
    const byDate = new Map();
    filteredHistory.forEach((entry) => {
      const dispensedDate = parseDispensedDate(entry);
      if (!dispensedDate) {
        return;
      }

      const dayKey = dispensedDate.toISOString().slice(0, 10);
      const current = byDate.get(dayKey) || 0;
      byDate.set(dayKey, current + Number(entry.billedAmount ?? 0));
    });

    // Convert the map into chart-ready data points: take the last 7 days and format dates for display.
    const points = Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7)
      .map(([dayKey, total]) => {
        const dayDate = new Date(`${dayKey}T00:00:00`);
        return {
          name: dayDate.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          }),
          value: Number(total.toFixed(2)),
        };
      });

    return points.length > 0 ? points : [{ name: "No Data", value: 0 }];
  }, [filteredHistory]);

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
      .map((entry, index) => ({
        key: entry.dbId ? `rx-${entry.dbId}` : `rx-${entry.pid}-${index}`,
        id: entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`),
        date: formatDispensedDateTime(entry),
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

    // Create PDF document with header and footer info so the report is professional and complete.
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.text("Pharmacist Report", 40, 40);
    doc.setFontSize(10);
    doc.text(`Last updated: ${lastUpdated}`, 40, 60);

    // Define column headers for the data table so the PDF clearly labels what each column contains.
    const headers = ["Txn ID", "Dispensed At", "Patient ID", "Medicine", "Revenue (Rs)"];

    // Transform each transaction into PDF table rows, expanding one row per medicine item so all medicines
    // are visible in the report (a single prescription can contain multiple medicines).
    const rows = sortedEntries.flatMap((entry, index) => {
      const transactionId = entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`);
      const dispensedAt = formatDispensedDateTime(entry);
      const revenue = Number(entry.billedAmount ?? 0).toFixed(2);

      // Get all medicines in this prescription, or show a placeholder if there are none.
      const allItems = Array.isArray(entry.items) && entry.items.length > 0
        ? entry.items
        : [{ medicine: "-", qty: "-", duration: "-" }];

      // If a specific medicine filter is active, only export that medicine; otherwise export all medicines.
      const items = selectedMedicine
        ? allItems.filter((item) => item.medicine === selectedMedicine)
        : allItems;
      const exportItems = items.length > 0 ? items : [{ medicine: "-", qty: "-", duration: "-" }];

      return exportItems.map((item) => [
        transactionId,
        dispensedAt,
        entry.pid || "-",
        item.medicine || "-",
        revenue,
      ]);
    });

    // Add the table to the PDF with styled headers and alternating row colors for readability.
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 80,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [83, 180, 228] },
      theme: 'striped',
      margin: { left: 40, right: 40 },
    });

    // Generate filename with today's date so the pharmacist can easily identify when the report was created.
    const today = new Date().toISOString().slice(0, 10);
    doc.save(`pharmacist-report-${today}.pdf`);
  };

  return (
    <div className="p-8 bg-[#E6E8EB80] min-h-screen">

      {/* Page Header: Show report title and last update timestamp so users know when data was refreshed.
          Also include a download button to let the pharmacist export filtered data as PDF. */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Report Details
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Last Updated on {lastUpdated}
          </p>
        </div>

        <div>
          {/* Download button: Disabled when no data matches the filters so users don't accidentally
              try to export empty reports. */}
          <PharmacistButton
            variant="primary"
            className="shadow-md"
            onClick={handleDownloadReport}
            disabled={filteredHistory.length === 0}
          >
            <Download size={18} />
            Download Report
          </PharmacistButton>
        </div>
      </div>

      {/* Summary Stat Cards: Display key metrics (revenue & customers) at a glance so the pharmacist
          sees yesterday's business performance instantly without scrolling. */}
      <div className="grid grid-cols-2 gap-6 mt-8 max-w-3xl">
        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Revenue</p>
            <h2 className="text-2xl font-bold mt-4">{formatBillAmount(lastDayRevenue)}</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Wallet className="text-[#061E8A]" size={28} />
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Customers</p>
            <h2 className="text-2xl font-bold mt-4">{lastDayCustomers}</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Users className="text-[#061E8A]" size={28} />
        </div>
      </div>

      {/* Filter Controls: Allow the pharmacist to narrow down reports by medicine, patient, or doctor
          so they can focus on specific business segments or investigate particular transactions. */}
      <div className="grid grid-cols-4 gap-8 mt-10">
        <div>
          <label className="text-sm font-medium text-slate-700">Date Range</label>
          {/* Note: This date range selector is currently a static display. Future enhancement to add dynamic filtering. */}
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A]">
            <option>Last Week</option>
            <option>Last Month</option>
            <option>Last Year</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Medicine Name</label>
          {/* Filter by specific medicine to see only prescriptions containing that medicine in the report. */}
          <select
            value={selectedMedicine}
            onChange={(e) => setSelectedMedicine(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A]"
          >
            <option value="">- Select Medicine -</option>
            {medicineOptions.map((medicineName) => (
              <option key={medicineName} value={medicineName}>{medicineName}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Patient ID</label>
          {/* Filter by specific patient to see only that patient's prescription history and transactions. */}
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A]"
          >
            <option value="">- Select Patient ID -</option>
            {patientIdOptions.map((patientId) => (
              <option key={patientId} value={patientId}>{patientId}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Doctor ID</label>
          {/* Filter by specific doctor to analyze which doctors' prescriptions are being dispensed most. */}
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#061E8A]/20 focus:border-[#061E8A]"
          >
            <option value="">- Select Doctor ID -</option>
            {doctorIdOptions.map((doctorId) => (
              <option key={doctorId} value={doctorId}>{doctorId}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Graph + Table: Side-by-side visualization and raw data so the pharmacist can see
          sales trends (graph) while also reviewing individual transactions (table). */}
      <div className="grid grid-cols-2 gap-8 mt-12">

        {/* Sales Line Graph: Show 7-day revenue trend so the pharmacist can spot busy days
            and identify seasonal patterns to optimize staffing or inventory planning. */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h3 className="font-semibold text-slate-800 mb-6">Sales Made</h3>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#061E8A"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Transactions Table: Display recent dispensed prescriptions with quick links so the pharmacist
            can verify which medicines were sold and drill into specific transaction details if needed. */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <div className="grid grid-cols-3 font-semibold text-slate-700 pb-4 border-b">
            <div>Transaction ID</div>
            <div>Date & Time</div>
            <div className="text-right">Action</div>
          </div>

          {/* List scrollable so table stays compact even with dozens of recent transactions. */}
          <div className="mt-4 space-y-4 max-h-[260px] overflow-y-auto">
            {transactions.length === 0 && (
              <p className="text-sm text-slate-500">No dispensed prescriptions found.</p>
            )}
            {transactions.map((t) => (
              <div
                key={t.key}
                className="grid grid-cols-3 text-sm text-slate-700"
              >
                {/* Display transaction ID, dispensed date/time, and a link to view full prescription details. */}
                <div>{t.id}</div>
                <div>{t.date}</div>
                <div className="text-right">
                  <Link
                    to={`/pharmacist/transactions/${t.id}`}
                    className="text-[#061E8A] font-semibold hover:opacity-80"
                  >
                    View Detail »
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Footer: Link to view all transactions (unfiltered) so the pharmacist can explore beyond the current report view. */}
          <div className="pt-4 mt-4 border-t border-slate-100 text-right">
            <Link to="/pharmacist/transactions" className="text-xs font-semibold text-[#061E8A] hover:opacity-80">
              {/* Navigate to full transactions page for complete history without report filters. */}
              View All
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}