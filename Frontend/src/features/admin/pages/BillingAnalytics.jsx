import React, { useState, useEffect, useMemo } from "react";
import {
  DollarSign,
  ArrowUpRight,
  Pill,
  UserCheck,
  Building,
  TrendingUp,
  Calendar,
  Layers,
  BarChart3
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import customSwal from "../../../utils/customSwal.js";
import { getBillingDashboardStats } from "../../../services/adminService";

export default function BillingAnalytics() {
  const [timeframe, setTimeframe] = useState("7 Days"); // "7 Days" | "1 Month" | "12 Months"
  const [stats, setStats] = useState({
    dailyCollections: 0,
    outstandingInvoicesCount: 0,
    revenueTrends: [],
    pharmacyTodayRevenue: 0,
    pharmacyTotalRevenue: 0,
    outpatientTotalBilling: 0,
    outpatientConsultationBilling: 0,
    outpatientLabBilling: 0,
    outpatientExtraServicesBilling: 0,
    inpatientTotalBilling: 0,
    inpatientTodayBilling: 0
  });
  const [rawRecords, setRawRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const dashRes = await getBillingDashboardStats().catch(() => ({ data: {} }));

      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
      const authH = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

      // Fetch supporting records across all departments to aggregate historical collections
      const [pharmRes, consultRes, labRes, labPayRes, extraRes, inpatRes, txnRes] = await Promise.all([
        fetch("/api/pharmacist/prescriptions/finished", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/receptionist/consultation-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/receptionist/lab-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/receptionist/lab-test-payments", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/receptionist/nurse-service-payments", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/receptionist/inpatient-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/admin/billing/transactions", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => [])
      ]);

      const now = new Date();
      const todayYear = now.getFullYear();
      const todayMonth = String(now.getMonth() + 1).padStart(2, "0");
      const todayDay = String(now.getDate()).padStart(2, "0");
      const todayDateStr = `${todayYear}-${todayMonth}-${todayDay}`;

      // Normalize all collection records into a single date-amount list
      const extractedRecords = [];

      // Helper to compute accurate prescription amount (supporting line totals if billedAmount is unset)
      const getPrescriptionAmount = (p) => {
        let amt = Number(p.billedAmount || 0);
        if (amt <= 0 && Array.isArray(p.items)) {
          amt = p.items.reduce((s, it) => s + (it.lineTotal ? Number(it.lineTotal) : Number(it.unitPrice || 0) * Number(it.quantity || it.qty || 0)), 0);
        }
        return amt;
      };

      // 1. Pharmacy finished prescriptions
      if (Array.isArray(pharmRes)) {
        pharmRes.forEach(p => {
          const amt = getPrescriptionAmount(p);
          if (amt > 0) {
            const rawD = p.dispensedAt || p.updatedAt || p.sentToPharmacyAt;
            const dateStr = rawD ? new Date(rawD).toISOString().split("T")[0] : todayDateStr;
            extractedRecords.push({ date: dateStr, amount: amt, source: "Pharmacy" });
          }
        });
      }

      // 2. OPD Consultations
      if (Array.isArray(consultRes)) {
        consultRes.forEach(c => {
          const amt = Number(c.amount || 0);
          if (amt > 0) {
            const dateStr = c.date || (c.createdAt ? c.createdAt.split("T")[0] : todayDateStr);
            extractedRecords.push({ date: dateStr, amount: amt, source: "Consultation" });
          }
        });
      }

      // 3. Lab tests & payments
      if (Array.isArray(labRes)) {
        labRes.forEach(l => {
          const amt = Number(l.amount || 0);
          if (amt > 0) {
            const dateStr = l.date || (l.createdAt ? l.createdAt.split("T")[0] : todayDateStr);
            extractedRecords.push({ date: dateStr, amount: amt, source: "Lab" });
          }
        });
      }
      if (Array.isArray(labPayRes)) {
        labPayRes.forEach(l => {
          const amt = Number(l.amount || 0);
          if (amt > 0) {
            const dateStr = l.date || (l.createdAt ? l.createdAt.split("T")[0] : todayDateStr);
            extractedRecords.push({ date: dateStr, amount: amt, source: "Lab Payment" });
          }
        });
      }

      // 4. Nurse & extra services
      if (Array.isArray(extraRes)) {
        extraRes.forEach(e => {
          const amt = Number(e.amount || 0);
          if (amt > 0) {
            const dateStr = e.date || (e.createdAt ? e.createdAt.split("T")[0] : todayDateStr);
            extractedRecords.push({ date: dateStr, amount: amt, source: "Nursing" });
          }
        });
      }

      // 5. Inpatient completed/paid bills
      if (Array.isArray(inpatRes)) {
        inpatRes.forEach(ib => {
          const status = (ib.status || "").toLowerCase();
          if (status === "paid" || status === "completed") {
            const amt = Number(ib.totalAmount || 0);
            if (amt > 0) {
              const rawD = ib.paidDate || ib.dischargeDate || ib.updatedAt || ib.createdAt;
              const dateStr = rawD ? new Date(rawD).toISOString().split("T")[0] : todayDateStr;
              extractedRecords.push({ date: dateStr, amount: amt, source: "Inpatient" });
            }
          }
        });
      }

      // 6. Admin Transactions (Payments)
      const txnList = Array.isArray(txnRes) ? txnRes : (Array.isArray(txnRes?.content) ? txnRes.content : []);
      txnList.forEach(t => {
        const type = (t.type || "").toLowerCase();
        if (type !== "refund" && Number(t.amount || 0) > 0) {
          const dateStr = t.transactionDate ? new Date(t.transactionDate).toISOString().split("T")[0] : todayDateStr;
          extractedRecords.push({ date: dateStr, amount: Number(t.amount), source: "Transaction" });
        }
      });

      setRawRecords(extractedRecords);

      // Extract today metrics
      const pharmList = Array.isArray(pharmRes) ? pharmRes : [];
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      const todayEntries = pharmList.filter((p) => {
        const dateVal = p.dispensedAt || p.updatedAt || p.sentToPharmacyAt;
        if (!dateVal) return false;
        const d = new Date(dateVal);
        return d >= todayStart && d < todayEnd;
      });
      const computedPharmacyTodayRevenue = todayEntries.reduce((sum, p) => sum + getPrescriptionAmount(p), 0);
      const computedPharmacyTotalRevenue = pharmList.reduce((sum, p) => sum + getPrescriptionAmount(p), 0);

      const pharmacyTodayRevenue = dashRes.data?.pharmacyTodayRevenue !== undefined && dashRes.data?.pharmacyTodayRevenue !== null && dashRes.data?.pharmacyTodayRevenue > 0
        ? dashRes.data.pharmacyTodayRevenue
        : computedPharmacyTodayRevenue;
      const pharmacyTotalRevenue = dashRes.data?.pharmacyTotalRevenue !== undefined && dashRes.data?.pharmacyTotalRevenue !== null && dashRes.data?.pharmacyTotalRevenue > 0
        ? dashRes.data.pharmacyTotalRevenue
        : computedPharmacyTotalRevenue;

      // Outpatient Billings Today
      const isItemToday = (item) => {
        if (!item) return false;
        const itemDate = item.date || (item.createdAt ? item.createdAt.split("T")[0] : "");
        return itemDate === todayDateStr;
      };
      const cToday = (Array.isArray(consultRes) ? consultRes : []).filter(isItemToday);
      const lToday = (Array.isArray(labRes) ? labRes : []).filter(isItemToday);
      const lpToday = (Array.isArray(labPayRes) ? labPayRes : []).filter(isItemToday);
      const eToday = (Array.isArray(extraRes) ? extraRes : []).filter(isItemToday);

      const cSum = cToday.reduce((acc, c) => acc + Number(c.amount || 0), 0);
      const lSum = lToday.reduce((acc, l) => acc + Number(l.amount || 0), 0) +
        lpToday.reduce((acc, l) => acc + Number(l.amount || 0), 0);
      const eSum = eToday.reduce((acc, e) => acc + Number(e.amount || 0), 0);
      const outpatientTodaySum = cSum + lSum + eSum;

      // Inpatient Billings Today
      const inpatList = Array.isArray(inpatRes) ? inpatRes : [];
      const inpatPaid = inpatList.filter(item => (item.status || "").toLowerCase() === "paid" || (item.status || "").toLowerCase() === "completed");
      const inpatTodayPaid = inpatPaid.filter(item => {
        const dateStr = item.paidDate || item.dischargeDate || (item.updatedAt ? item.updatedAt.split("T")[0] : "") || (item.createdAt ? item.createdAt.split("T")[0] : "");
        return dateStr && dateStr.startsWith(todayDateStr);
      });
      const inpatTodaySum = inpatTodayPaid.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);
      const inpatTotalSum = inpatPaid.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);

      // Calculated or Backend Daily Collection
      const calculatedDaily = (dashRes.data?.dailyCollections && dashRes.data.dailyCollections > 0)
        ? dashRes.data.dailyCollections
        : (pharmacyTodayRevenue + outpatientTodaySum + inpatTodaySum);

      setStats({
        dailyCollections: calculatedDaily,
        outstandingInvoicesCount: dashRes.data?.outstandingInvoicesCount || 0,
        revenueTrends: dashRes.data?.revenueTrends || [],
        pharmacyTodayRevenue: Number(pharmacyTodayRevenue || 0),
        pharmacyTotalRevenue: Number(pharmacyTotalRevenue || 0),
        outpatientTotalBilling: Number(outpatientTodaySum || dashRes.data?.outpatientTotalBilling || 0),
        outpatientConsultationBilling: Number(cSum || 0),
        outpatientLabBilling: Number(lSum || 0),
        outpatientExtraServicesBilling: Number(eSum || 0),
        inpatientTotalBilling: Number(inpatTotalSum ?? dashRes.data?.inpatientTotalBilling ?? 0),
        inpatientTodayBilling: Number(inpatTodaySum ?? dashRes.data?.inpatientTodayBilling ?? 0)
      });
    } catch (error) {
      customSwal.error("Failed to load billing data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute graph data points based on selected timeframe
  const chartData = useMemo(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    // Helper map of extracted amounts grouped by date YYYY-MM-DD
    const dateMap = {};
    rawRecords.forEach(r => {
      if (r.date) {
        dateMap[r.date] = (dateMap[r.date] || 0) + Number(r.amount || 0);
      }
    });

    if (timeframe === "7 Days") {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const dayNum = String(d.getDate()).padStart(2, "0");
        const iso = `${y}-${m}-${dayNum}`;

        const isToday = iso === todayStr;
        let amount = dateMap[iso] || 0;

        if (isToday && stats.dailyCollections > amount) {
          amount = stats.dailyCollections;
        }

        const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
        const dateStr = d.toLocaleDateString("en-US", { day: "numeric", month: "short" });

        days.push({
          dateKey: iso,
          axisLabel: isToday ? `Today (${dateStr})` : `${weekday}, ${dateStr}`,
          fullDate: d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
          collection: Number(amount.toFixed(2))
        });
      }
      return days;
    }

    if (timeframe === "1 Month") {
      const days = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const dayNum = String(d.getDate()).padStart(2, "0");
        const iso = `${y}-${m}-${dayNum}`;

        const isToday = iso === todayStr;
        let amount = dateMap[iso] || 0;
        if (isToday && stats.dailyCollections > amount) {
          amount = stats.dailyCollections;
        }

        const dateStr = d.toLocaleDateString("en-US", { day: "numeric", month: "short" });

        days.push({
          dateKey: iso,
          axisLabel: dateStr,
          fullDate: d.toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" }),
          collection: Number(amount.toFixed(2))
        });
      }
      return days;
    }

    // 12 Months
    if (timeframe === "12 Months") {
      const months = [];
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      // Map backend revenueTrends if available
      const trendMap = {};
      if (Array.isArray(stats.revenueTrends)) {
        stats.revenueTrends.forEach(t => {
          if (t.month) {
            trendMap[t.month.trim()] = Number(t.revenue || 0);
          }
        });
      }

      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mName = monthNames[d.getMonth()];
        const yNum = d.getFullYear();
        const monthKeyFull = `${mName} ${yNum}`; // e.g. "Aug 2026"

        // Calculate sum from rawRecords for this year-month
        const ymIso = `${yNum}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        let monthRawSum = 0;
        rawRecords.forEach(r => {
          if (r.date && r.date.startsWith(ymIso)) {
            monthRawSum += Number(r.amount || 0);
          }
        });

        // Use backend revenueTrends if populated, otherwise aggregate from rawRecords
        let monthAmount = trendMap[monthKeyFull] ?? trendMap[mName] ?? monthRawSum;
        if (i === 0 && stats.dailyCollections > 0 && monthAmount < stats.dailyCollections) {
          monthAmount = Math.max(monthAmount, stats.dailyCollections);
        }

        months.push({
          dateKey: ymIso,
          axisLabel: `${mName} ${String(yNum).substring(2)}`,
          fullDate: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
          collection: Number(monthAmount.toFixed(2))
        });
      }
      return months;
    }

    return [];
  }, [timeframe, rawRecords, stats.dailyCollections, stats.revenueTrends]);

  // Aggregate metrics for currently viewed timeframe
  const timeframeSummary = useMemo(() => {
    if (!chartData.length) return { total: 0, avg: 0, peak: 0, peakLabel: "-" };
    const total = chartData.reduce((sum, item) => sum + (item.collection || 0), 0);
    const avg = total / chartData.length;
    let peak = 0;
    let peakLabel = "-";
    chartData.forEach(item => {
      if (item.collection > peak) {
        peak = item.collection;
        peakLabel = item.axisLabel || item.dateKey;
      }
    });
    return { total, avg, peak, peakLabel };
  }, [chartData]);

  // Custom Chart Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-xl shadow-xl border border-slate-700/50 text-xs min-w-[160px]">
          <p className="text-[11px] font-semibold text-slate-300 mb-1 border-b border-slate-700/70 pb-1 flex items-center gap-1.5">
            <Calendar size={12} className="text-blue-400" />
            {data.fullDate || data.axisLabel}
          </p>
          <div className="flex items-baseline justify-between gap-3 mt-1.5">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Collection:</span>
            <span className="font-mono font-black text-sm text-emerald-400">
              Rs {(data.collection || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  const dailyCollections = stats.dailyCollections || 0;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-[#F8FAFC]/50 p-6">
      {/* Header */}
      <div>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Billing & Financial Analytics</h1>
        <p className="text-xs text-slate-500 mt-1">Monitor daily collections, outpatient, inpatient, and pharmacy revenue performance.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-emerald-500 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Daily Collections</div>
              <div className="text-2xl font-black text-slate-800">
                Rs {dailyCollections.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><DollarSign size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
            <ArrowUpRight size={13} /> Current Day Overall Total
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-blue-600 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Outpatient Billings</div>
              <div className="text-2xl font-black text-slate-800">
                Rs {(stats.outpatientTotalBilling ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><UserCheck size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-blue-600 flex items-center gap-1">
            <ArrowUpRight size={13} /> Today: Consult + Lab + Extra
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-purple-600 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Inpatient Collection</div>
              <div className="text-2xl font-black text-slate-800">
                Rs {(stats.inpatientTodayBilling ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Building size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-purple-600 flex items-center gap-1">
            <ArrowUpRight size={13} /> Today: Room + Nursing Collections
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-[#061E8A] transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Pharmacy Billings</div>
              <div className="text-2xl font-black text-slate-800">
                Rs {(stats.pharmacyTodayRevenue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-blue-50 text-[#061E8A] rounded-lg"><Pill size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
            <ArrowUpRight size={13} /> Today's Pharmacy Revenue
          </div>
        </div>
      </div>

      {/* Collection Trends Interactive Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80 flex flex-col transition-all">
        {/* Chart Header & Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-blue-50 text-[#061E8A] rounded-lg">
                <BarChart3 size={18} />
              </span>
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">Collections & Revenue Trends</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {timeframe === "7 Days" && "Daily collections tracking over the past 7 days"}
                  {timeframe === "1 Month" && "Daily collection tracking over the past 30 days (1 Month)"}
                  {timeframe === "12 Months" && "Monthly collection performance across the past 12 Months"}
                </p>
              </div>
            </div>
          </div>

          {/* Timeframe Selector Pills */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70">
            {["7 Days", "1 Month", "12 Months"].map((tf) => {
              const active = timeframe === tf;
              return (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-[#061E8A] text-white shadow-sm shadow-[#061E8A]/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>
        </div>

        {/* Timeframe Summary Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-5">
          <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Total {timeframe} Collection
            </span>
            <span className="text-lg font-black text-slate-800">
              Rs {timeframeSummary.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Average {timeframe === "12 Months" ? "Monthly" : "Daily"} Collection
            </span>
            <span className="text-lg font-black text-[#061E8A]">
              Rs {timeframeSummary.avg.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Peak Collection ({timeframeSummary.peakLabel})
            </span>
            <span className="text-lg font-black text-emerald-600">
              Rs {timeframeSummary.peak.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Graph Render Area */}
        <div className="h-[380px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 15, right: 30, left: 15, bottom: 15 }}>
              <defs>
                <linearGradient id="collectionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#061E8A" stopOpacity={0.28} />
                  <stop offset="50%" stopColor="#061E8A" stopOpacity={0.08} />
                  <stop offset="95%" stopColor="#061E8A" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" opacity={0.6} />
              <XAxis
                dataKey="axisLabel"
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                dy={10}
                height={45}
                interval={timeframe === "7 Days" ? 0 : timeframe === "1 Month" ? "preserveStartEnd" : 0}
                minTickGap={28}
              />
              <YAxis
                width={72}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                tickFormatter={(val) => {
                  if (val >= 1000000) return `Rs ${(val / 1000000).toFixed(1)}M`;
                  if (val >= 1000) return `Rs ${(val / 1000).toFixed(0)}k`;
                  return `Rs ${val}`;
                }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="collection"
                stroke="#061E8A"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#collectionGradient)"
                activeDot={{ r: 6, fill: "#061E8A", stroke: "#FFFFFF", strokeWidth: 2 }}
                dot={timeframe === "7 Days" ? { r: 4, fill: "#061E8A", stroke: "#FFFFFF", strokeWidth: 1.5 } : false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
