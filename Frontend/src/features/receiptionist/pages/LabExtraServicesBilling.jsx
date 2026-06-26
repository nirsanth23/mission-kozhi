import React, { useState, useEffect } from "react";
import { Search, ListFilter, MoreVertical, Edit, Trash2, X, CreditCard } from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function LabExtraServicesBilling({ onUpdate }) {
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
    testService: "",
    date: "",
    amount: "",
    method: "Credit Card",
    status: "Paid"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Process payment modal states
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);
  const [processForm, setProcessForm] = useState({
    patientName: "",
    testService: "",
    date: "",
    amount: "",
    method: "Credit Card",
    status: "Paid"
  });

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/receptionist/lab-billing");
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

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
        const res = await fetch(`/api/receptionist/lab-billing/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders()
        });
        if (res.ok) {
          Swal.fire({ title: "Deleted", icon: "success", timer: 1200, showConfirmButton: false });
          fetchTransactions();
          if (onUpdate) onUpdate();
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
      testService: tx.testService || "",
      date: tx.date ? new Date(tx.date).toISOString().split('T')[0] : "",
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
      const res = await fetch(`/api/receptionist/lab-billing/${editForm.id}`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: editForm.patientName?.trim() || "",
          testService: editForm.testService?.trim() || "",
          date: editForm.date || null,
          amount: parseFloat(editForm.amount),
          method: editForm.method,
          status: editForm.status
        })
      });
      if (res.ok) {
        Swal.fire({ title: "Updated", icon: "success", timer: 1200, showConfirmButton: false });
        setIsEditModalOpen(false);
        fetchTransactions();
        if (onUpdate) onUpdate();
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

  const handleProcessInputChange = (e) => {
    const { name, value } = e.target;
    setProcessForm(prev => ({ ...prev, [name]: value }));
  };

  const handleProcessPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!processForm.patientName.trim() || !processForm.amount || !processForm.testService.trim()) {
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
        patientName: processForm.patientName.trim(),
        testService: processForm.testService.trim(),
        date: processForm.date || null,
        amount: parseFloat(processForm.amount),
        method: processForm.method,
        status: processForm.status
      };

      const res = await fetch("/api/receptionist/lab-billing", {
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
        setIsProcessModalOpen(false);
        setProcessForm({
          patientName: "",
          testService: "",
          date: "",
          amount: "",
          method: "Credit Card",
          status: "Paid"
        });
        fetchTransactions();
        if (onUpdate) onUpdate();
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

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.testService?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || tx.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="lg:col-span-12 bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col">
      <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Lab & Extra Services</h2>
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
                <button onClick={() => { setStatusFilter("All"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "All" ? "bg-gray-100 text-[#061E8A]" : "text-gray-700 hover:bg-gray-50"}`}>All Statuses</button>
                <button onClick={() => { setStatusFilter("Paid"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Paid" ? "bg-gray-100 text-emerald-600" : "text-gray-700 hover:bg-gray-50"}`}>Paid</button>
                <button onClick={() => { setStatusFilter("Pending"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Pending" ? "bg-gray-100 text-amber-600" : "text-gray-700 hover:bg-gray-50"}`}>Pending</button>
                <button onClick={() => { setStatusFilter("Declined"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Declined" ? "bg-gray-100 text-rose-600" : "text-gray-700 hover:bg-gray-50"}`}>Declined</button>
              </div>
            )}
          </div>

          {/* Process Payment */}
          <button
            onClick={() => setIsProcessModalOpen(true)}
            className="flex items-center justify-center gap-2 w-[160px] h-[34px] px-4 rounded-[8px] bg-[#001261] hover:opacity-95 text-white font-bold transition-all shadow-[0_1px_2px_rgba(0,0,0,0.05)] shrink-0 text-[12px]"
          >
            <CreditCard size={14} />
            <span>Process Payment</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-auto max-h-[837px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#001261] text-white">
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Patient Name</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Lab Test/ Services</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Date</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Amount</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Method</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Status</th>
              <th className="px-3 py-4 text-[12px] font-semibold tracking-wider text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-sm text-gray-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                    Loading transactions...
                  </div>
                </td>
              </tr>
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                  No transactions found matching criteria.
                </td>
              </tr>
            ) : (
              filteredTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-[14px]">
                  <td className="px-6 py-4">
                    <span className="font-semibold text-[#0B1C30] leading-tight">{tx.patientName}</span>
                  </td>
                  <td className="px-6 py-4 text-[#454652]">{tx.testService}</td>
                  <td className="px-6 py-4 text-[#454652]">
                    {tx.date ? new Date(tx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}
                  </td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30] w-[160px]">
                    Rs. {tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-[#454652]">{tx.method}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center w-[64px] h-[19px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        tx.status.toLowerCase() === "paid" || tx.status.toLowerCase() === "completed"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : tx.status.toLowerCase() === "pending"
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : "bg-[#FFDAD6] text-[#BA1A1A]"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Transaction Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[500px] overflow-hidden relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Edit size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Edit Transaction</h3>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B]">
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
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Lab Test / Services *</label>
                <input type="text" name="testService" value={editForm.testService} onChange={handleEditInputChange}
                  placeholder="E.g. Blood Test, X-Ray" className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]" required />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">Date</label>
                <input type="date" name="date" value={editForm.date} onChange={handleEditInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]" />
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
                  <option value="Paid">Paid</option>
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

      {/* Process Payment Modal */}
      {isProcessModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[500px] overflow-hidden relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <CreditCard size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Process Payment</h3>
              </div>
              <button
                onClick={() => setIsProcessModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B]"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProcessPaymentSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Patient Name *
                </label>
                <input
                  type="text"
                  name="patientName"
                  value={processForm.patientName}
                  onChange={handleProcessInputChange}
                  placeholder="Enter patient's full name"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Lab Test / Services *
                </label>
                <input
                  type="text"
                  name="testService"
                  value={processForm.testService}
                  onChange={handleProcessInputChange}
                  placeholder="E.g. Blood Test, X-Ray"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Date
                </label>
                <input
                  type="date"
                  name="date"
                  value={processForm.date}
                  onChange={handleProcessInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Amount (Rs.) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="amount"
                  value={processForm.amount}
                  onChange={handleProcessInputChange}
                  placeholder="0.00"
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Payment Method
                </label>
                <select
                  name="method"
                  value={processForm.method}
                  onChange={handleProcessInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                >
                  <option value="Credit Card">Credit Card</option>
                  <option value="Insurance (Aetna)">Insurance (Aetna)</option>
                  <option value="Insurance (Medicare)">Insurance (Medicare)</option>
                  <option value="Cash Deposit">Cash Deposit</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Status
                </label>
                <select
                  name="status"
                  value={processForm.status}
                  onChange={handleProcessInputChange}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsProcessModalOpen(false)}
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
    </div>
  );
}
