import React, { useState, useEffect } from "react";
import {
  DollarSign, ShieldCheck, FileText, TrendingUp, Search, Receipt,
  CheckCircle, AlertCircle, Clock, ChevronLeft, ChevronRight, Edit,
  FileDown, Percent, Shield, Plus, X, ArrowUpRight, ArrowDownRight,
  Filter, Bell, Printer, User, Pill, UserCheck, Stethoscope, Building
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import customSwal from "../../../utils/customSwal.js";
import {
  getBillingDashboardStats,
  getBillingInvoices,
  getBillingTransactions,
  lockInvoice,
  processPayment,
  processRefund
} from "../../../services/adminService";
import AdminConfirmModal from "../components/AdminConfirmModal";

export default function BillingAnalytics() {
  // --- State ---
  const [invoices, setInvoices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [alerts, setAlerts] = useState([]);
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
  const [loading, setLoading] = useState(true);

  // Filters
  const [invSearch, setInvSearch] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState("All");
  const [txnSearch, setTxnSearch] = useState("");

  // Modals & UI State
  const [activeModal, setActiveModal] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const [lockInvoiceTarget, setLockInvoiceTarget] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [dashRes, invRes, txnRes] = await Promise.all([
        getBillingDashboardStats().catch(() => ({ data: {} })),
        getBillingInvoices({ page: 0, size: 50 }).catch(() => ({ data: { content: [] } })),
        getBillingTransactions(0, 50).catch(() => ({ data: { content: [] } }))
      ]);

      let pharmacyTodayRevenue = dashRes.data?.pharmacyTodayRevenue;
      let pharmacyTotalRevenue = dashRes.data?.pharmacyTotalRevenue;

      if (pharmacyTodayRevenue === undefined || pharmacyTodayRevenue === null) {
        try {
          const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
          const pharmRes = await fetch("/api/pharmacist/prescriptions/finished", {
            headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {}
          });
          if (pharmRes.ok) {
            const list = await pharmRes.json();
            if (Array.isArray(list)) {
              const now = new Date();
              const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
              const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

              const todayEntries = list.filter((p) => {
                const dateVal = p.dispensedAt || p.updatedAt || p.sentToPharmacyAt;
                if (!dateVal) return false;
                const d = new Date(dateVal);
                return d >= todayStart && d < todayEnd;
              });

              pharmacyTodayRevenue = todayEntries.reduce((sum, p) => sum + Number(p.billedAmount || 0), 0);
              pharmacyTotalRevenue = list.reduce((sum, p) => sum + Number(p.billedAmount || 0), 0);
            }
          }
        } catch (e) {
          pharmacyTodayRevenue = 0;
          pharmacyTotalRevenue = 0;
        }
      }

      // Outpatient Billings: Today's Consultation + Lab + Extra Services from Receptionist
      let outpatientBilling = dashRes.data?.outpatientTotalBilling;
      let consultBilling = dashRes.data?.outpatientConsultationBilling;
      let labBilling = dashRes.data?.outpatientLabBilling;
      let extraBilling = dashRes.data?.outpatientExtraServicesBilling;

      if (outpatientBilling === undefined || outpatientBilling === null) {
        try {
          const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
          const authH = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

          const [consultRes, labRes, labPayRes, extraRes] = await Promise.all([
            fetch("/api/receptionist/consultation-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
            fetch("/api/receptionist/lab-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
            fetch("/api/receptionist/lab-test-payments", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []),
            fetch("/api/receptionist/nurse-service-payments", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => [])
          ]);

          const now = new Date();
          const todayYear = now.getFullYear();
          const todayMonth = String(now.getMonth() + 1).padStart(2, "0");
          const todayDay = String(now.getDate()).padStart(2, "0");
          const todayDateStr = `${todayYear}-${todayMonth}-${todayDay}`;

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

          consultBilling = cSum;
          labBilling = lSum;
          extraBilling = eSum;
          outpatientBilling = cSum + lSum + eSum;
        } catch (e) {
          outpatientBilling = 0;
        }
      }

      // Inpatient Billings: Receptionist Inpatient Collections
      let inpatientBilling = dashRes.data?.inpatientTotalBilling ?? dashRes.data?.inpatientTodayBilling;

      if (inpatientBilling === undefined || inpatientBilling === null) {
        try {
          const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
          const authH = session?.token ? { Authorization: `Bearer ${session.token}` } : {};

          const inpatRes = await fetch("/api/receptionist/inpatient-billing", { headers: authH }).then(r => r.ok ? r.json() : []).catch(() => []);
          const inpatList = Array.isArray(inpatRes) ? inpatRes : [];
          const inpatPaid = inpatList.filter(item => (item.status || "").toLowerCase() === "paid" || (item.status || "").toLowerCase() === "completed");
          inpatientBilling = inpatPaid.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);
        } catch (e) {
          inpatientBilling = 0;
        }
      }

      setStats({
        dailyCollections: dashRes.data?.dailyCollections || 0,
        outstandingInvoicesCount: dashRes.data?.outstandingInvoicesCount || 0,
        revenueTrends: dashRes.data?.revenueTrends || [],
        pharmacyTodayRevenue: Number(pharmacyTodayRevenue || 0),
        pharmacyTotalRevenue: Number(pharmacyTotalRevenue || 0),
        outpatientTotalBilling: Number(outpatientBilling || 0),
        outpatientConsultationBilling: Number(consultBilling || 0),
        outpatientLabBilling: Number(labBilling || 0),
        outpatientExtraServicesBilling: Number(extraBilling || 0),
        inpatientTotalBilling: Number(inpatientBilling || 0),
        inpatientTodayBilling: Number(dashRes.data?.inpatientTodayBilling || inpatientBilling || 0)
      });

      setInvoices(invRes.data?.content || []);
      setTransactions(txnRes.data?.content || []);
    } catch (error) {
      customSwal.error("Failed to load billing data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Derived KPIs
  const dailyCollections = stats.dailyCollections || 0;
  const outstandingInvoices = invoices.filter(i => i.status === 'Pending' || i.status === 'Overdue');
  const outstandingCount = stats.outstandingInvoicesCount || outstandingInvoices.length;
  const overdueCount = invoices.filter(i => i.status === 'Overdue').length;
  const refundsProcessed = transactions.filter(t => t.type === 'REFUND' || t.type === 'Refund').length;

  // --- Handlers ---
  const openInvoiceDrawer = (inv) => {
    setSelectedInvoice(inv);
    setActiveModal('invoiceDetail');
  };

  const handleCreateInvoiceSubmit = (e) => {
    e.preventDefault();
    customSwal.success("New invoice created successfully!");
    setActiveModal(null);
  };

  const handleUpdateInvoice = (e) => {
    e.preventDefault();
    customSwal.success("Invoice adjustments saved.");
  };

  const handleLockInvoice = () => {
    if (selectedInvoice) {
      setLockInvoiceTarget(selectedInvoice);
    }
  };

  const executeLockInvoice = async () => {
    if (!lockInvoiceTarget) return;
    const invoiceId = lockInvoiceTarget.id;
    setLockInvoiceTarget(null);

    try {
      await lockInvoice(invoiceId);
      customSwal.success(`Invoice ${selectedInvoice?.invoiceNumber || invoiceId} locked.`);
      loadData();
    } catch (e) {
      customSwal.error("Failed to lock invoice.");
    }
  };

  const handleProcessPaymentSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const invoiceId = selectedInvoice?.id;
    if (!invoiceId) return;

    try {
      await processPayment(invoiceId, {
        amount: parseFloat(form.get("amount")),
        method: form.get("method"),
        notes: form.get("notes")
      });
      customSwal.success("Payment recorded successfully!");
      setActiveModal(null);
      loadData();
    } catch (err) {
      customSwal.error("Failed to record payment.");
    }
  };

  const handleProcessRefundSubmit = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const invoiceId = selectedInvoice?.id;
    if (!invoiceId) return;

    try {
      await processRefund(invoiceId, {
        amount: parseFloat(form.get("amount")),
        method: form.get("method")
      }, form.get("reason"));
      customSwal.success("Refund processed successfully!");
      setActiveModal(null);
      loadData();
    } catch (err) {
      customSwal.error("Failed to process refund.");
    }
  };

  // Filtered Lists
  const filteredInvoices = invoices.filter(inv => {
    const matchesStatus = invStatusFilter === "All" || inv.status === invStatusFilter;
    const search = invSearch.toLowerCase();
    const matchesSearch = !invSearch ||
      (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(search)) ||
      (inv.patientName && inv.patientName.toLowerCase().includes(search)) ||
      (inv.patientId && inv.patientId.toLowerCase().includes(search)) ||
      (inv.items && inv.items.some(i => 
        (i.itemName && i.itemName.toLowerCase().includes(search)) ||
        (i.category && i.category.toLowerCase().includes(search))
      ));
    return matchesStatus && matchesSearch;
  });

  const filteredTxns = transactions.filter(t => {
    if (!txnSearch) return true;
    const term = txnSearch.toLowerCase();
    const tId = String(t.transactionId || "").toLowerCase();
    const pName = String(t.patientName || t.paymentName || t.payer || "").toLowerCase();
    const tType = String(t.type || "").toLowerCase();
    return tId.includes(term) || pName.includes(term) || tType.includes(term);
  });
  const filteredTransactions = filteredTxns;

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-[#F8FAFC]/50 p-2 print:bg-white print:p-0">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl shadow-xs border border-slate-200/80 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Billing & Financial Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">Monitor collections, invoices, insurance payments, refunds, and revenue performance.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveModal('createInvoice')}
            className="flex items-center gap-2 px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white rounded-xl text-xs font-bold shadow-md shadow-[#061E8A]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus size={15} /> Create Invoice
          </button>
          <button
            onClick={() => { setTxnSearch('Refund'); document.getElementById('transactions-section')?.scrollIntoView({ behavior: 'smooth' }) }}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
          >
            <FileDown size={15} /> Process Refund
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-emerald-500 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Daily Collections</div>
              <div className="text-2xl font-black text-slate-800">${dailyCollections.toLocaleString()}</div>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><DollarSign size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-emerald-600 flex items-center gap-1"><ArrowUpRight size={13} /> +12% from yesterday</div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-blue-600 transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Outpatient Billings (Today)</div>
              <div className="text-2xl font-black text-slate-800">
                ${(stats.outpatientTotalBilling ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Inpatient Collections</div>
              <div className="text-2xl font-black text-slate-800">
                ${(stats.inpatientTotalBilling ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Building size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-purple-600 flex items-center gap-1"><ArrowUpRight size={13} /> Room + Nursing Collections</div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-slate-200/80 border-l-4 border-l-[#061E8A] transition-all">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mb-1">Pharmacy Billings</div>
              <div className="text-2xl font-black text-slate-800">
                ${(stats.pharmacyTodayRevenue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-2 bg-blue-50 text-[#061E8A] rounded-lg"><Pill size={20} /></div>
          </div>
          <div className="mt-3 text-[11px] font-semibold text-emerald-600 flex items-center gap-1"><ArrowUpRight size={13} /> Today's revenue</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 print:hidden">
        {/* Revenue Trends Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl p-5 shadow-xs border border-slate-200/80 flex flex-col">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Monthly Revenue Trends</h3>
              <p className="text-[11px] text-slate-500">Analytics for the past 6 months</p>
            </div>
            <select className="text-xs font-semibold border border-slate-200 rounded-xl bg-slate-50 px-3 py-1.5 text-slate-700 outline-none focus:border-[#061E8A] focus:bg-white cursor-pointer">
              <option>Last 6 Months</option>
              <option>Last 12 Months</option>
              <option>Past 2 Years</option>
            </select>
          </div>
          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.revenueTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#061E8A" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#061E8A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={(val) => `$${val / 1000}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)', fontSize: '12px' }}
                  formatter={(value) => [`$${value.toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="#061E8A" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Billing Alerts Panel */}
        <div className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/80 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Bell size={16} className="text-[#061E8A]" /> Billing Alerts</h3>
            <span className="bg-red-50 text-red-600 border border-red-100 text-[10px] font-bold px-2 py-0.5 rounded-full">{alerts.length} New</span>
          </div>
          <div className="space-y-3 overflow-y-auto pr-1 custom-scrollbar flex-1 max-h-[260px]">
            {alerts.map(alert => (
              <div key={alert.id} className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-blue-100 transition-colors">
                <div className="flex items-start gap-2.5">
                  <div className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${alert.type === 'Overdue' ? 'bg-red-500' : alert.type === 'Confirmation' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
                  <div>
                    <p className="text-xs text-slate-800 font-semibold leading-snug">{alert.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1"><Clock size={11} /> {alert.time}</p>
                  </div>
                </div>
              </div>
            ))}
            {alerts.length === 0 && (
              <div className="text-center py-10 text-slate-400 text-xs font-medium">
                No active billing alerts
              </div>
            )}
          </div>
          <button className="w-full mt-3 py-2 text-xs text-[#061E8A] font-bold hover:bg-blue-50 rounded-xl transition-colors cursor-pointer">View All Notifications</button>
        </div>
      </div>

      {/* Invoice Work Queue */}
      <div id="invoices-section" className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden print:hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-sm text-slate-800">Invoice Work Queue</h3>
            <p className="text-xs text-slate-500 mt-0.5">Manage patient bills, apply insurance, and process payments.</p>
          </div>
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative w-full md:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Search invoices..."
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:border-[#061E8A] focus:bg-white text-slate-700 outline-none h-[36px]"
              />
            </div>
            <select
              value={invStatusFilter}
              onChange={(e) => setInvStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold focus:border-[#061E8A] focus:bg-white text-slate-700 outline-none h-[36px] cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending / Unpaid</option>
              <option value="Locked">Locked</option>
              <option value="Overdue">Overdue</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3.5">Invoice ID</th>
                <th className="px-5 py-3.5">Patient Details</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Net / Due</th>
                <th className="px-5 py-3.5">Insurance</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.map(inv => (
                <tr key={inv.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="px-5 py-3.5 font-mono font-bold text-[#061E8A]">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-800">{inv.patientName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{inv.patientId}</div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 font-medium">{inv.items?.[0]?.itemName || "General Service"}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-800">${(inv.netAmount || 0).toFixed(2)}</div>
                    <div className="text-[11px] text-rose-600 font-bold">Due: ${(inv.balanceDue || 0).toFixed(2)}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${inv.insuranceEligibleStatus === 'Eligible' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                      inv.insuranceEligibleStatus === 'Not Eligible' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                      {inv.insuranceEligibleStatus || "None"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex w-fit items-center gap-1.5 ${inv.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      inv.status === 'Overdue' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                        inv.status === 'Locked' ? 'bg-blue-50 text-[#061E8A] border border-blue-100' : 'bg-slate-100 text-slate-700'
                      }`}>
                      {inv.status === 'Overdue' ? <AlertCircle size={11} /> : inv.status === 'Locked' ? <ShieldCheck size={11} /> : inv.status === 'Paid' ? <CheckCircle size={11} /> : <Clock size={11} />}
                      {inv.status}
                    </span>
                    {inv.overdueDays > 0 && <div className="text-[10px] text-rose-500 mt-1 font-bold">{inv.overdueDays} days late</div>}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => openInvoiceDrawer(inv)}
                      className="px-3 py-1.5 bg-blue-50 text-[#061E8A] hover:bg-[#061E8A] hover:text-white font-bold rounded-lg transition-all shadow-xs text-xs cursor-pointer"
                    >
                      Review Bill
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-10 text-center text-slate-400 bg-slate-50/50">
                    <FileText className="mx-auto text-slate-300 mb-2" size={28} />
                    <p className="text-xs font-bold text-slate-700">No invoices found</p>
                    <p className="text-[11px]">Try adjusting your filters or search term.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center text-xs text-slate-500 font-medium">
          <span>Showing {filteredInvoices.length} entries</span>
          <div className="flex gap-1.5">
            <button className="px-3 py-1 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-50">Previous</button>
            <button className="px-3 py-1 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div id="transactions-section" className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden print:hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
          <h3 className="font-bold text-sm text-slate-800">Recent Transactions</h3>
          <div className="relative w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search payments, refunds..."
              value={txnSearch}
              onChange={(e) => setTxnSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:border-[#061E8A] focus:bg-white text-slate-700 outline-none h-[36px]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3.5">Transaction ID</th>
                <th className="px-5 py-3.5">Payer / Payee</th>
                <th className="px-5 py-3.5">Service Details</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Method & Type</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTxns.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-800">{t.transactionId}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-800">{t.paymentName || "Unknown"}</td>
                  <td className="px-5 py-3.5 text-slate-600 font-medium">{t.serviceDescription || "N/A"}</td>
                  <td className="px-5 py-3.5 font-black text-slate-800">${(t.amount || 0).toFixed(2)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-col gap-1 items-start">
                      <span className="text-slate-700 font-semibold text-[11px]">{t.method}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${t.type === 'Refund' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                        {t.type}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 font-medium">{new Date(t.transactionDate).toLocaleString()}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => { setSelectedTxn(t); setActiveModal('receipt') }}
                      className="p-1.5 text-[#061E8A] hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer"
                      title="View Receipt"
                    >
                      <Receipt size={17} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTxns.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-8 text-center text-slate-400 text-xs font-medium">No transactions match your search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODALS & DRAWERS --- */}

      {/* CREATE INVOICE MODAL */}
      {activeModal === 'createInvoice' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl border border-slate-100 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-[#061E8A] text-white rounded-t-2xl">
              <h2 className="text-sm font-bold flex items-center gap-2"><FileText size={16} /> Create New Invoice</h2>
              <button onClick={() => setActiveModal(null)} className="text-white/70 hover:text-white p-1 rounded-lg transition cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 overflow-y-auto custom-scrollbar flex-1">
              <form id="create-invoice-form" onSubmit={handleCreateInvoiceSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Patient Name <span className="text-red-500">*</span></label>
                    <input required type="text" placeholder="e.g. Emily Davis" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Patient ID <span className="text-red-500">*</span></label>
                    <input required type="text" placeholder="e.g. PT-105" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Service Type <span className="text-red-500">*</span></label>
                  <select className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer">
                    <option>Consultation</option>
                    <option>Surgery</option>
                    <option>Laboratory/Diagnostics</option>
                    <option>Pharmacy</option>
                  </select>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 font-bold text-xs text-slate-700 border-b border-slate-200">Charge Items</div>
                  <div className="p-3.5 space-y-3">
                    <div className="flex gap-2.5 items-center">
                      <input required type="text" placeholder="Item description" className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[36px]" />
                      <input required type="number" placeholder="Qty" defaultValue="1" className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[36px]" />
                      <input required type="number" placeholder="Unit Price $" className="w-32 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[36px]" />
                      <button type="button" className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"><X size={16} /></button>
                    </div>
                    <button type="button" className="text-xs font-bold text-[#061E8A] flex items-center gap-1 hover:underline cursor-pointer"><Plus size={14} /> Add Item</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Due Date <span className="text-red-500">*</span></label>
                    <input required type="date" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px]" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Initial Status <span className="text-red-500">*</span></label>
                    <select className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer">
                      <option>Pending</option>
                      <option>Paid</option>
                    </select>
                  </div>
                </div>
              </form>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl flex justify-end gap-3">
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">Cancel</button>
              <button form="create-invoice-form" type="submit" className="px-5 py-2 text-xs font-bold text-white bg-[#061E8A] hover:bg-[#04155f] rounded-xl shadow-md shadow-[#061E8A]/15 transition-all cursor-pointer">Save Invoice</button>
            </div>
          </div>
        </div>
      )}

      {/* INVOICE DETAIL / REVIEW DRAWER */}
      {activeModal === 'invoiceDetail' && selectedInvoice && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-slate-900/40 backdrop-blur-xs print:hidden">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-200 border-l border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-[#061E8A] text-white">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">Invoice Details</h2>
                <p className="text-[11px] text-blue-200 font-mono mt-0.5">{selectedInvoice.invoiceNumber}</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-white/80 hover:text-white p-1.5 bg-white/10 rounded-full cursor-pointer"><X size={18} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-4">
              {/* Header Badges */}
              <div className="flex flex-wrap gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${selectedInvoice.status === 'Locked' ? 'bg-blue-50 text-[#061E8A] border border-blue-100' : selectedInvoice.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : selectedInvoice.status === 'Overdue' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-slate-100 text-slate-700'}`}>
                  Status: {selectedInvoice.status}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-[#061E8A] border border-blue-100">
                  Ins: {selectedInvoice.insuranceEligibleStatus || "None"}
                </span>
              </div>

              {/* Patient Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-start gap-3.5">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-xs border border-slate-200 text-[#061E8A] shrink-0">
                  <User size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{selectedInvoice.patientName}</h3>
                  <p className="text-xs text-slate-500 font-mono">ID: {selectedInvoice.patientId}</p>
                  <p className="text-xs text-slate-600 mt-1"><span className="font-semibold">Service:</span> {selectedInvoice.items?.[0]?.itemName || "General Service"}</p>
                  <p className="text-xs text-slate-600"><span className="font-semibold">Due Date:</span> {selectedInvoice.dueDate} {selectedInvoice.overdueDays > 0 && <span className="text-rose-500 font-bold">({selectedInvoice.overdueDays} days late)</span>}</p>
                </div>
              </div>

              {selectedInvoice.status !== 'Locked' && selectedInvoice.status !== 'Paid' && (
                <form onSubmit={handleUpdateInvoice} className="p-4 border border-blue-200 bg-blue-50/40 rounded-xl space-y-3 shadow-inner">
                  <h4 className="font-bold text-xs text-[#061E8A] flex items-center gap-1.5 border-b border-blue-100 pb-2"><Edit size={14} /> Adjustments & Insurance Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Discount (%)</label>
                      <input type="number" defaultValue={0} max="100" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#061E8A]" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Waiver ($)</label>
                      <input type="number" defaultValue={0} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#061E8A]" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Waiver Reason (Required if waiver &gt; 0)</label>
                      <input type="text" placeholder="Authorized by..." className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#061E8A]" />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Insurance Eligibility</label>
                      <select defaultValue={selectedInvoice.insuranceEligibleStatus} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#061E8A] cursor-pointer">
                        <option value="Eligible">Eligible</option>
                        <option value="Not Eligible">Not Eligible</option>
                        <option value="Needs Review">Needs Review</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-right">
                    <button type="submit" className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold rounded-xl shadow-md shadow-[#061E8A]/15 transition-all cursor-pointer">Apply Changes</button>
                  </div>
                </form>
              )}

              {/* Financial Split Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <h4 className="font-bold text-slate-900 mb-3 text-xs uppercase tracking-wider">Financial Breakdown</h4>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                    <span className="text-slate-500">Gross Total</span>
                    <span className="font-mono font-semibold text-slate-800">${(selectedInvoice.totalAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 text-emerald-600 font-semibold">
                    <span>Discounts / Waivers</span>
                    <span className="font-mono">-${((selectedInvoice.discountAmount || 0) + (selectedInvoice.waiverAmount || 0)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-800">Net Amount</span>
                    <span className="font-mono font-bold text-slate-900">${(selectedInvoice.netAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 text-[#061E8A] bg-blue-50/50 p-2 rounded-lg">
                    <span className="font-bold">Insurance Coverage</span>
                    <span className="font-mono font-bold">${(selectedInvoice.insuranceCoveredAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-end pt-1">
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">Patient Payable (Due)</span>
                    <span className="font-mono font-black text-xl text-rose-600">${(selectedInvoice.balanceDue || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Actions Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-wrap gap-2.5 justify-end shrink-0">
              {selectedInvoice.status !== 'Locked' && selectedInvoice.status !== 'Paid' && (
                <button onClick={handleLockInvoice} className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl hover:bg-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer">
                  <ShieldCheck size={15} /> Confirm & Lock Bill
                </button>
              )}
              {selectedInvoice.status === 'Paid' && (
                <button onClick={() => { setActiveModal('refund') }} className="px-4 py-2 bg-white border border-slate-300 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-50 transition-colors flex items-center gap-1.5 cursor-pointer">
                  <FileDown size={15} /> Process Refund
                </button>
              )}
              {selectedInvoice.status !== 'Paid' && (
                <button onClick={() => { setActiveModal('payment') }} className="px-4 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-[#061E8A]/15 cursor-pointer">
                  Receive Payment
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RECEIVE PAYMENT MODAL */}
      {activeModal === 'payment' && selectedInvoice && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl border border-slate-100 p-5 animate-in zoom-in-95 duration-200">
            <h3 className="font-bold text-base mb-4 text-slate-800 flex items-center gap-2"><DollarSign size={18} className="text-emerald-600" /> Process Payment</h3>
            <div className="bg-blue-50/60 p-3 rounded-xl mb-4 text-center border border-blue-100">
              <p className="text-[10px] text-[#061E8A] font-bold uppercase tracking-wider">Amount Due</p>
              <p className="text-2xl font-black text-[#061E8A]">${(selectedInvoice.balanceDue || 0).toFixed(2)}</p>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                await processPayment(selectedInvoice.id, {
                  method: e.target.elements[0].value,
                  amount: e.target.elements[1].value,
                  paymentName: selectedInvoice.patientName,
                  serviceDescription: "Invoice Payment"
                });
                customSwal.success("Payment confirmed!");
                setActiveModal(null);
                loadData();
              } catch (err) {
                customSwal.error("Failed to process payment.");
              }
            }} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Payment Method <span className="text-red-500">*</span></label>
                <select required name="method" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer">
                  <option>Cash</option>
                  <option>Direct Transfer / Card</option>
                  <option>Insurance Co-pay</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Amount Receiving ($) <span className="text-red-500">*</span></label>
                <input required type="number" defaultValue={(selectedInvoice.balanceDue || 0)} max={(selectedInvoice.balanceDue || 0)} step="0.01" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-[#061E8A] focus:bg-white transition-all text-slate-700 font-mono h-[38px]" />
              </div>
              <div className="flex gap-2.5 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setActiveModal('invoiceDetail')} className="flex-1 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROCESS REFUND MODAL */}
      {activeModal === 'refund' && selectedInvoice && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl border border-slate-100 p-5 animate-in zoom-in-95 duration-200">
            <h3 className="font-bold text-base mb-2 text-rose-600 flex items-center gap-2"><FileDown size={18} /> Process Refund</h3>
            <p className="text-xs text-slate-500 mb-4">Processing refund for Invoice <strong>{selectedInvoice.invoiceNumber}</strong>. Total paid was ${(selectedInvoice.amountPaid || 0).toFixed(2)}.</p>
            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                await processRefund(selectedInvoice.id, {
                  method: e.target.elements[1].value,
                  amount: e.target.elements[0].value,
                  paymentName: selectedInvoice.patientName,
                  serviceDescription: "Invoice Refund"
                }, e.target.elements[2].value);
                customSwal.success("Refund processed.");
                setActiveModal(null);
                loadData();
              } catch (err) {
                customSwal.error("Failed to process refund.");
              }
            }} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Refund Amount ($) <span className="text-red-500">*</span></label>
                <input required name="amount" type="number" min="0.01" max={((selectedInvoice.amountPaid || 0) - (selectedInvoice.amountRefunded || 0))} step="0.01" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-rose-500 focus:bg-white transition-all text-slate-700 font-mono h-[38px]" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Refund Method <span className="text-red-500">*</span></label>
                <select required name="method" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-rose-500 focus:bg-white transition-all text-slate-700 h-[38px] cursor-pointer">
                  <option>Original Payment Method</option>
                  <option>Direct Transfer</option>
                  <option>Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Refund Reason <span className="text-red-500">*</span></label>
                <input required name="reason" type="text" placeholder="e.g. Cancelled service, overpayment" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-rose-500 focus:bg-white transition-all text-slate-700 h-[38px]" />
              </div>
              <div className="flex gap-2.5 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setActiveModal('invoiceDetail')} className="flex-1 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer">Confirm Refund</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECEIPT VIEW MODAL */}
      {activeModal === 'receipt' && selectedTxn && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-slate-100">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">Transaction Receipt</h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer"><X size={18} /></button>
            </div>

            {/* Printable Area */}
            <div className="p-6 bg-white text-slate-900" id="printable-receipt">
              <div className="text-center mb-5 pb-4 border-b border-slate-200 border-dashed">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-50 text-[#061E8A] mb-2 shadow-xs border border-blue-100">
                  <ShieldCheck size={20} />
                </div>
                <h2 className="text-base font-black uppercase tracking-wider text-slate-900">Healing Nest Hospital</h2>
                <p className="text-[11px] text-slate-500">123 Health Ave, Medical District • Contact: 555-0199</p>
              </div>

              <div className="flex justify-between items-end mb-5">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">{selectedTxn.type} RECEIPT</p>
                  <p className="text-sm font-bold font-mono text-slate-800">{selectedTxn.transactionId}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Date & Time</p>
                  <p className="text-xs font-semibold text-slate-600">{new Date(selectedTxn.transactionDate).toLocaleString()}</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 mb-5 border border-slate-100">
                <div className="grid grid-cols-2 gap-y-2.5 text-xs">
                  <div className="text-slate-500 font-medium">Invoice Ref:</div>
                  <div className="font-bold font-mono text-right text-slate-900">INV-{selectedTxn.invoiceId}</div>

                  <div className="text-slate-500 font-medium">Received From:</div>
                  <div className="font-bold text-right text-slate-900">{selectedTxn.paymentName || "Unknown"}</div>

                  <div className="text-slate-500 font-medium">Service:</div>
                  <div className="font-bold text-right text-slate-900">{selectedTxn.serviceDescription || "N/A"}</div>

                  <div className="text-slate-500 font-medium">Payment Method:</div>
                  <div className="font-bold text-right text-slate-900">{selectedTxn.method}</div>

                  {selectedTxn.type === 'Refund' && (
                    <>
                      <div className="text-rose-500 font-medium">Refund Reason:</div>
                      <div className="font-bold text-right text-rose-600">{selectedTxn.refundReason}</div>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center py-3 border-t border-b border-slate-200">
                <span className="font-bold text-xs uppercase tracking-wider text-slate-600">Total {selectedTxn.type}</span>
                <span className="font-black text-xl font-mono text-[#061E8A]">${(selectedTxn.amount || 0).toFixed(2)}</span>
              </div>

              <div className="text-center mt-5">
                <p className="text-[11px] text-slate-400 font-medium">Thank you for trusting Healing Nest Hospital.</p>
                <p className="text-[10px] text-slate-400 mt-0.5">This is a system generated receipt.</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex gap-2.5">
              <button onClick={handlePrintReceipt} className="flex-1 py-2 bg-[#061E8A] hover:bg-[#04155f] text-white font-bold text-xs rounded-xl shadow-md shadow-[#061E8A]/15 transition-all flex items-center justify-center gap-1.5 cursor-pointer">
                <Printer size={15} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOCK INVOICE CONFIRMATION MODAL */}
      <AdminConfirmModal
        open={!!lockInvoiceTarget}
        title={`Lock Invoice: ${lockInvoiceTarget?.invoiceNumber}`}
        message="Are you sure you want to lock this invoice? Further changes will require authorization."
        confirmText="Confirm & Lock"
        cancelText="Cancel"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f] focus:ring-blue-500/20"
        iconType="warning"
        onConfirm={executeLockInvoice}
        onCancel={() => setLockInvoiceTarget(null)}
      />
    </div>
  );
}
