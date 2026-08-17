import React, { useState } from "react";
import { Search, ListFilter, Eye, X } from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function ConsultationBilling({ transactions, onUpdate, isLoading }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [methodFilter, setMethodFilter] = useState("All");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  // View modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [statusChoice, setStatusChoice] = useState("Pending");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenViewModal = (tx) => {
    setSelectedTx(tx);
    setPaymentMethod(tx.method && tx.method !== "-" ? tx.method : "Cash");
    setStatusChoice(tx.status || "Pending");
    setIsViewModalOpen(true);
  };

  const handleSavePaymentStatus = async () => {
    if (!selectedTx) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/receptionist/consultation-billing/${selectedTx.id}`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: selectedTx.patientName,
          patientRef: selectedTx.patientRef || selectedTx.appointmentId || "",
          doctorName: selectedTx.doctorName || "",
          amount: Number(selectedTx.amount),
          method: paymentMethod,
          status: statusChoice
        })
      });
      if (res.ok) {
        Swal.fire({ title: "Payment Updated", icon: "success", timer: 1500, showConfirmButton: false });
        setIsViewModalOpen(false);
        onUpdate();
      } else {
        throw new Error("Update failed");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Could not update payment status.", icon: "error", confirmButtonColor: "#001261" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.patientRef?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.invoiceId?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "All" || tx.status?.toLowerCase() === statusFilter.toLowerCase();
    
    const txDate = tx.createdAt ? new Date(tx.createdAt).toISOString().split('T')[0] : "";
    const matchesDate = !dateFilter || txDate === dateFilter;
    
    const docName = tx.doctorName || "N/A";
    const matchesDoctor = !doctorFilter || docName.toLowerCase().includes(doctorFilter.toLowerCase());
    
    const matchesMethod = methodFilter === "All" || (tx.method || "").toLowerCase() === methodFilter.toLowerCase();
    
    return matchesSearch && matchesStatus && matchesDate && matchesDoctor && matchesMethod;
  });

  return (
    <div className="lg:col-span-12 bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col">
      <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">Consultation Transactions</h2>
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
              className="flex items-center justify-center border border-[#C5C5D4] rounded-[8px] bg-white h-[34px] px-3 text-[#0B1C30] hover:bg-gray-50 transition cursor-pointer gap-2"
            >
              <ListFilter size={15} className="text-[#0B1C30]" />
              <span className="text-[12px] font-medium">Filters</span>
            </button>

            {isFilterDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg py-2 px-3 z-50 flex flex-col gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-gray-500 uppercase">Date</label>
                  <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="w-full mt-1 h-8 px-2 border rounded text-xs" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gray-500 uppercase">Doctor Name</label>
                  <input type="text" placeholder="Search doctor..." value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="w-full mt-1 h-8 px-2 border rounded text-xs" />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gray-500 uppercase">Method</label>
                  <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="w-full mt-1 h-8 px-2 border rounded text-xs">
                    <option value="All">All</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-gray-500 uppercase">Status</label>
                  <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full mt-1 h-8 px-2 border rounded text-xs">
                    <option value="All">All</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
                <button onClick={() => { setDateFilter(""); setDoctorFilter(""); setMethodFilter("All"); setStatusFilter("All"); setIsFilterDropdownOpen(false); }} className="w-full bg-gray-100 text-gray-700 py-1.5 rounded text-xs font-semibold hover:bg-gray-200 mt-1 cursor-pointer">Clear & Close</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-auto max-h-[837px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#001261] text-white">
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Invoice ID</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Patient Name</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Doctor Name</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Date</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Method</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Amount</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-sm text-gray-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                    Loading transactions...
                  </div>
                </td>
              </tr>
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                  No transactions found matching criteria.
                </td>
              </tr>
            ) : (
              filteredTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-[14px]">
                  <td className="px-6 py-4 text-[#454652] font-semibold">{tx.invoiceId || "-"}</td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-[#0B1C30] leading-tight">{tx.patientName}</span>
                  </td>
                  <td className="px-6 py-4 text-[#454652]">{tx.doctorName || "N/A"}</td>
                  <td className="px-6 py-4 text-[#454652]">
                    {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-[#454652]">{tx.method}</td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30] w-[160px]">
                    Rs. {Number(tx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center w-[64px] h-[19px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        tx.status?.toLowerCase() === "paid" || tx.status?.toLowerCase() === "completed"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : tx.status?.toLowerCase() === "pending"
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : "bg-[#FFDAD6] text-[#BA1A1A]"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Transaction Details Modal */}
      {isViewModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[540px] max-h-[90vh] flex flex-col overflow-hidden relative animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC] shrink-0">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Eye size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Transaction Details</h3>
              </div>
              <button 
                onClick={() => setIsViewModalOpen(false)} 
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                {/* 1. Invoice ID & Status Row */}
                <div className="col-span-2 flex justify-between border-b border-gray-100 pb-3 mb-1">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Invoice ID</p>
                    <p className="text-[14px] font-bold text-[#0F172A] mt-0.5">{selectedTx.invoiceId || "N/A"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Status</p>
                    <p className={`text-[13px] font-bold mt-0.5 ${
                      (statusChoice || selectedTx.status)?.toLowerCase() === "paid" || (statusChoice || selectedTx.status)?.toLowerCase() === "completed"
                        ? "text-[#15803D]"
                        : "text-[#B45309]"
                    }`}>
                      {statusChoice || selectedTx.status || "Pending"}
                    </p>
                  </div>
                </div>

                {/* 2. Patient Name & Patient ID */}
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient Name</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedTx.patientName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient ID</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedTx.appointmentId || selectedTx.patientRef || "—"}</p>
                </div>

                {/* 3. Date (No Doctor Name as requested) */}
                <div className="col-span-2">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Date</p>
                  <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">
                    {selectedTx.createdAt ? new Date(selectedTx.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : selectedTx.date || "N/A"}
                  </p>
                </div>

                {/* 4. Bottom Section based on Status */}
                {selectedTx.status?.toLowerCase() === "paid" || selectedTx.status?.toLowerCase() === "completed" ? (
                  /* Paid state: exactly like Pic 1 */
                  <div className="col-span-2 border-t border-gray-100 pt-4 mt-2 flex justify-between items-center">
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Payment Method</p>
                      <p className="text-[14px] font-bold text-[#0F172A] mt-0.5">{selectedTx.method || "Cash"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Total Amount</p>
                      <p className="text-[20px] font-bold text-[#001261] mt-0.5">
                        Rs. {Number(selectedTx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Pending state: exactly like Pic 2 (Payment Method & Status selects on top of Total Amount) */
                  <>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Payment Method</p>
                      <select 
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="mt-1 h-9 w-full px-2.5 border border-[#C5C5D4] rounded-lg text-[13px] font-medium bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A] shadow-sm cursor-pointer"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Status</p>
                      <select 
                        value={statusChoice}
                        onChange={(e) => setStatusChoice(e.target.value)}
                        className="mt-1 h-9 w-full px-2.5 border border-[#C5C5D4] rounded-lg text-[13px] font-medium bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A] shadow-sm cursor-pointer"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                      </select>
                    </div>

                    <div className="col-span-2 border-t border-gray-100 pt-3 mt-1 flex justify-between items-center">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Total Amount</p>
                      <p className="text-[20px] font-bold text-[#001261]">
                        Rs. {Number(selectedTx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="bg-gray-50 border-t border-gray-100 p-4 flex justify-end gap-3 shrink-0">
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="px-5 py-2 bg-white border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
              >
                Close
              </button>
              {selectedTx.status?.toLowerCase() === "pending" && (
                <button 
                  onClick={handleSavePaymentStatus}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#001261] rounded-lg text-sm font-bold text-white hover:opacity-90 transition disabled:bg-slate-400 cursor-pointer flex items-center gap-2"
                >
                  {isSubmitting ? "Saving..." : "Save Payment"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
