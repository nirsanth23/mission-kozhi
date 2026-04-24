import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Wallet,
  Download,
} from "lucide-react";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Area,
} from "recharts";

export default function ReportDetails() {
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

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

  const parseDispensedDate = (entry) => {
    if (entry.dispensedAt) {
      const parsed = new Date(entry.dispensedAt);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    if (entry.date && /^\d{2}\/\d{2}\/\d{4}$/.test(entry.date)) {
      const [day, month, year] = entry.date.split("/").map(Number);
      return new Date(year, month - 1, day);
    }

    return null;
  };

  const medicineOptions = useMemo(() => {
    return [...new Set((medicines || []).map((medicine) => medicine.name).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [medicines]);

  const patientIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.pid).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  const doctorIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.doctorId).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  const filteredHistory = useMemo(() => {
    return (patientHistory || []).filter(matchesActiveFilters);
  }, [patientHistory, selectedMedicine, selectedPatientId, selectedDoctorId]);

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

  const chartData = useMemo(() => {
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

  const transactions = useMemo(() => {
    const formatDateTime = (entry) => {
      if (entry.dispensedAt) {
        const parsed = new Date(entry.dispensedAt);
        if (!Number.isNaN(parsed.getTime())) {
          return parsed.toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          });
        }
      }

      return entry.date || "-";
    };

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
        date: formatDateTime(entry),
      }));
  }, [filteredHistory]);

  const handleDownloadReport = () => {
    const downloadHistory = (patientHistory || []).filter(matchesActiveFilters);

    if (!downloadHistory.length) {
      return;
    }

    const escapeCsv = (value) => {
      const text = String(value ?? "");
      if (/[",\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
      }
      return text;
    };

    const formatDateTime = (entry) => {
      const parsed = parseDispensedDate(entry);
      if (!parsed) return entry.date || "-";

      return parsed.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    };

    const sortedEntries = [...downloadHistory].sort((a, b) => {
      const aDate = parseDispensedDate(a);
      const bDate = parseDispensedDate(b);

      if (aDate && bDate) return bDate.getTime() - aDate.getTime();
      if (aDate && !bDate) return -1;
      if (!aDate && bDate) return 1;
      return Number(b.dbId || 0) - Number(a.dbId || 0);
    });

    const headers = [
      "Transaction ID",
      "Dispensed At",
      "Patient ID",
      "Patient Name",
      "Doctor ID",
      "Doctor Name",
      "Medicine",
      "Quantity",
      "Duration",
      "Prescription Revenue (Rs)",
    ];

    const rows = sortedEntries.flatMap((entry, index) => {
      const transactionId = entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`);
      const dispensedAt = formatDateTime(entry);
      const revenue = Number(entry.billedAmount ?? 0).toFixed(2);

      const allItems = Array.isArray(entry.items) && entry.items.length > 0
        ? entry.items
        : [{ medicine: "-", qty: "-", duration: "-" }];

      const items = selectedMedicine
        ? allItems.filter((item) => item.medicine === selectedMedicine)
        : allItems;

      const exportItems = items.length > 0
        ? items
        : [{ medicine: "-", qty: "-", duration: "-" }];

      return exportItems.map((item) => [
        transactionId,
        dispensedAt,
        entry.pid || "-",
        entry.patientName || "-",
        entry.doctorId || "-",
        entry.doctorName || "-",
        item.medicine || "-",
        item.qty || "-",
        item.duration || "-",
        revenue,
      ]);
    });

    const csvLines = [headers, ...rows].map((row) => row.map(escapeCsv).join(","));
    const csvContent = csvLines.join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `pharmacist-report-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen">

      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Report Details
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Last Updated on {lastUpdated}
          </p>
        </div>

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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-6 mt-8 max-w-3xl">
        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Revenue</p>
            <h2 className="text-2xl font-bold mt-4">{formatBillAmount(lastDayRevenue)}</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Wallet className="text-[#53B4E4]" size={28} />
        </div>

        <div className="bg-white rounded-2xl shadow-md p-6 flex justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Total Customers</p>
            <h2 className="text-2xl font-bold mt-4">{lastDayCustomers}</h2>
            <p className="text-xs text-slate-400 mt-1">Last Day</p>
          </div>
          <Users className="text-[#53B4E4]" size={28} />
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-4 gap-8 mt-10">
        <div>
          <label className="text-sm font-medium text-slate-700">Date Range</label>
          <select className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300">
            <option>Last Week</option>
            <option>Last Month</option>
            <option>Last Year</option>
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Medicine Name</label>
          <select
            value={selectedMedicine}
            onChange={(e) => setSelectedMedicine(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
          >
            <option value="">- Select Medicine -</option>
            {medicineOptions.map((medicineName) => (
              <option key={medicineName} value={medicineName}>{medicineName}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Patient ID</label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
          >
            <option value="">- Select Patient ID -</option>
            {patientIdOptions.map((patientId) => (
              <option key={patientId} value={patientId}>{patientId}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Doctor ID</label>
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
          >
            <option value="">- Select Doctor ID -</option>
            {doctorIdOptions.map((doctorId) => (
              <option key={doctorId} value={doctorId}>{doctorId}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid grid-cols-2 gap-8 mt-12">

        {/* Sales Chart */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <h3 className="font-semibold text-slate-800 mb-6">Sales Made</h3>

          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#53B4E4"
                fill="#E0F2FE"
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#53B4E4"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Transactions Table */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <div className="grid grid-cols-3 font-semibold text-slate-700 pb-4 border-b">
            <div>Transaction ID</div>
            <div>Date & Time</div>
            <div className="text-right">Action</div>
          </div>

          <div className="mt-4 space-y-4 max-h-[260px] overflow-y-auto">
            {transactions.length === 0 && (
              <p className="text-sm text-slate-500">No dispensed prescriptions found.</p>
            )}
            {transactions.map((t) => (
              <div
                key={t.key}
                className="grid grid-cols-3 text-sm text-slate-700"
              >
                <div>{t.id}</div>
                <div>{t.date}</div>
                <div className="text-right">
                  <Link
                    to={`/pharmacist/transactions/${t.id}`}
                    className="text-[#53B4E4] font-semibold hover:opacity-80"
                  >
                    View Detail »
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 text-right">
            <Link to="/pharmacist/transactions" className="text-xs font-semibold text-[#53B4E4] hover:opacity-80">
              View All
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}