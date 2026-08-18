import React, { useState, useEffect } from "react";
import { Search, ListFilter, Eye, X, FileDown } from "lucide-react";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import hospitalLogo from "../../../assets/healing_nest_logo.png";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function LabExtraServicesBilling({ onUpdate }) {
  const [activeTab, setActiveTab] = useState("Lab Test"); // "Lab Test" or "Nurse Services"
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  // View modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [statusChoice, setStatusChoice] = useState("Paid");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const endpoint = activeTab === "Lab Test" 
        ? "/api/receptionist/lab-test-payments" 
        : "/api/receptionist/nurse-service-payments";
        
      const res = await fetch(endpoint, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
      } else {
        setTransactions([]);
      }
    } catch (err) {
      console.error(err);
      setTransactions([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
    setSearchQuery("");
    setStatusFilter("All");
    setDateFilter("");
  }, [activeTab]);

  const openViewModal = (tx) => {
    setSelectedTx(tx);
    setPaymentMethod(tx.method && tx.method !== "-" ? tx.method : "Cash");
    setStatusChoice(tx.status || "Paid");
    setIsViewModalOpen(true);
  };

  const handleMarkAsPaid = async () => {
    if (!selectedTx) return;
    setIsSubmitting(true);
    try {
      const endpoint = activeTab === "Lab Test" 
        ? `/api/receptionist/lab-test-payments/${selectedTx.id}` 
        : `/api/receptionist/nurse-service-payments/${selectedTx.id}`;

      const res = await fetch(endpoint, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...selectedTx,
          status: statusChoice,
          method: paymentMethod
        })
      });

      if (res.ok) {
        Swal.fire({ title: "Payment Saved", icon: "success", timer: 1500, showConfirmButton: false });
        setIsViewModalOpen(false);
        fetchTransactions();
        if (onUpdate) onUpdate();
      } else {
        throw new Error("Failed to save payment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Could not save payment.", icon: "error", confirmButtonColor: "#001261" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintInvoice = () => {
    if (!selectedTx) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    // Header
    if (hospitalLogo) {
      try { doc.addImage(hospitalLogo, 'PNG', 14, 15, 30, 30); } catch(e){}
    }
    doc.setFontSize(22);
    doc.setTextColor(30, 58, 138);
    doc.text("Healing Nest Care", 50, 25);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("123 Health Avenue, Medical District", 50, 32);
    doc.text("Phone: +1 234 567 8900 | Email: contact@healingnest.com", 50, 38);

    // Invoice Title
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text("PAYMENT INVOICE", pageWidth - 14, 25, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Date: ${selectedTx.date || todayStr}`, pageWidth - 14, 32, { align: 'right' });

    // Invoice Number
    doc.setFontSize(16);
    doc.setTextColor(30, 58, 138);
    doc.text(`Invoice ID: ${selectedTx.invoiceId || selectedTx.id}`, pageWidth - 14, 42, { align: 'right' });

    doc.line(14, 50, pageWidth - 14, 50);

    // Patient & Service Details
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Billed To:", 14, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Patient Name: ${selectedTx.patientName || "—"}`, 14, 66);
    doc.text(`Patient ID: ${selectedTx.patientCode || selectedTx.patientId || selectedTx.patientRef || "—"}`, 14, 72);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Service Details:", pageWidth / 2, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    if (activeTab === "Lab Test") {
      doc.text(`Department: Laboratory & Diagnostics`, pageWidth / 2, 66);
      doc.text(`Doctor: ${selectedTx.doctorName ? (selectedTx.doctorName.startsWith("Dr.") ? selectedTx.doctorName : "Dr. " + selectedTx.doctorName) : "—"}`, pageWidth / 2, 72);
      doc.text(`Time: ${timeStr}`, pageWidth / 2, 78);
    } else {
      doc.text(`Department: Outpatient & Nursing Care`, pageWidth / 2, 66);
      doc.text(`Nurse In-Charge: ${selectedTx.nurseName || "Staff Nurse"}`, pageWidth / 2, 72);
      doc.text(`Time: ${timeStr}`, pageWidth / 2, 78);
    }

    // Table items
    const tableBody = [];
    if (selectedTx.items && selectedTx.items.length > 0) {
      selectedTx.items.forEach(item => {
        const name = activeTab === "Lab Test" ? (item.testName || item.serviceName) : item.serviceName;
        const qty = item.quantity || 1;
        const unitPrice = Number(item.unitPrice || item.amount || 0).toFixed(2);
        const total = Number(item.amount || 0).toFixed(2);
        tableBody.push([name, String(qty), unitPrice, total]);
      });
    } else {
      const name = activeTab === "Lab Test" ? selectedTx.testName : (selectedTx.serviceType || "Nurse Service");
      const total = Number(selectedTx.amount || 0).toFixed(2);
      tableBody.push([name, "1", total, total]);
    }

    doc.autoTable({
      startY: 90,
      head: [['Description / Service', 'Qty', 'Unit Price (Rs.)', 'Total (Rs.)']],
      body: tableBody,
      foot: [['Total Amount', '', '', Number(selectedTx.amount || 0).toFixed(2)]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] }
    });

    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(10);
    doc.text(`Payment Method: ${paymentMethod || selectedTx.method || "Cash"}`, 14, finalY);
    doc.text(`Payment Status: ${(statusChoice || selectedTx.status || "Paid").toUpperCase()}`, 14, finalY + 6);

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Thank you for choosing Healing Nest Care.", pageWidth / 2, 280, { align: 'center' });

    doc.save(`Invoice_${(selectedTx.patientName || "Patient").replace(/\s+/g, '_')}_${selectedTx.invoiceId || selectedTx.id}.pdf`);
  };

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.invoiceId?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          ((activeTab === "Lab Test" ? tx.testName : tx.serviceType)?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || tx.status?.toLowerCase() === statusFilter.toLowerCase();
    
    // dateFilter is YYYY-MM-DD
    const matchesDate = !dateFilter || (tx.date && tx.date.startsWith(dateFilter));
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  return (
    <div className="lg:col-span-12 bg-white border border-[#C5C5D4] rounded-[12px] shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col">
      <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        
        <div className="flex flex-col gap-4">
          <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Inter',sans-serif]">
            {activeTab === "Lab Test" ? "Lab Test Payments" : "Nurse Service Payments"}
          </h2>
          <div className="flex bg-gray-100 rounded-[8px] p-1 border border-[#C5C5D4] w-max">
            <button
              onClick={() => setActiveTab("Lab Test")}
              className={`px-4 py-1.5 text-[13px] font-bold rounded-[6px] transition-colors ${
                activeTab === "Lab Test"
                  ? "bg-white text-[#001261] shadow-sm"
                  : "text-[#64748B] hover:text-[#0B1C30]"
              }`}
            >
              Lab Test
            </button>
            <button
              onClick={() => setActiveTab("Nurse Services")}
              className={`px-4 py-1.5 text-[13px] font-bold rounded-[6px] transition-colors ${
                activeTab === "Nurse Services"
                  ? "bg-white text-[#001261] shadow-sm"
                  : "text-[#64748B] hover:text-[#0B1C30]"
              }`}
            >
              Nurse Services
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto self-end sm:self-auto">
          {/* Search Bar */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13.5} />
            <input
              type="text"
              placeholder="Search patients, tests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 h-[34px] w-full sm:w-[220px] text-[12px] font-medium border border-[#C5C5D4] rounded-[8px] outline-none focus:border-[#061E8A] transition bg-white text-[#0B1C30]"
            />
          </div>

          {/* Filter Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
              className="flex items-center justify-center border border-[#C5C5D4] rounded-[8px] bg-white h-[34px] px-3 gap-2 text-[#0B1C30] hover:bg-gray-50 transition cursor-pointer"
              title="Filters"
            >
              <ListFilter size={15} className="text-[#0B1C30]" />
              <span className="text-[12px] font-medium">Filters</span>
            </button>

            {isFilterDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-50">
                <div className="mb-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Status</p>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full text-[12px] font-medium border border-[#C5C5D4] rounded px-2 py-1.5 outline-none focus:border-[#061E8A] bg-white"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
                {activeTab === "Lab Test" && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Date</p>
                    <input 
                      type="date"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="w-full text-[12px] font-medium border border-[#C5C5D4] rounded px-2 py-1.5 outline-none focus:border-[#061E8A] bg-white"
                    />
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between">
                  <button 
                    onClick={() => { setStatusFilter("All"); setDateFilter(""); setIsFilterDropdownOpen(false); }}
                    className="text-[11px] font-semibold text-gray-500 hover:text-gray-800 transition cursor-pointer"
                  >
                    Clear All
                  </button>
                  <button 
                    onClick={() => setIsFilterDropdownOpen(false)}
                    className="bg-[#001261] text-white text-[11px] font-bold px-3 py-1.5 rounded hover:opacity-90 transition cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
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
              
              {activeTab === "Lab Test" ? (
                <>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Doctor Name</th>
                  <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Test Name</th>
                </>
              ) : (
                <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Nurse Name</th>
              )}

              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Date</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Method</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Amount</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Status</th>
              <th className="px-3 py-4 text-[12px] font-semibold tracking-wider text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={activeTab === "Lab Test" ? 9 : 8} className="px-6 py-8 text-center text-sm text-gray-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin"></div>
                    Loading transactions...
                  </div>
                </td>
              </tr>
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={activeTab === "Lab Test" ? 9 : 8} className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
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
                  
                  {activeTab === "Lab Test" ? (
                    <>
                      <td className="px-6 py-4 text-[#454652]">
                        {tx.doctorName ? (tx.doctorName.startsWith("Dr.") ? tx.doctorName : `Dr. ${tx.doctorName}`) : "N/A"}
                      </td>
                      <td className="px-6 py-4 text-[#454652]">{tx.testName}</td>
                    </>
                  ) : (
                    <td className="px-6 py-4 text-[#454652]">{tx.nurseName || "N/A"}</td>
                  )}

                  <td className="px-6 py-4 text-[#454652] text-[12px] whitespace-nowrap">
                    {tx.date ? new Date(tx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-[#454652]">{tx.method || "-"}</td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30] text-[13px] whitespace-nowrap">
                    Rs. {Number(tx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center px-2 h-[22px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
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
                  <td className="px-3 py-4 text-center">
                    <button
                      onClick={() => openViewModal(tx)}
                      className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition cursor-pointer mx-auto"
                      title="View Details"
                    >
                      <Eye size={16} className="text-[#2563EB]" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Details Modal */}
      {isViewModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[550px] overflow-hidden relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Eye size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Transaction Details</h3>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B]">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                <div className="col-span-2 flex justify-between border-b border-gray-100 pb-3 mb-1">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Invoice ID</p>
                    <p className="text-[14px] font-bold text-[#0F172A] mt-0.5">{selectedTx.invoiceId || "N/A"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Status</p>
                    <p className={`text-[13px] font-bold mt-0.5 ${
                      selectedTx.status?.toLowerCase() === "paid" ? "text-[#15803D]" : 
                      selectedTx.status?.toLowerCase() === "pending" ? "text-[#B45309]" : "text-[#BA1A1A]"
                    }`}>
                      {selectedTx.status}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient Name</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedTx.patientName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient ID</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedTx.patientCode || selectedTx.patientId || "-"}</p>
                </div>

                {activeTab === "Lab Test" ? (
                  <>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Doctor Name</p>
                      <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">
                        {selectedTx.doctorName ? (selectedTx.doctorName.startsWith("Dr.") ? selectedTx.doctorName : `Dr. ${selectedTx.doctorName}`) : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Date</p>
                      <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">
                        {selectedTx.date ? new Date(selectedTx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}
                      </p>
                    </div>
                    
                    <div className="col-span-2 mt-1 border border-gray-100 rounded-lg overflow-hidden">
                      <div className="px-3 py-2 bg-[#F8FAFC] border-b border-gray-100">
                        <p className="text-[11px] font-bold text-[#061E8A] uppercase tracking-wider">Tests Breakdown</p>
                      </div>
                      {selectedTx.items && selectedTx.items.length > 0 ? (
                        <table className="w-full text-left">
                          <thead className="bg-[#F8FAFC]/50 text-gray-500 text-[10px] uppercase font-semibold">
                            <tr>
                              <th className="px-3 py-2">Test Name</th>
                              <th className="px-3 py-2 text-center">Qty</th>
                              <th className="px-3 py-2 text-right">Unit Price</th>
                              <th className="px-3 py-2 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {selectedTx.items.map((item, idx) => (
                              <tr key={idx} className="bg-white">
                                <td className="px-3 py-2.5 text-[13px] font-medium text-[#0F172A]">
                                  {item.testName}
                                  {item.testCode && <span className="block text-[11px] text-gray-400 font-normal">{item.testCode}</span>}
                                </td>
                                <td className="px-3 py-2.5 text-[13px] text-gray-600 text-center font-medium">{item.quantity || 1}</td>
                                <td className="px-3 py-2.5 text-[13px] text-gray-600 text-right">
                                  Rs. {Number(item.unitPrice || item.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="px-3 py-2.5 text-[13px] font-bold text-[#0F172A] text-right">
                                  Rs. {Number(item.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <table className="w-full text-left">
                          <thead className="bg-[#F8FAFC]/50 text-gray-500 text-[10px] uppercase font-semibold">
                            <tr>
                              <th className="px-3 py-2">Test Name</th>
                              <th className="px-3 py-2 text-center">Qty</th>
                              <th className="px-3 py-2 text-right">Unit Price</th>
                              <th className="px-3 py-2 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            <tr className="bg-white">
                              <td className="px-3 py-2.5 text-[13px] font-medium text-[#0F172A]">
                                {selectedTx.testName}
                                {selectedTx.testCode && <span className="block text-[11px] text-gray-400 font-normal">{selectedTx.testCode}</span>}
                              </td>
                              <td className="px-3 py-2.5 text-[13px] text-gray-600 text-center font-medium">1</td>
                              <td className="px-3 py-2.5 text-[13px] text-gray-600 text-right">
                                Rs. {Number(selectedTx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2.5 text-[13px] font-bold text-[#0F172A] text-right">
                                Rs. {Number(selectedTx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      )}
                    </div>
                  </>) : (
                  <>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Nurse Name</p>
                      <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">{selectedTx.nurseName || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Date</p>
                      <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">
                        {selectedTx.date ? new Date(selectedTx.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "N/A"}
                      </p>
                    </div>
                    
                    {/* Detailed Service Types / Items breakdown */}
                    <div className="col-span-2 mt-1 border border-gray-100 rounded-lg overflow-hidden">
                      <div className="px-3 py-2 bg-[#F8FAFC] border-b border-gray-100">
                        <p className="text-[11px] font-bold text-[#061E8A] uppercase tracking-wider">Services Breakdown</p>
                      </div>
                      {selectedTx.items && selectedTx.items.length > 0 ? (
                        <table className="w-full text-left">
                          <thead className="bg-[#F8FAFC]/50 text-gray-500 text-[10px] uppercase font-semibold">
                            <tr>
                              <th className="px-3 py-2">Service Name</th>
                              <th className="px-3 py-2 text-center">Qty</th>
                              <th className="px-3 py-2 text-right">Unit Price</th>
                              <th className="px-3 py-2 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {selectedTx.items.map((item, idx) => (
                              <tr key={idx} className="bg-white">
                                <td className="px-3 py-2.5 text-[13px] font-medium text-[#0F172A]">
                                  {item.serviceName}
                                  {item.notes && <span className="block text-[11px] text-gray-400 font-normal">{item.notes}</span>}
                                </td>
                                <td className="px-3 py-2.5 text-[13px] text-gray-600 text-center font-medium">{item.quantity || 1}</td>
                                <td className="px-3 py-2.5 text-[13px] text-gray-600 text-right">
                                  Rs. {Number(item.unitPrice || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="px-3 py-2.5 text-[13px] font-bold text-[#0F172A] text-right">
                                  Rs. {Number(item.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-3 bg-white">
                          <p className="text-[11px] font-semibold text-gray-400 uppercase">Service Type</p>
                          <p className="text-[14px] font-medium text-[#0F172A] mt-0.5">{selectedTx.serviceType || "General Nurse Service"}</p>
                        </div>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Payment Method</p>
                  <select 
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1 h-9 w-full px-2.5 border border-[#E2E8F0] rounded-lg text-[13px] font-medium bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A]"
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
                    className="mt-1 h-9 w-full px-2.5 border border-[#E2E8F0] rounded-lg text-[13px] font-medium bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A]"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <div className="col-span-2 border-t border-gray-100 pt-3 mt-1 flex justify-between items-center">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Total Amount</p>
                  <p className="text-[20px] font-bold text-[#001261]">
                    Rs. {Number(selectedTx.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 border-t border-gray-100 p-4 flex justify-end gap-3">
              <button 
                type="button"
                onClick={handlePrintInvoice}
                disabled={statusChoice !== "Paid"}
                className="flex items-center gap-2 px-5 py-2 rounded-lg border border-[#061E8A] bg-[#EFF6FF] text-[#061E8A] hover:bg-[#DBEAFE] font-bold text-sm transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileDown size={16} />
                <span>Print Invoice</span>
              </button>
              <button 
                type="button"
                onClick={handleMarkAsPaid}
                disabled={isSubmitting}
                className="px-5 py-2 bg-[#001261] rounded-lg text-sm font-bold text-white hover:opacity-90 transition disabled:bg-slate-400 cursor-pointer flex items-center gap-2"
              >
                {isSubmitting ? "Processing..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
