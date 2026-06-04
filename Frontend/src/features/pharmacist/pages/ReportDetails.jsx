import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Wallet,
  Download,
  ChevronRight,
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
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="max-w-7xl mx-auto">

        {/* Navigation Breadcrumbs & Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Link to="/inventory" className="hover:text-[#0F2E6B] transition-colors">Inventory</Link>
              <span>/</span>
              <span className="text-slate-600">Report Details</span>
            </div>
            <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">
              Report Details
            </h1>
            <p className="text-slate-500 font-medium text-xs">
              Last Updated on {lastUpdated}
            </p>
          </div>

          <div className="flex gap-3">
            <PharmacistButton
              variant="primary"
              className="shadow-lg shadow-blue-900/10 flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold"
              onClick={handleDownloadReport}
              disabled={filteredHistory.length === 0}
            >
              <Download size={18} />
              Download Report
            </PharmacistButton>
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 max-w-4xl">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 border-l-[#0F2E6B] flex justify-between items-center min-h-[120px]">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Total Revenue</p>
              <h2 className="text-3xl font-black text-[#0F2E6B] leading-none">{formatBillAmount(lastDayRevenue)}</h2>
              <p className="text-[10px] text-slate-400 mt-2 font-bold">Last Day</p>
            </div>
            <div className="p-3 bg-blue-50 text-[#0F2E6B] rounded-xl">
              <Wallet size={24} />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 border-l-[#0F2E6B] flex justify-between items-center min-h-[120px]">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Total Customers</p>
              <h2 className="text-3xl font-black text-[#0F2E6B] leading-none">{lastDayCustomers}</h2>
              <p className="text-[10px] text-slate-400 mt-2 font-bold">Last Day</p>
            </div>
            <div className="p-3 bg-blue-50 text-[#0F2E6B] rounded-xl">
              <Users size={24} />
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Filter Reports</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Date Range</label>
              <select className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all">
                <option>Last Week</option>
                <option>Last Month</option>
                <option>Last Year</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Medicine Name</label>
              <select
                value={selectedMedicine}
                onChange={(e) => setSelectedMedicine(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
              >
                <option value="">- All Medicines -</option>
                {medicineOptions.map((medicineName) => (
                  <option key={medicineName} value={medicineName}>{medicineName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Patient ID</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
              >
                <option value="">- All Patients -</option>
                {patientIdOptions.map((patientId) => (
                  <option key={patientId} value={patientId}>{patientId}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Doctor ID</label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#0F2E6B] focus:bg-white transition-all"
              >
                <option value="">- All Doctors -</option>
                {doctorIdOptions.map((doctorId) => (
                  <option key={doctorId} value={doctorId}>{doctorId}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Graph + Table Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sales Line Graph */}
          <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-extrabold text-[#0F2E6B] text-sm">7-Day Sales Trend</h3>
                <span className="text-[10px] font-black bg-blue-50 text-[#0F2E6B] px-2 py-0.5 rounded border border-blue-100">REVENUE (RS)</span>
              </div>
              <div className="w-full">
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: "#94A3B8", fontSize: 10, fontWeight: "600" }} 
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: "#94A3B8", fontSize: 10, fontWeight: "600" }} 
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "#FFFFFF", 
                        borderColor: "#E2E8F0", 
                        borderRadius: "8px", 
                        fontSize: "12px", 
                        fontWeight: "600",
                        boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)"
                      }} 
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#0F2E6B"
                      strokeWidth={3}
                      activeDot={{ r: 6, fill: "#0F2E6B", stroke: "#FFFFFF", strokeWidth: 2 }}
                      dot={{ r: 3, fill: "#0F2E6B" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between">
            <div>
              <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
                <h2 className="text-sm font-extrabold text-[#0F2E6B]">
                  Dispensed Transactions
                </h2>
                <span className="bg-slate-50 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded border border-slate-100">
                  {transactions.length} ITEMS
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
                          <td className="px-6 py-4 text-[#0F2E6B] font-extrabold">
                            {t.id}
                          </td>
                          <td className="px-4 py-4 font-semibold text-slate-500">
                            {t.date}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Link
                              to={`/pharmacist/transactions/${t.id}`}
                              className="inline-flex items-center gap-1 text-[#0F2E6B] font-extrabold hover:underline"
                            >
                              View Detail <ChevronRight size={14} />
                            </Link>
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
                className="text-xs font-extrabold text-[#0F2E6B] hover:underline"
              >
                View All Transactions ↗
              </Link>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}