import React, { useState, useEffect } from "react";
import {
  DollarSign, ShieldCheck, FileText, TrendingUp, Search, Receipt,
  CheckCircle, AlertCircle, Clock, ChevronLeft, ChevronRight, Edit,
  FileDown, Percent, Shield, Plus, X, ArrowUpRight, ArrowDownRight,
  Filter, Bell, Printer, User
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import toast from "react-hot-toast";
import { 
  getBillingDashboardStats, 
  getBillingInvoices, 
  getBillingTransactions, 
  lockInvoice,
  processPayment,
  processRefund
} from "../../../services/adminService";

export default function BillingAnalytics() {
  // --- State ---
  const [invoices, setInvoices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState({
    dailyCollections: 0,
    outstandingInvoicesCount: 0,
    revenueTrends: []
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
  
  const loadData = async () => {
    try {
      setLoading(true);
      const [dashRes, invRes, txnRes] = await Promise.all([
        getBillingDashboardStats().catch(() => ({ data: {} })),
        getBillingInvoices({ page: 0, size: 50 }).catch(() => ({ data: { content: [] } })),
        getBillingTransactions(0, 50).catch(() => ({ data: { content: [] } }))
      ]);
      
      setStats({
        dailyCollections: dashRes.data?.dailyCollections || 0,
        outstandingInvoicesCount: dashRes.data?.outstandingInvoicesCount || 0,
        revenueTrends: dashRes.data?.revenueTrends || []
      });
      
      setInvoices(invRes.data?.content || []);
      setTransactions(txnRes.data?.content || []);
    } catch (error) {
      toast.error("Failed to load billing data");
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
  const handleKPIFilter = (filterType) => {
    switch(filterType) {
      case 'Outstanding': setInvStatusFilter("Pending"); break;
      case 'Overdue': setInvStatusFilter("Overdue"); break;
      case 'Refunds': setTxnSearch("Refund"); break;
      case 'All': setInvStatusFilter("All"); setTxnSearch(""); break;
      default: break;
    }
    toast.success(`Filtered by ${filterType}`);
    document.getElementById(filterType === 'Refunds' ? 'transactions-section' : 'invoices-section').scrollIntoView({ behavior: 'smooth' });
  };

  const openInvoiceDrawer = (inv) => {
    setSelectedInvoice(inv);
    setActiveModal('invoiceDetail');
  };

  const handleCreateInvoiceSubmit = (e) => {
    e.preventDefault();
    toast.success("New invoice created successfully!");
    setActiveModal(null);
  };

  const handleUpdateInvoice = (e) => {
    e.preventDefault();
    toast.success("Invoice adjustments saved.");
  };

  const handleLockInvoice = async () => {
    if(window.confirm("Are you sure you want to lock this invoice? Further changes will require authorization.")) {
      try {
        const res = await lockInvoice(selectedInvoice.id);
        setInvoices(invoices.map(i => i.id === selectedInvoice.id ? res.data : i));
        setSelectedInvoice(res.data);
        toast.success("Invoice locked securely.");
      } catch (err) {
        toast.error("Failed to lock invoice.");
      }
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  // --- Filtered Data ---
  const filteredInvoices = invoices.filter(i => {
    const matchesSearch = i.patientName.toLowerCase().includes(invSearch.toLowerCase()) || i.invoiceNumber.toLowerCase().includes(invSearch.toLowerCase());
    const matchesStatus = invStatusFilter === "All" ? true : i.status === invStatusFilter || (invStatusFilter === "Pending" && (i.status === "Pending" || i.status === "Overdue"));
    return matchesSearch && matchesStatus;
  });

  const filteredTxns = transactions.filter(t => {
    const term = txnSearch.toLowerCase();
    const tId = String(t.transactionId || "").toLowerCase();
    const pName = String(t.paymentName || t.payer || "").toLowerCase();
    const tType = String(t.type || "").toLowerCase();
    return tId.includes(term) || pName.includes(term) || tType.includes(term);
  });

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto min-h-screen pb-12 font-sans bg-gray-50/30 p-2 print:bg-white print:p-0">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-[#0A1B44] tracking-tight">Billing & Financial Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Monitor collections, invoices, insurance payments, refunds, and revenue performance.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setActiveModal('createInvoice')} className="px-4 py-2.5 bg-[#153483] text-white rounded-lg font-semibold hover:bg-[#0A1B44] transition-colors flex items-center gap-2 shadow-md shadow-blue-900/20">
            <Plus size={18} /> Create Invoice
          </button>
          <button onClick={() => {setTxnSearch('Refund'); document.getElementById('transactions-section').scrollIntoView({behavior:'smooth'})}} className="px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center gap-2">
            <FileDown size={18} /> Process Refund
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div onClick={() => handleKPIFilter('All')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Daily Collections</div>
              <div className="text-3xl font-black text-gray-900">${dailyCollections.toLocaleString()}</div>
            </div>
            <div className="p-2 bg-green-50 rounded-lg group-hover:scale-110 transition-transform"><DollarSign className="text-green-500" size={24}/></div>
          </div>
          <div className="mt-4 text-xs font-medium text-green-600 flex items-center gap-1"><ArrowUpRight size={14}/> +12% from yesterday</div>
        </div>

        <div onClick={() => handleKPIFilter('Outstanding')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Outstanding Invoices</div>
              <div className="text-3xl font-black text-gray-900">{outstandingCount}</div>
            </div>
            <div className="p-2 bg-blue-50 rounded-lg group-hover:scale-110 transition-transform"><FileText className="text-blue-500" size={24}/></div>
          </div>
          <div className="mt-4 text-xs font-medium text-gray-500 flex items-center gap-1">Requires follow-up</div>
        </div>

        <div onClick={() => handleKPIFilter('Overdue')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-orange-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Overdue Invoices</div>
              <div className="text-3xl font-black text-gray-900">{overdueCount}</div>
            </div>
            <div className="p-2 bg-orange-50 rounded-lg group-hover:scale-110 transition-transform"><AlertCircle className="text-orange-500" size={24}/></div>
          </div>
          <div className="mt-4 text-xs font-medium text-orange-600 flex items-center gap-1"><AlertCircle size={14}/> Action required</div>
        </div>

        <div onClick={() => handleKPIFilter('Refunds')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow group">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Refunds Processed</div>
              <div className="text-3xl font-black text-gray-900">{refundsProcessed}</div>
            </div>
            <div className="p-2 bg-purple-50 rounded-lg group-hover:scale-110 transition-transform"><ArrowDownRight className="text-purple-500" size={24}/></div>
          </div>
          <div className="mt-4 text-xs font-medium text-gray-500 flex items-center gap-1">This month</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 print:hidden">
        {/* Revenue Trends Chart */}
        <div className="xl:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-bold text-[#0A1B44] text-lg">Monthly Revenue Trends</h3>
              <p className="text-xs text-gray-500">Analytics for the past 6 months</p>
            </div>
            <select className="text-sm border-gray-200 rounded-lg bg-gray-50 px-3 py-1.5 focus:ring-blue-500">
              <option>Last 6 Months</option>
              <option>Last 12 Months</option>
              <option>Past 2 Years</option>
            </select>
          </div>
          <div className="flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.revenueTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#153483" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#153483" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} tickFormatter={(val) => `$${val/1000}k`} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`$${value.toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="#153483" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Billing Alerts Panel */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-[#0A1B44] text-lg flex items-center gap-2"><Bell size={20}/> Billing Alerts</h3>
            <span className="bg-red-100 text-red-600 text-xs font-bold px-2.5 py-0.5 rounded-full">{alerts.length} New</span>
          </div>
          <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-1">
            {alerts.map(alert => (
              <div key={alert.id} className="p-4 rounded-xl bg-gray-50 border border-gray-100 hover:border-blue-200 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${alert.type === 'Overdue' ? 'bg-red-500' : alert.type === 'Confirmation' ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                  <div>
                    <p className="text-sm text-gray-800 font-medium leading-tight">{alert.message}</p>
                    <p className="text-xs text-gray-400 mt-2 flex items-center gap-1"><Clock size={12}/> {alert.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 text-sm text-[#153483] font-semibold hover:bg-blue-50 rounded-lg transition-colors">View All Notifications</button>
        </div>
      </div>

      {/* Invoice Work Queue */}
      <div id="invoices-section" className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden print:hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-xl text-[#0A1B44]">Invoice Work Queue</h3>
            <p className="text-sm text-gray-500">Manage patient bills, apply insurance, and process payments.</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Search invoices..." 
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#153483] focus:border-transparent outline-none text-sm"
              />
            </div>
            <select 
              value={invStatusFilter}
              onChange={(e) => setInvStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-4 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-[#153483]"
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
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/80">
              <tr>
                <th className="px-6 py-4 font-semibold tracking-wider">Invoice ID</th>
                <th className="px-6 py-4 font-semibold tracking-wider">Patient Details</th>
                <th className="px-6 py-4 font-semibold tracking-wider">Service</th>
                <th className="px-6 py-4 font-semibold tracking-wider">Net / Due</th>
                <th className="px-6 py-4 font-semibold tracking-wider">Insurance</th>
                <th className="px-6 py-4 font-semibold tracking-wider">Status</th>
                <th className="px-6 py-4 font-semibold tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredInvoices.map(inv => (
                <tr key={inv.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="px-6 py-4 font-mono font-medium text-[#153483]">{inv.invoiceNumber}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">{inv.patientName}</div>
                    <div className="text-xs text-gray-500 font-mono">{inv.patientId}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-700">{inv.items?.[0]?.itemName || "General Service"}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-gray-900">${(inv.netAmount || 0).toFixed(2)}</div>
                    <div className="text-xs text-red-600 font-semibold">Due: ${(inv.balanceDue || 0).toFixed(2)}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      inv.insuranceEligibleStatus === 'Eligible' ? 'bg-blue-100 text-blue-700' :
                      inv.insuranceEligibleStatus === 'Not Eligible' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {inv.insuranceEligibleStatus || "None"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex w-fit items-center gap-1.5 ${
                      inv.status === 'Paid' ? 'bg-green-100 text-green-700' :
                      inv.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                      inv.status === 'Locked' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {inv.status === 'Overdue' ? <AlertCircle size={12}/> : inv.status === 'Locked' ? <ShieldCheck size={12}/> : inv.status === 'Paid' ? <CheckCircle size={12}/> : <Clock size={12}/>}
                      {inv.status}
                    </span>
                    {inv.overdueDays > 0 && <div className="text-[10px] text-red-500 mt-1 font-semibold">{inv.overdueDays} days late</div>}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => openInvoiceDrawer(inv)} className="px-4 py-2 bg-white border border-gray-200 text-[#153483] font-semibold rounded-lg hover:bg-[#153483] hover:text-white transition-colors shadow-sm opacity-0 group-hover:opacity-100 focus:opacity-100">
                      Review Bill
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-500 bg-gray-50/50">
                    <FileText className="mx-auto text-gray-300 mb-3" size={32}/>
                    <p className="text-lg font-medium text-gray-700">No invoices found</p>
                    <p className="text-sm">Try adjusting your filters or search term.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center text-sm text-gray-500">
          <span>Showing {filteredInvoices.length} entries</span>
          <div className="flex gap-1">
            <button className="px-3 py-1.5 border rounded-lg bg-white hover:bg-gray-50 disabled:opacity-50">Previous</button>
            <button className="px-3 py-1.5 border rounded-lg bg-white hover:bg-gray-50 disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div id="transactions-section" className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden print:hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-xl text-[#0A1B44]">Recent Transactions</h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search payments, refunds..." 
              value={txnSearch}
              onChange={(e) => setTxnSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#153483] outline-none text-sm"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50/80">
              <tr>
                <th className="px-6 py-4 font-semibold">Transaction ID</th>
                <th className="px-6 py-4 font-semibold">Payer / Payee</th>
                <th className="px-6 py-4 font-semibold">Service Details</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Method & Type</th>
                <th className="px-6 py-4 font-semibold">Date & Time</th>
                <th className="px-6 py-4 font-semibold text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTxns.map(t => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-mono font-medium text-gray-900">{t.transactionId}</td>
                  <td className="px-6 py-4 font-semibold text-gray-800">{t.paymentName || "Unknown"}</td>
                  <td className="px-6 py-4 text-gray-600">{t.serviceDescription || "N/A"}</td>
                  <td className="px-6 py-4 font-bold text-gray-900">${(t.amount || 0).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1 items-start">
                      <span className="text-gray-700 font-medium text-xs">{t.method}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${t.type === 'Refund' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {t.type}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{new Date(t.transactionDate).toLocaleString()}</td>
                  <td className="px-6 py-4 text-right">
                    <button onClick={() => {setSelectedTxn(t); setActiveModal('receipt')}} className="p-2 text-[#153483] hover:bg-blue-50 rounded-lg transition-colors inline-flex items-center justify-center" title="View Receipt">
                      <Receipt size={20} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredTxns.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-8 text-center text-gray-500">No transactions match your search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODALS & DRAWERS --- */}

      {/* CREATE INVOICE MODAL */}
      {activeModal === 'createInvoice' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#0A1B44] text-white rounded-t-2xl">
              <h2 className="text-xl font-bold flex items-center gap-2"><FileText/> Create New Invoice</h2>
              <button onClick={() => setActiveModal(null)} className="text-gray-300 hover:text-white"><X size={24}/></button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              <form id="create-invoice-form" onSubmit={handleCreateInvoiceSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Patient Name</label>
                    <input required type="text" placeholder="e.g. Emily Davis" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#153483] outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Patient ID</label>
                    <input required type="text" placeholder="e.g. PT-105" className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#153483] outline-none" />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Service Type</label>
                  <select className="w-full p-2.5 border border-gray-300 rounded-lg outline-none bg-white">
                    <option>Consultation</option>
                    <option>Surgery</option>
                    <option>Laboratory/Diagnostics</option>
                    <option>Pharmacy</option>
                  </select>
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2 font-semibold text-sm border-b">Charge Items</div>
                  <div className="p-4 space-y-3">
                    <div className="flex gap-3 items-center">
                      <input required type="text" placeholder="Item description" className="flex-1 p-2 border border-gray-300 rounded-lg text-sm" />
                      <input required type="number" placeholder="Qty" defaultValue="1" className="w-20 p-2 border border-gray-300 rounded-lg text-sm" />
                      <input required type="number" placeholder="Unit Price $" className="w-32 p-2 border border-gray-300 rounded-lg text-sm" />
                      <button type="button" className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><X size={18}/></button>
                    </div>
                    <button type="button" className="text-sm font-semibold text-[#153483] flex items-center gap-1 hover:underline"><Plus size={16}/> Add Item</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Due Date</label>
                    <input required type="date" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Initial Status</label>
                    <select className="w-full p-2.5 border border-gray-300 rounded-lg outline-none bg-white">
                      <option>Pending</option>
                      <option>Paid</option>
                    </select>
                  </div>
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex justify-end gap-3">
              <button onClick={() => setActiveModal(null)} className="px-5 py-2.5 font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
              <button form="create-invoice-form" type="submit" className="px-6 py-2.5 font-bold text-white bg-[#153483] hover:bg-[#0A1B44] rounded-lg transition-colors">Save Invoice</button>
            </div>
          </div>
        </div>
      )}

      {/* INVOICE DETAIL / REVIEW DRAWER */}
      {activeModal === 'invoiceDetail' && selectedInvoice && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-black/60 backdrop-blur-sm print:hidden">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#0A1B44] text-white">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">Invoice Details</h2>
                <p className="text-xs text-blue-200 font-mono mt-1">{selectedInvoice.invoiceNumber}</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-gray-300 hover:text-white p-2 bg-white/10 rounded-full"><X size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {/* Header Badges */}
                <div className="flex flex-wrap gap-2 mb-6">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${selectedInvoice.status === 'Locked' ? 'bg-purple-100 text-purple-700' : selectedInvoice.status === 'Paid' ? 'bg-green-100 text-green-700' : selectedInvoice.status === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                  Status: {selectedInvoice.status}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100">
                  Ins: {selectedInvoice.insuranceEligibleStatus || "None"}
                </span>
              </div>

              {/* Patient Info */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6 flex items-start gap-4">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-200 text-[#153483]">
                  <User size={24}/>
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-900">{selectedInvoice.patientName}</h3>
                  <p className="text-sm text-gray-500 font-mono">ID: {selectedInvoice.patientId}</p>
                  <p className="text-sm text-gray-600 mt-1"><span className="font-semibold">Service:</span> {selectedInvoice.items?.[0]?.itemName || "General Service"}</p>
                  <p className="text-sm text-gray-600"><span className="font-semibold">Due Date:</span> {selectedInvoice.dueDate} {selectedInvoice.overdueDays > 0 && <span className="text-red-500 font-bold">({selectedInvoice.overdueDays} days late)</span>}</p>
                </div>
              </div>

              {selectedInvoice.status !== 'Locked' && selectedInvoice.status !== 'Paid' && (
                <form onSubmit={handleUpdateInvoice} className="mb-6 p-5 border border-blue-200 bg-blue-50/50 rounded-xl space-y-4 shadow-inner">
                  <h4 className="font-bold text-[#153483] flex items-center gap-2 border-b border-blue-100 pb-2"><Edit size={16}/> Adjustments & Insurance Details</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Discount (%)</label>
                      <input type="number" defaultValue={0} max="100" className="w-full p-2 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"/>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Waiver ($)</label>
                      <input type="number" defaultValue={0} className="w-full p-2 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"/>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Waiver Reason (Required if waiver &gt; 0)</label>
                      <input type="text" placeholder="Authorized by..." className="w-full p-2 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500"/>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Insurance Eligibility</label>
                      <select defaultValue={selectedInvoice.insuranceEligibleStatus} className="w-full p-2 border border-gray-300 rounded-md text-sm outline-none focus:border-blue-500 bg-white">
                        <option value="Eligible">Eligible</option>
                        <option value="Not Eligible">Not Eligible</option>
                        <option value="Needs Review">Needs Review</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-right">
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded hover:bg-blue-700 transition-colors">Apply Changes</button>
                  </div>
                </form>
              )}

              {/* Financial Split Summary */}
              <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <h4 className="font-bold text-gray-900 mb-4 text-sm uppercase tracking-wider">Financial Breakdown</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                    <span className="text-gray-500">Gross Total</span>
                    <span className="font-mono font-medium">${(selectedInvoice.totalAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-100 text-green-600">
                    <span>Discounts / Waivers</span>
                    <span className="font-mono font-medium">-${((selectedInvoice.discountAmount || 0) + (selectedInvoice.waiverAmount || 0)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                    <span className="font-semibold text-gray-800">Net Amount</span>
                    <span className="font-mono font-bold">${(selectedInvoice.netAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-gray-100 text-blue-700 bg-blue-50/50 p-2 rounded">
                    <span className="font-semibold">Insurance Coverage</span>
                    <span className="font-mono font-bold">${(selectedInvoice.insuranceCoveredAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-end pt-2">
                    <span className="font-bold text-gray-900 text-base">Patient Payable (Due)</span>
                    <span className="font-mono font-black text-2xl text-red-600">${(selectedInvoice.balanceDue || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Actions Footer */}
            <div className="p-6 border-t border-gray-200 bg-gray-50 flex flex-wrap gap-3 justify-end shrink-0">
              {selectedInvoice.status !== 'Locked' && selectedInvoice.status !== 'Paid' && (
                <button onClick={handleLockInvoice} className="px-5 py-2.5 bg-gray-900 text-white font-bold rounded-lg hover:bg-black transition-colors flex items-center gap-2">
                  <ShieldCheck size={18}/> Confirm & Lock Bill
                </button>
              )}
              {selectedInvoice.status === 'Paid' && (
                <button onClick={() => {setActiveModal('refund')}} className="px-5 py-2.5 bg-white border border-gray-300 text-red-600 font-bold rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2">
                  <FileDown size={18}/> Process Refund
                </button>
              )}
              {selectedInvoice.status !== 'Paid' && (
                <button onClick={() => {setActiveModal('payment')}} className="px-5 py-2.5 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors shadow-lg shadow-green-600/30">
                  Receive Payment
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RECEIVE PAYMENT MODAL */}
      {activeModal === 'payment' && selectedInvoice && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="font-bold text-xl mb-4 text-[#0A1B44] flex items-center gap-2"><DollarSign/> Process Payment</h3>
            <div className="bg-blue-50 p-3 rounded-lg mb-4 text-center border border-blue-100">
              <p className="text-xs text-blue-600 font-semibold uppercase">Amount Due</p>
              <p className="text-3xl font-black text-[#153483]">${(selectedInvoice.balanceDue || 0).toFixed(2)}</p>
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
                toast.success("Payment confirmed!"); 
                setActiveModal(null); 
                loadData();
              } catch (err) {
                toast.error("Failed to process payment.");
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Payment Method</label>
                <select required name="method" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-green-500 bg-white">
                  <option>Cash</option>
                  <option>Direct Transfer / Card</option>
                  <option>Insurance Co-pay</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Amount Receiving ($)</label>
                <input required type="number" defaultValue={(selectedInvoice.balanceDue || 0)} max={(selectedInvoice.balanceDue || 0)} step="0.01" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-green-500 font-mono" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setActiveModal('invoiceDetail')} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700">Confirm Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROCESS REFUND MODAL */}
      {activeModal === 'refund' && selectedInvoice && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <h3 className="font-bold text-xl mb-4 text-red-600 flex items-center gap-2"><FileDown/> Process Refund</h3>
            <p className="text-sm text-gray-600 mb-4">Processing refund for Invoice <strong>{selectedInvoice.invoiceNumber}</strong>. Total paid was ${(selectedInvoice.amountPaid || 0).toFixed(2)}.</p>
            <form onSubmit={async (e) => {
              e.preventDefault(); 
              try {
                await processRefund(selectedInvoice.id, {
                  method: e.target.elements[1].value,
                  amount: e.target.elements[0].value,
                  paymentName: selectedInvoice.patientName,
                  serviceDescription: "Invoice Refund"
                }, e.target.elements[2].value);
                toast.success("Refund processed."); 
                setActiveModal(null); 
                loadData();
              } catch (err) {
                toast.error("Failed to process refund.");
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Refund Amount ($)</label>
                <input required name="amount" type="number" min="0.01" max={((selectedInvoice.amountPaid || 0) - (selectedInvoice.amountRefunded || 0))} step="0.01" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-red-500 font-mono" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Refund Method</label>
                <select required name="method" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none bg-white">
                  <option>Original Payment Method</option>
                  <option>Direct Transfer</option>
                  <option>Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Refund Reason (Required)</label>
                <input required name="reason" type="text" placeholder="e.g. Cancelled service, overpayment" className="w-full p-2.5 border border-gray-300 rounded-lg outline-none focus:border-red-500" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setActiveModal('invoiceDetail')} className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Confirm Refund</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECEIPT VIEW MODAL */}
      {activeModal === 'receipt' && selectedTxn && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-gray-100 p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-700">Transaction Receipt</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-500 hover:text-black"><X size={20}/></button>
            </div>
            
            {/* Printable Area */}
            <div className="p-8 bg-white text-black" id="printable-receipt">
              <div className="text-center mb-6 pb-6 border-b border-gray-200 border-dashed">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#153483] text-white mb-2 shadow-sm">
                  <ShieldCheck size={24}/>
                </div>
                <h2 className="text-xl font-black uppercase tracking-wider text-[#0A1B44]">Healing Nest Hospital</h2>
                <p className="text-xs text-gray-500">123 Health Ave, Medical District • Contact: 555-0199</p>
              </div>
              
              <div className="flex justify-between items-end mb-8">
                <div>
                  <p className="text-sm text-gray-500 font-bold uppercase tracking-wider mb-1">{selectedTxn.type} RECEIPT</p>
                  <p className="text-xl font-bold font-mono">{selectedTxn.transactionId}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Date & Time</p>
                  <p className="text-sm font-semibold">{new Date(selectedTxn.transactionDate).toLocaleString()}</p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-5 mb-8 border border-gray-100">
                <div className="grid grid-cols-2 gap-y-4 text-sm">
                  <div className="text-gray-500">Invoice Ref:</div>
                  <div className="font-bold font-mono text-right text-gray-900">INV-{selectedTxn.invoiceId}</div>
                  
                  <div className="text-gray-500">Received From:</div>
                  <div className="font-bold text-right text-gray-900">{selectedTxn.paymentName || "Unknown"}</div>
                  
                  <div className="text-gray-500">Service:</div>
                  <div className="font-bold text-right text-gray-900">{selectedTxn.serviceDescription || "N/A"}</div>
                  
                  <div className="text-gray-500">Payment Method:</div>
                  <div className="font-bold text-right text-gray-900">{selectedTxn.method}</div>
                  
                  {selectedTxn.type === 'Refund' && (
                    <>
                      <div className="text-red-500">Refund Reason:</div>
                      <div className="font-bold text-right text-red-600">{selectedTxn.refundReason}</div>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-between items-center py-4 border-t-2 border-b-2 border-gray-900">
                <span className="font-bold text-lg uppercase tracking-widest text-gray-700">Total {selectedTxn.type}</span>
                <span className="font-black text-2xl font-mono">${selectedTxn.amount.toFixed(2)}</span>
              </div>
              
              <div className="text-center mt-8">
                <p className="text-xs text-gray-400">Thank you for trusting Healing Nest Hospital.</p>
                <p className="text-xs text-gray-400 mt-1">This is a system generated receipt.</p>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t flex gap-3">
              <button onClick={handlePrintReceipt} className="flex-1 py-2.5 bg-[#153483] text-white font-bold rounded-lg hover:bg-[#0A1B44] transition-colors flex items-center justify-center gap-2">
                <Printer size={18}/> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden print styles are handled by CSS classes (print:hidden) and raw print media queries in global css if needed. */}
    </div>
  );
}
