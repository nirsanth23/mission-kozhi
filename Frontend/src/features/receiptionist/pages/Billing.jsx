import React, { useState, useEffect } from "react";
import {
  CreditCard, Plus, CheckCircle, Clock, AlertCircle, ArrowRight,
  TrendingUp, Download, ListFilter, Building, ShieldCheck, ArrowUpRight, BarChart3, X, HelpCircle, Search,
  MoreVertical, Edit, Trash2
} from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function Billing() {
  const [summary, setSummary] = useState({
    totalCollected: 0.0,
    pendingInvoiceAmount: 0.0,
    insuranceApproval: 0.0,
    todaysTransactions: 0,
    claimsSubmitted: 0,
    rejectionQueries: 0,
    averagePayout: 0.0,
    reconciliationMatch: 100.0,
    hospitalTrustAmount: 0.0,
    aetnaAmount: 0.0,
    totalCollectedChange: "+0%",
    pendingInvoiceLabel: "Current Month",
    insuranceApprovalLabel: "Target",
    todaysTransactionsLabel: "Real-time",
    hospitalTrustScheduleTime: "",
    hospitalTrustScheduleDay: "today",
    aetnaStatusText: "No pending claims"
  });

  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [actionMenuOpenId, setActionMenuOpenId] = useState(null);

  // Edit modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    id: null,
    patientName: "",
    patientRef: "",
    amount: "",
    method: "Credit Card",
    status: "Completed"
  });

  // Form states for Process Payment modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    patientName: "",
    patientRef: "",
    amount: "",
    method: "Credit Card",
    status: "Completed"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSummary = async () => {
    try {
      const res = await fetch("/api/receptionist/billing/summary", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch (err) {
      console.error("Error fetching billing summary:", err);
    }
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/receptionist/billing/transactions", {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        // Sort transactions to display newest first
        setTransactions(data.sort((a, b) => b.id - a.id));
      }
    } catch (err) {
      console.error("Error fetching transactions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchTransactions();
  }, []);

  // Close action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActionMenuOpenId(null);
    if (actionMenuOpenId !== null) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [actionMenuOpenId]);

  const handleDeleteTransaction = async (id) => {
    const result = await Swal.fire({
      title: "Delete Transaction?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Delete"
    });
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/api/receptionist/billing/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders()
        });
        if (res.ok) {
          Swal.fire({ title: "Deleted", icon: "success", timer: 1200, showConfirmButton: false });
          fetchSummary();
          fetchTransactions();
        } else {
          throw new Error("Delete failed");
        }
      } catch (err) {
        console.error(err);
        Swal.fire({ title: "Error", text: "Could not delete transaction.", icon: "error", confirmButtonColor: "#001261" });
      }
    }
  };

  const openEditModal = (tx) => {
    setEditForm({
      id: tx.id,
      patientName: tx.patientName,
      patientRef: tx.patientRef,
      amount: tx.amount,
      method: tx.method,
      status: tx.status
    });
    setIsEditModalOpen(true);
    setActionMenuOpenId(null);
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/receptionist/billing/${editForm.id}`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: editForm.patientName.trim(),
          patientRef: editForm.patientRef.trim(),
          amount: parseFloat(editForm.amount),
          method: editForm.method,
          status: editForm.status
        })
      });
      if (res.ok) {
        Swal.fire({ title: "Updated", icon: "success", timer: 1200, showConfirmButton: false });
        setIsEditModalOpen(false);
        fetchSummary();
        fetchTransactions();
      } else {
        throw new Error("Update failed");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Could not update transaction.", icon: "error", confirmButtonColor: "#001261" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    if (!form.patientName.trim() || !form.patientRef.trim() || !form.amount) {
      Swal.fire({
        title: "Validation Error",
        text: "Please fill in all required fields.",
        icon: "warning",
        confirmButtonColor: "#001261"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        patientName: form.patientName.trim(),
        patientRef: form.patientRef.trim(),
        amount: parseFloat(form.amount),
        method: form.method,
        status: form.status
      };

      const res = await fetch("/api/receptionist/billing/process", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        Swal.fire({
          title: "Payment Processed",
          text: "The billing record has been saved successfully.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });
        setIsModalOpen(false);
        setForm({
          patientName: "",
          patientRef: "",
          amount: "",
          method: "Credit Card",
          status: "Completed"
        });
        fetchSummary();
        fetchTransactions();
      } else {
        throw new Error("Failed to process payment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Error",
        text: "Could not save billing details.",
        icon: "error",
        confirmButtonColor: "#001261"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper to get initials
  const getInitials = (name) => {
    if (!name) return "?";
    return name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.patientRef?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.transactionId?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || tx.status.toLowerCase() === statusFilter.toLowerCase();
    
    return matchesSearch && matchesStatus;
  });

  // Export CSV logic
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      Swal.fire({
        title: "No Data",
        text: "There are no transactions to export.",
        icon: "info",
        confirmButtonColor: "#001261"
      });
      return;
    }

    const headers = ["Patient Name", "Reference ID", "Transaction ID", "Method", "Status", "Amount (Rs.)", "Date"];
    
    const escapeCSV = (val) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = filteredTransactions.map(tx => [
      escapeCSV(tx.patientName),
      escapeCSV(tx.patientRef),
      escapeCSV(tx.transactionId),
      escapeCSV(tx.method),
      escapeCSV(tx.status),
      tx.amount != null ? tx.amount.toFixed(2) : "0.00",
      tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"
    ]);

    // BOM for UTF-8 Excel compatibility
    const BOM = "\uFEFF";
    const csvString = BOM + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");

    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `billing_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    Swal.fire({
      title: "Export Successful",
      text: `${filteredTransactions.length} transaction(s) exported to CSV.`,
      icon: "success",
      timer: 1500,
      showConfirmButton: false
    });
  };

  const handleAnalyzeReports = () => {
    Swal.fire({
      title: "Billing Health Report",
      html: `
        <div class="text-left space-y-3 font-sans">
          <p class="text-sm text-gray-600">Here is the detailed breakdown of the insurance claims and collections status for the current billing cycle:</p>
          <div class="grid grid-cols-2 gap-4 my-4">
            <div class="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <span class="block text-xs font-semibold text-gray-500 uppercase">Claims Submitted</span>
              <span class="text-lg font-bold text-gray-800">${summary.claimsSubmitted}</span>
            </div>
            <div class="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <span class="block text-xs font-semibold text-gray-500 uppercase">Approval Rate</span>
              <span class="text-lg font-bold text-emerald-600">${summary.insuranceApproval}%</span>
            </div>
            <div class="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <span class="block text-xs font-semibold text-gray-500 uppercase">Average Payout</span>
              <span class="text-lg font-bold text-gray-800">Rs. ${(summary.averagePayout || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div class="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <span class="block text-xs font-semibold text-gray-500 uppercase">Rejection Queries</span>
              <span class="text-lg font-bold text-rose-600">${summary.rejectionQueries}</span>
            </div>
          </div>
          <p class="text-xs text-gray-500 mt-2">📊 The automated reconciliation process has matched ${summary.reconciliationMatch}% of the payouts successfully.</p>
        </div>
      `,
      icon: "info",
      confirmButtonText: "Close Report",
      confirmButtonColor: "#001261"
    });
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-['Inter',sans-serif]">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] font-['Inter',sans-serif] mb-2">Billing & Payments</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Overview of daily financial operations and clinical receivables.</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center justify-center gap-2 w-[230px] h-[50px] px-8 rounded-[8px] bg-[#001261] hover:opacity-95 text-white font-bold transition-all shadow-[0_1px_2px_rgba(0,0,0,0.05)] shrink-0"
        >
          <CreditCard size={18} />
          <span>Process Payment</span>
        </button>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Card 1: Total Collected */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#EFF6FF] flex items-center justify-center">
              <img src="/total_collected_icon.png" alt="Total Collected" className="w-[22px] h-[16px]" />
            </div>
            <span className={`text-[12px] font-bold leading-4 font-['Inter',sans-serif] ${
                summary.totalCollectedChange.startsWith('-') ? 'text-[#DC2626]' : 
                summary.totalCollectedChange === '0%' ? 'text-[#454652]' : 'text-[#16A34A]'
              }`}>
              {summary.totalCollectedChange.startsWith('-') ? '↓' : summary.totalCollectedChange === '0%' ? '' : '↑'}{summary.totalCollectedChange}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">TOTAL COLLECTED</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              Rs. {summary.totalCollected.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 2: Pending Invoices */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-9 h-9 rounded-[8px] bg-[#FFF2F2] flex items-center justify-center">
              <img src="/pending_invoice_icon.png" alt="Pending Invoice" className="w-[19px] h-[21px]" />
            </div>
            <span className="text-[#454652] text-[12px] font-medium leading-4 font-['Inter',sans-serif]">
              Current Month
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">PENDING INVOICE AMOUNT</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              Rs. {summary.pendingInvoiceAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Card 3: Insurance Approval */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-[32px] h-[36px] rounded-[8px] bg-[#001261]/10 flex items-center justify-center text-[#001261]">
              <ShieldCheck size={18} />
            </div>
            <span className={`text-[12px] font-bold leading-4 font-['Inter',sans-serif] flex items-center gap-1 ${
                summary.insuranceApproval >= 75 ? 'text-[#16A34A]' :
                summary.insuranceApproval >= 50 ? 'text-[#D97706]' :
                summary.insuranceApproval > 0 ? 'text-[#DC2626]' : 'text-[#454652]'
              }`}>
              {summary.insuranceApproval >= 75 ? <><CheckCircle size={13.33} /><span>Stable</span></> :
               summary.insuranceApproval >= 50 ? <><AlertCircle size={13.33} /><span>Moderate</span></> :
               summary.insuranceApproval > 0 ? <><AlertCircle size={13.33} /><span>Low</span></> :
               <span>N/A</span>}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">INSURANCE APPROVAL %</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              {summary.insuranceApproval}%
            </span>
          </div>
        </div>

        {/* Card 4: Today's Transactions */}
        <div className="bg-white border border-[#C5C5D4] rounded-[12px] pt-6 px-6 pb-10 shadow-sm flex flex-col justify-between h-[166px] transition-all duration-300 hover:shadow-md">
          <div className="flex justify-between items-center">
            <div className="w-[34px] h-[36px] rounded-[8px] bg-[#2170E4]/20 flex items-center justify-center">
              <img src="/todays_transactions_icon.png" alt="Today's Transactions" className="w-[18px] h-[20px]" />
            </div>
            <span className="text-[#454652] text-[12px] font-medium leading-4 font-['Inter',sans-serif]">
              Real-time
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="block text-[#454652] text-[12px] font-medium tracking-[0.6px] uppercase leading-4 font-['Inter',sans-serif]">TODAY'S TRANSACTIONS</span>
            <span className="text-[24px] font-semibold text-[#0B1C30] leading-8 tracking-[-0.24px] font-['Inter',sans-serif]">
              {summary.todaysTransactions}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Recent Transactions Table */}
        <div className="lg:col-span-8 bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_4px_6px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
          <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Recent Transactions</h2>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* Search Bar */}
              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13.5} />
                <input
                  type="text"
                  placeholder="Search transactions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-4 h-[34px] w-full sm:w-[220px] text-[12px] font-medium border border-[#C5C5D4] rounded-[8px] outline-none focus:border-[#061E8A] transition bg-white text-[#0B1C30]"
                />
              </div>

              {/* Filter Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                  className="flex items-center justify-center border border-[#C5C5D4] rounded-[8px] bg-white h-[34px] w-[34px] text-[#0B1C30] hover:bg-gray-50 transition cursor-pointer"
                  title="Filters"
                >
                  <ListFilter size={15} className="text-[#0B1C30]" />
                </button>

                {isFilterDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50">
                    <button
                      onClick={() => { setStatusFilter("All"); setIsFilterDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "All" ? "bg-gray-100 text-[#061E8A]" : "text-gray-700 hover:bg-gray-50"}`}
                    >
                      All Statuses
                    </button>
                    <button
                      onClick={() => { setStatusFilter("Completed"); setIsFilterDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Completed" ? "bg-gray-100 text-emerald-600" : "text-gray-700 hover:bg-gray-50"}`}
                    >
                      Completed
                    </button>
                    <button
                      onClick={() => { setStatusFilter("Pending"); setIsFilterDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Pending" ? "bg-gray-100 text-amber-600" : "text-gray-700 hover:bg-gray-50"}`}
                    >
                      Pending
                    </button>
                    <button
                      onClick={() => { setStatusFilter("Declined"); setIsFilterDropdownOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Declined" ? "bg-gray-100 text-rose-600" : "text-gray-700 hover:bg-gray-50"}`}
                    >
                      Declined
                    </button>
                  </div>
                )}
              </div>

              {/* Export CSV */}
              <button
                onClick={handleExportCSV}
                className="flex items-center justify-center gap-2 border border-[#C5C5D4] rounded-[8px] bg-white h-[34px] px-3 text-[#0B1C30] hover:bg-gray-50 transition text-[12px] font-medium cursor-pointer"
              >
                <Download size={12} className="text-[#0B1C30]" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto w-full max-h-[837px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[14px] h-[72px] border-b border-[#C5C5D4] sticky top-0 z-10">
                  <th className="px-6 py-3 font-semibold leading-[20px] font-['Inter',sans-serif]">Patient Name</th>
                  <th className="px-6 py-3 font-semibold leading-[20px] font-['Inter',sans-serif]">Transaction ID</th>
                  <th className="px-6 py-3 font-semibold leading-[20px] font-['Inter',sans-serif]">Method</th>
                  <th className="px-6 py-3 font-semibold leading-[20px] font-['Inter',sans-serif]">Status</th>
                  <th className="px-6 py-3 font-semibold leading-[20px] font-['Inter',sans-serif] w-[160px]">Amount</th>
                  <th className="px-3 py-3 font-semibold leading-[20px] font-['Inter',sans-serif] w-[60px] text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C5C5D4]">
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                      Loading transactions...
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                      No transactions found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map(tx => {
                    const initials = getInitials(tx.patientName);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-[14px]">
                        {/* Patient Profile & Name */}
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-[13px] flex items-center justify-center flex-shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-[#0B1C30] leading-tight">{tx.patientName}</p>
                            <p className="text-[11px] text-[#454652] mt-0.5">Ref: {tx.patientRef}</p>
                          </div>
                        </td>

                        {/* Transaction ID */}
                        <td className="px-6 py-4 text-[#454652]">{tx.transactionId}</td>

                        {/* Method */}
                        <td className="px-6 py-4 text-[#454652]">{tx.method}</td>

                        {/* Status badge */}
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center justify-center px-3 h-[25px] rounded-full text-[12px] font-medium border ${
                              tx.status.toLowerCase() === "completed"
                                ? "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]"
                                : tx.status.toLowerCase() === "pending"
                                ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                                : "bg-[#FFDAD6] text-[#BA1A1A] border-[#BA1A1A]/20"
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="px-6 py-4 font-semibold text-[#0B1C30] w-[160px]">
                          Rs. {tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>

                        {/* Action */}
                        <td className="px-3 py-4 text-center w-[60px] relative">
                          <button
                            onClick={(e) => { e.stopPropagation(); setActionMenuOpenId(actionMenuOpenId === tx.id ? null : tx.id); }}
                            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition cursor-pointer"
                          >
                            <MoreVertical size={16} className="text-[#64748B]" />
                          </button>
                          {actionMenuOpenId === tx.id && (
                            <div className="absolute right-4 top-12 w-36 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => openEditModal(tx)}
                                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Edit size={13} className="text-[#2563EB]" /> Edit
                              </button>
                              <button
                                onClick={() => { setActionMenuOpenId(null); handleDeleteTransaction(tx.id); }}
                                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Cards info */}
        <div className="lg:col-span-4 flex flex-col gap-6 w-full">
          {/* Card A: Billing Health */}
          <div className="bg-[#001261] text-white p-8 rounded-[12px] shadow-[0_8px_10px_-6px_rgba(0,0,0,0.1),0_20px_25px_-5px_rgba(0,0,0,0.1)] flex flex-col justify-between h-[268px] relative overflow-hidden transition-all duration-300">
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <h3 className="text-[20px] font-semibold text-white leading-[28px] tracking-normal font-['Inter',sans-serif]">Billing Health</h3>
                <p className="text-white/70 text-[14px] font-normal leading-[20px] tracking-normal font-['Inter',sans-serif] mt-1.5">
                  {summary.insuranceApproval > 0 
                    ? "Your ward's insurance claim success rate is above average this month."
                    : "No insurance claims processed yet for the current billing cycle."}
                </p>
              </div>
              
              <div className="flex items-center gap-4 my-2">
                {/* Horizontal Progress */}
                <div className="flex-1 h-3 bg-white/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#D8E2FF] rounded-full transition-all duration-500" 
                    style={{ width: `${summary.insuranceApproval}%` }}
                  />
                </div>
                <span className="text-sm font-extrabold text-white">{summary.insuranceApproval}%</span>
              </div>

              <button
                onClick={handleAnalyzeReports}
                className="w-full h-[44px] bg-white text-[#001261] font-bold rounded-[8px] hover:bg-slate-50 transition cursor-pointer text-sm shadow-sm flex items-center justify-center"
              >
                Analyze Reports
              </button>
            </div>
            
            {/* Background design accents */}
            <div className="absolute right-[-20px] bottom-[-20px] opacity-[0.05] pointer-events-none text-white">
              <BarChart3 size={150} />
            </div>
          </div>

          {/* Card B: Upcoming Disbursements */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] p-6 shadow-[0_4px_6px_rgba(0,0,0,0.02)] flex flex-col gap-6 h-[242px]">
            <h3 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] tracking-normal font-['Inter',sans-serif]">Upcoming Disbursements</h3>
            
            <div className="flex flex-col gap-3">
              {/* Item 1 */}
              <div
                onClick={() => {
                  Swal.fire({
                    title: "Main Hospital Trust",
                    text: `Disbursement scheduled for ${summary.hospitalTrustScheduleTime} ${summary.hospitalTrustScheduleDay}. Estimated amount: Rs. ${(summary.hospitalTrustAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`,
                    icon: "info",
                    confirmButtonColor: "#001261"
                  });
                }}
                className="flex items-center justify-between p-3 border border-[#C5C5D4] rounded-[8px] hover:bg-slate-50 transition cursor-pointer h-[62px]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center">
                    <img src="/hospital_trust_icon.png" alt="Hospital Trust" className="w-[20px] h-[20px]" />
                  </div>
                  <div>
                    <h4 className="text-[14px] font-bold text-[#0B1C30] leading-tight">Main Hospital Trust</h4>
                    <p className="text-[12px] font-normal text-[#454652] leading-4 font-['Inter',sans-serif]">Scheduled for {summary.hospitalTrustScheduleTime}</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-[#94A3B8]" />
              </div>

              {/* Item 2 */}
              <div
                onClick={() => {
                  Swal.fire({
                    title: "Aetna Provider Services",
                    text: `${summary.aetnaStatusText === "Processing batch..." ? "Batch disbursement processing in progress." : "No pending insurance claims."} Estimated amount: Rs. ${(summary.aetnaAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}. Matches confirmed with ${summary.reconciliationMatch}% precision.`,
                    icon: "info",
                    confirmButtonColor: "#001261"
                  });
                }}
                className="flex items-center justify-between p-3 border border-[#C5C5D4] rounded-[8px] hover:bg-slate-50 transition cursor-pointer h-[62px]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center">
                    <img src="/aetna_provider_icon.png" alt="Aetna Provider Services" className="w-[16px] h-[20px]" />
                  </div>
                  <div>
                    <h4 className="text-[14px] font-bold text-[#0B1C30] leading-tight">Aetna Provider Svcs</h4>
                    <p className="text-[12px] font-normal text-[#454652] leading-4 font-['Inter',sans-serif]">{summary.aetnaStatusText}</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-[#94A3B8]" />
              </div>
            </div>
          </div>

          {/* Card C: Automated Reconciliation Banner */}
          <div className="bg-white border border-[#C5C5D4] rounded-[12px] overflow-hidden shadow-[0_4px_6px_rgba(0,0,0,0.02)] flex flex-col h-[361.5px]">
            <div className="h-[160px] w-full overflow-hidden bg-slate-900 flex items-center justify-center relative">
              <img
                src="/automated_reconciliation_chart.png"
                alt="Automated Reconciliation Chart Mockup"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>
            
            <div className="p-6 flex flex-col gap-3.5">
              <span className="text-[#0058BE] text-[12px] font-bold tracking-[1.2px] uppercase leading-4 font-['Inter',sans-serif]">NEW FEATURE</span>
              <h4 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] tracking-normal font-['Inter',sans-serif]">Automated Reconciliation</h4>
              <p className="text-[#454652] text-[14px] font-normal leading-[20px] tracking-normal font-['Inter',sans-serif]">
                Reduce manual entry by 40% with our new smart matching algorithm for insurance claims.
              </p>
              
              <button
                onClick={() => {
                  Swal.fire({
                    title: "Smart Reconciliation Feature",
                    text: "Leverage AI-driven billing matches to automatically tie payouts with pending clinical invoices directly from EHR logs. Reduces processing delays by up to 2 days.",
                    icon: "info",
                    confirmButtonText: "Got It",
                    confirmButtonColor: "#001261"
                  });
                }}
                className="text-[#0058BE] hover:underline font-bold text-[14px] flex items-center gap-1 self-start mt-1"
              >
                Learn More <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Process Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[500px] overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <CreditCard size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Process New Payment</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleProcessPayment} className="p-6 space-y-4">
              {/* Patient Name */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Patient Name *
                </label>
                <input
                  type="text"
                  name="patientName"
                  value={form.patientName}
                  onChange={handleInputChange}
                  placeholder="e.g. James Anderson"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              {/* Patient Reference ID */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Patient Reference *
                </label>
                <input
                  type="text"
                  name="patientRef"
                  value={form.patientRef}
                  onChange={handleInputChange}
                  placeholder="e.g. CARD-9921 / SELF-1022"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              {/* Amount */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Amount (Rs.) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="amount"
                  value={form.amount}
                  onChange={handleInputChange}
                  placeholder="e.g. 1240.00"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Payment Method
                </label>
                <select
                  name="method"
                  value={form.method}
                  onChange={handleInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                >
                  <option value="Credit Card">Credit Card</option>
                  <option value="Insurance (Aetna)">Insurance (Aetna)</option>
                  <option value="Insurance (Medicare)">Insurance (Medicare)</option>
                  <option value="Cash Deposit">Cash Deposit</option>
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Status
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                >
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 bg-white border border-[#CBD5E1] rounded-lg text-sm font-bold text-[#334155] hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#001261] hover:opacity-90 disabled:bg-slate-400 rounded-lg text-sm font-bold text-white transition shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmitting ? "Processing..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[500px] overflow-hidden relative">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Edit size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Edit Transaction</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Patient Name *</label>
                <input type="text" name="patientName" value={editForm.patientName} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]" required />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Patient Reference *</label>
                <input type="text" name="patientRef" value={editForm.patientRef} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]" required />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Amount (Rs.) *</label>
                <input type="number" step="0.01" name="amount" value={editForm.amount} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]" required />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Payment Method</label>
                <select name="method" value={editForm.method} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer">
                  <option value="Credit Card">Credit Card</option>
                  <option value="Insurance (Aetna)">Insurance (Aetna)</option>
                  <option value="Insurance (Medicare)">Insurance (Medicare)</option>
                  <option value="Cash Deposit">Cash Deposit</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Status</label>
                <select name="status" value={editForm.status} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer">
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setIsEditModalOpen(false)}
                  className="px-5 py-2.5 bg-white border border-[#CBD5E1] rounded-lg text-sm font-bold text-[#334155] hover:bg-slate-50 transition cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting}
                  className="px-5 py-2.5 bg-[#001261] hover:opacity-90 disabled:bg-slate-400 rounded-lg text-sm font-bold text-white transition shadow-md cursor-pointer flex items-center gap-1.5">
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
