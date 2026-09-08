import React, { useState } from "react";
import { Search, ListFilter, Eye, X, FileDown, ShieldCheck, AlertCircle, Plus, Ban } from "lucide-react";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import hospitalLogo from "../../../assets/healing_nest_logo.png";
import Swal from "../../../utils/customSwal.js";
import { getAuthHeaders } from "../services/receptionistService";
import Pagination from "../../../utils/pagination.jsx";

export default function InpatientBilling({ transactions, onUpdate, isLoading }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // View Invoice Modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [patientDetails, setPatientDetails] = useState(null);
  const [isLoadingPatient, setIsLoadingPatient] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [statusChoice, setStatusChoice] = useState("Paid");

  const openViewModal = async (tx) => {
    setSelectedInvoice(tx);
    const isRejected = tx.insuranceClaimStatus === "Rejected";
    const isPartiallyApproved = tx.insuranceClaimStatus === "Partially Approved";
    const initialMethod = (isRejected || isPartiallyApproved)
      ? (tx.paymentMethod === "Insurance" || !tx.paymentMethod || tx.paymentMethod === "-" ? "Cash" : tx.paymentMethod)
      : (tx.paymentMethod && tx.paymentMethod !== "-" ? tx.paymentMethod : "Cash");
    setPaymentMethod(initialMethod);
    let initialStatus = tx.status || "Paid";
    if (initialMethod === "Insurance" && initialStatus === "Pending" && !isRejected && !isPartiallyApproved) {
      initialStatus = "Insurance Pending";
    } else if (initialMethod !== "Insurance" && initialStatus === "Insurance Pending") {
      initialStatus = "Pending";
    }
    setStatusChoice(initialStatus);
    setPatientDetails(null);
    setIsViewModalOpen(true);

    const patId = tx.patientId || tx.patientCode;
    if (patId) {
      setIsLoadingPatient(true);
      try {
        const res = await fetch(`/api/patients/${patId}`, { headers: getAuthHeaders() });
        if (res.ok) {
          const data = await res.json();
          setPatientDetails(data);
        }
      } catch (e) {
        console.error("Error fetching patient details for billing", e);
      } finally {
        setIsLoadingPatient(false);
      }
    }
  };

  const handleCancelInsurance = async () => {
    if (!selectedInvoice) return;
    
    const result = await Swal.fire({
      title: "Cancel Insurance Claim?",
      text: "This will remove the claim request and revert payment method to Cash.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#DC2626",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Yes, Cancel Insurance"
    });

    if (!result.isConfirmed) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/receptionist/inpatient-billing/${selectedInvoice.invoiceId}/cancel-insurance`, {
        method: "POST",
        headers: getAuthHeaders()
      });
      if (res.ok) {
        Swal.fire({ title: "Insurance Cancelled", text: "Claim request removed. Payment reverted to Cash.", icon: "success", timer: 1500, showConfirmButton: false });
        setPaymentMethod("Cash");
        setStatusChoice("Pending");
        setSelectedInvoice(prev => prev ? ({ 
          ...prev, 
          paymentMethod: "Cash", 
          status: "Pending", 
          insuranceClaimStatus: null, 
          insuranceApprovedAmount: 0, 
          remainingBalance: 0 
        }) : prev);
        if (onUpdate) onUpdate();
      } else {
        throw new Error("Failed to cancel insurance");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Could not cancel insurance claim.", icon: "error", confirmButtonColor: "#001261" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSavePaymentStatus = async () => {
    if (!selectedInvoice) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/receptionist/inpatient-billing/${selectedInvoice.invoiceId}`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          paymentMethod: statusChoice === "Pending" && (paymentMethod === "-" || !paymentMethod) ? "-" : paymentMethod,
          status: statusChoice
        })
      });

      if (res.ok) {
        Swal.fire({ title: "Payment Saved", icon: "success", timer: 1500, showConfirmButton: false });
        setIsViewModalOpen(false);
        if (onUpdate) onUpdate();
      } else {
        throw new Error("Failed to save payment status");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: "Could not save payment.", icon: "error", confirmButtonColor: "#001261" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintInvoice = () => {
    if (!selectedInvoice) return;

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
    doc.text("INPATIENT PAYMENT INVOICE", pageWidth - 14, 25, { align: 'right' });
    doc.setFontSize(10);
    doc.text(`Date: ${todayStr}`, pageWidth - 14, 32, { align: 'right' });

    // Invoice Number
    doc.setFontSize(16);
    doc.setTextColor(30, 58, 138);
    doc.text(`Invoice ID: ${(selectedInvoice.invoiceId || selectedInvoice.id || "").replace(/^INV/i, "INI")}`, pageWidth - 14, 42, { align: 'right' });

    doc.line(14, 50, pageWidth - 14, 50);

    // Patient & Inpatient Details
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Billed To:", 14, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Patient Name: ${selectedInvoice.patientName || "—"}`, 14, 66);
    doc.text(`Patient ID: ${selectedInvoice.patientCode || selectedInvoice.patientId || selectedInvoice.patientRef || "—"}`, 14, 72);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text("Admission Details:", pageWidth / 2, 60);
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(`Admit Date: ${selectedInvoice.admitDate || "—"}`, pageWidth / 2, 66);
    doc.text(`Discharge Date: ${selectedInvoice.dischargeDate || "—"}`, pageWidth / 2, 72);
    const docIncharge = selectedInvoice.doctorIncharge ? (selectedInvoice.doctorIncharge.startsWith("Dr.") ? selectedInvoice.doctorIncharge : "Dr. " + selectedInvoice.doctorIncharge) : "Specialist Consultant";
    doc.text(`Doctor In-Charge: ${docIncharge}`, pageWidth / 2, 78);
    doc.text(`Time: ${timeStr}`, pageWidth / 2, 84);

    // 1. Room Charges parsing
    let parsedRoom = [];
    try {
      if (selectedInvoice.roomChargesJson) {
        parsedRoom = JSON.parse(selectedInvoice.roomChargesJson);
      }
    } catch (e) {}
    if (!parsedRoom || parsedRoom.length === 0) {
      const roomName = selectedInvoice.ward?.toUpperCase().includes("ICU") ? "ICU Room" : "General Ward Room";
      const days = 1;
      const chargePerDay = roomName === "ICU Room" ? 10000 : 5000;
      parsedRoom = [{ roomName, chargePerDay, daysStayed: days, total: chargePerDay * days }];
    }

    // 2. Nurse Services parsing
    let parsedNurse = [];
    try {
      if (selectedInvoice.nursingChargesJson) {
        parsedNurse = JSON.parse(selectedInvoice.nursingChargesJson);
      }
    } catch (e) {}

    // Table rows
    const tableBody = [];
    let grandTotal = 0;

    // Add Room Charges
    parsedRoom.forEach(r => {
      const isOT = (r.roomName || "").toLowerCase().includes("operation theater") || (r.roomName || "").toLowerCase().includes("operation theatre");
      const name = `${r.roomName || "Ward Room"}${isOT ? "" : ` (x ${r.daysStayed || 1} day(s))`}`;
      const qty = String(r.daysStayed || 1);
      const unitRate = Number(r.chargePerDay || r.total || 0).toFixed(2);
      const total = Number(r.total || 0);
      grandTotal += total;
      tableBody.push([name, qty, unitRate, total.toFixed(2)]);
    });

    // Add Nurse Services (Staff Nurse or ICU Nurse only)
    const isDressingNurseSvc = (n) => {
      const cat = (n.nurseCategory || "").toLowerCase();
      const type = (n.nurseType || "").toLowerCase();
      const sName = (n.serviceName || n.serviceType || "").toLowerCase();
      const details = (n.details || "").toLowerCase();
      return cat.includes("dressing") || type.includes("dressing") || sName.includes("dressing nurse") || details.includes("dressing nurse");
    };

    parsedNurse.filter(n => !isDressingNurseSvc(n)).forEach(n => {
      const name = `${n.serviceName || "Nurse Service"}${n.nurseName ? ` (${n.nurseName})` : ""}`;
      const qty = String(n.quantity || 1);
      const unitPrice = Number(n.unitPrice || 0).toFixed(2);
      const total = Number(n.totalAmount || (n.quantity || 1) * (n.unitPrice || 0));
      grandTotal += total;
      tableBody.push([name, qty, unitPrice, total.toFixed(2)]);
    });

    // grandTotal is the exact sum of all line items (Room Charges + Nurse Services + Other Charges)

    doc.autoTable({
      startY: 94,
      head: [['Charge Description', 'Qty / Days', 'Rate (Rs.)', 'Total (Rs.)']],
      body: tableBody,
      foot: [['Total Amount', '', '', grandTotal.toFixed(2)]],
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] }
    });

    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(10);
    doc.text(`Payment Method: ${paymentMethod || selectedInvoice.paymentMethod || "Cash"}`, 14, finalY);
    doc.text(`Payment Status: ${statusChoice.toUpperCase()}`, 14, finalY + 6);

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("Thank you for choosing Healing Nest Care.", pageWidth / 2, 280, { align: 'center' });

    doc.save(`Inpatient_Invoice_${(selectedInvoice.patientName || "Patient").replace(/\s+/g, '_')}_${(selectedInvoice.invoiceId || selectedInvoice.id || "").replace(/^INV/i, "INI")}.pdf`);
  };

  const displayTransactions = transactions || [];

  const filteredTransactions = displayTransactions.filter(tx => {
    const invFormatted = (tx.invoiceId || "").replace(/^INV/i, "INI").toLowerCase();
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.invoiceId?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          invFormatted.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || (tx.status && tx.status.toLowerCase() === statusFilter.toLowerCase());
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredTransactions.length / rowsPerPage) || 1;
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="lg:col-span-12 bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm flex flex-col">
      <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px] font-['Poppins',sans-serif]">Inpatients Billing</h2>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search Bar */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13.5} />
            <input
              type="text"
              placeholder="Search by ID or Patient..."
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
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50">
                <button onClick={() => { setStatusFilter("All"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "All" ? "bg-gray-100 text-[#061E8A]" : "text-gray-700 hover:bg-gray-50"}`}>All Statuses</button>
                <button onClick={() => { setStatusFilter("Paid"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Paid" ? "bg-gray-100 text-emerald-600" : "text-gray-700 hover:bg-gray-50"}`}>Paid</button>
                <button onClick={() => { setStatusFilter("Pending"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Pending" ? "bg-gray-100 text-amber-600" : "text-gray-700 hover:bg-gray-50"}`}>Pending</button>
                <button onClick={() => { setStatusFilter("Insurance Pending"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Insurance Pending" ? "bg-gray-100 text-purple-600" : "text-gray-700 hover:bg-gray-50"}`}>Insurance Pending</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto overflow-y-auto max-h-[837px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider font-['Poppins',sans-serif] whitespace-nowrap">
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Invoice ID</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Patient Name</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Admit Date</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Discharge Date</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Total Amount</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Method</th>
              <th className="px-6 py-3.5 font-bold whitespace-nowrap">Status</th>
              <th className="px-3 py-3.5 font-bold text-center whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-sm text-gray-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin"></div>
                    Loading inpatient bills...
                  </div>
                </td>
              </tr>
            ) : paginatedTransactions.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                  No inpatient billing records found.
                </td>
              </tr>
            ) : (
              paginatedTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-[14px]">
                  <td className="px-6 py-4 text-[#454652] font-semibold">{tx.invoiceId ? tx.invoiceId.replace(/^INV/i, "INI") : "-"}</td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30]">{tx.patientName}</td>
                  <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                    {tx.admitDate ? new Date(tx.admitDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-"}
                  </td>
                  <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                    {tx.dischargeDate ? new Date(tx.dischargeDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-"}
                  </td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30] whitespace-nowrap">
                    {(() => {
                      let roomSum = 0;
                      try {
                        if (tx.roomChargesJson) JSON.parse(tx.roomChargesJson).forEach(r => { roomSum += Number(r.total || 0); });
                      } catch (e) {}

                      let nurseSum = 0;
                      try {
                        if (tx.nursingChargesJson) {
                          JSON.parse(tx.nursingChargesJson).forEach(n => {
                            const cat = (n.nurseCategory || "").toLowerCase();
                            const type = (n.nurseType || "").toLowerCase();
                            const sName = (n.serviceName || n.serviceType || "").toLowerCase();
                            const details = (n.details || "").toLowerCase();
                            if (!cat.includes("dressing") && !type.includes("dressing") && !sName.includes("dressing nurse") && !details.includes("dressing nurse")) {
                              nurseSum += Number(n.totalAmount || n.total || 0);
                            }
                          });
                        }
                      } catch (e) {}

                      let otherSum = 0;
                      try {
                        if (tx.otherChargesJson) JSON.parse(tx.otherChargesJson).forEach(o => { otherSum += Number(o.total || o.amount || 0); });
                      } catch (e) {}

                      const calcTotal = roomSum + nurseSum + otherSum;
                      const displayTotal = calcTotal > 0 ? calcTotal : (Number(tx.totalAmount) || 0);
                      return displayTotal > 0
                        ? `Rs. ${Number(displayTotal).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : "-";
                    })()}
                  </td>
                  <td className="px-6 py-4 text-[#454652] font-medium whitespace-nowrap">
                    {tx.paymentMethod === "Insurance" ? (
                      <div>
                        <span>Insurance</span>
                        {tx.insuranceClaimStatus === "Approved" && (
                          <span className="block text-[11px] text-gray-500 font-normal leading-tight mt-0.5">(Full)</span>
                        )}
                        {tx.insuranceClaimStatus === "Partially Approved" && (
                          <span className="block text-[11px] text-gray-500 font-normal leading-tight mt-0.5">(Partially)</span>
                        )}
                      </div>
                    ) : (
                      tx.paymentMethod || "-"
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center min-w-[64px] px-2.5 h-[22px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        tx.status?.toLowerCase() === "paid"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : tx.status?.toLowerCase() === "insurance pending"
                          ? "bg-[#F3E8FF] text-[#7E22CE] border border-[#7E22CE]/20"
                          : tx.status?.toLowerCase() === "pending"
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {tx.status?.toLowerCase() === "insurance pending" ? "INS PENDING" : (tx.status || "Pending")}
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

      {/* Pagination Controls */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={filteredTransactions.length}
        itemsPerPage={rowsPerPage}
        onRowsPerPageChange={(newRows) => {
          setRowsPerPage(newRows);
          setCurrentPage(1);
        }}
        rowsPerPageOptions={[5, 10, 20, 50]}
      />

      {/* View & Edit Invoice Modal */}
      {isViewModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] shadow-2xl max-w-[650px] w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div>
                <h3 className="text-[18px] font-bold text-[#0B1C30]">
                  Invoice Details - {(selectedInvoice.invoiceId || selectedInvoice.id || "").replace(/^INV/i, "INI")}
                </h3>
                <p className="text-xs text-gray-500 font-medium">Patient: {selectedInvoice.patientName} ({selectedInvoice.patientCode || selectedInvoice.patientId})</p>
              </div>
              <button 
                onClick={() => setIsViewModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition text-[#64748B] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Admit Date</p>
                  <p className="text-[13px] font-bold text-[#0F172A] mt-0.5">{selectedInvoice.admitDate || "-"}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Discharge Date</p>
                  <p className="text-[13px] font-bold text-[#0F172A] mt-0.5">{selectedInvoice.dischargeDate || "-"}</p>
                </div>
                <div className="col-span-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Doctor In-Charge</p>
                  <p className="text-[13px] font-bold text-[#0F172A] mt-0.5">{selectedInvoice.doctorIncharge || "-"}</p>
                </div>

                {/* Room Charges Table */}
                {(() => {
                  let parsedRoom = [];
                  try {
                    if (selectedInvoice.roomChargesJson) parsedRoom = JSON.parse(selectedInvoice.roomChargesJson);
                  } catch (e) {}

                  if (parsedRoom.length === 0) return null;

                  return (
                    <div className="col-span-2 border border-gray-100 rounded-lg overflow-hidden">
                      <div className="bg-[#F8FAFC] px-3 py-2 border-b border-gray-100">
                        <span className="font-bold text-[11px] text-[#061E8A] uppercase">Room / Ward Charges</span>
                      </div>
                      <table className="w-full text-left">
                        <thead className="bg-[#F1F5F9]">
                          <tr>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase">Room Name</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-right">Rate / Day</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-center">Days</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {parsedRoom.map((r, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 text-[13px]">
                              <td className="px-3 py-2 font-medium text-[#0F172A]">{r.roomName || "Ward Room"}</td>
                              <td className="px-3 py-2 text-right text-gray-600">
                                Rs. {Number(r.chargePerDay || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2 text-center text-gray-600 font-semibold">{r.daysStayed || 1}</td>
                              <td className="px-3 py-2 text-right font-bold text-[#0F172A]">
                                Rs. {Number(r.total || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                {/* Nurse Services Tables */}
                {(() => {
                  let parsedNurse = [];
                  try {
                    if (selectedInvoice.nursingChargesJson) {
                      parsedNurse = JSON.parse(selectedInvoice.nursingChargesJson);
                    }
                  } catch (e) {}

                  const filteredNurse = parsedNurse.filter(n => {
                    const cat = (n.nurseCategory || "").toLowerCase();
                    const type = (n.nurseType || "").toLowerCase();
                    const sName = (n.serviceName || n.serviceType || "").toLowerCase();
                    const details = (n.details || "").toLowerCase();
                    return !cat.includes("dressing") && !type.includes("dressing") && !sName.includes("dressing nurse") && !details.includes("dressing nurse");
                  });

                  if (filteredNurse.length === 0) {
                    return (
                      <div className="col-span-2 border border-gray-100 rounded-lg overflow-hidden">
                        <div className="bg-[#F8FAFC] px-3 py-2 border-b border-gray-100 flex justify-between items-center">
                          <span className="font-bold text-[11px] text-[#061E8A] uppercase">Nurse Services</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded border uppercase bg-gray-100 text-gray-500 border-gray-200">
                            NONE
                          </span>
                        </div>
                        <div className="p-4 text-center text-xs text-gray-400 bg-white">
                          No nurse services added.
                        </div>
                      </div>
                    );
                  }

                  const icuServices = [];
                  const staffServices = [];

                  filteredNurse.forEach((svc) => {
                    const rawType = (svc.nurseType || "").toUpperCase();
                    const nurseName = (svc.nurseName || "").toUpperCase();
                    const nurseId = (svc.nurseId || "").toUpperCase();

                    const isIcu = rawType === "ICU" || 
                                  rawType.includes("ICU") || 
                                  nurseName.includes("VIBHUSH") || 
                                  nurseName.includes("SHUT") ||
                                  nurseId === "HMS-NUR-004" || 
                                  nurseId === "HMS-NUR-009" ||
                                  (svc.serviceName || "").toUpperCase().includes("ICU");

                    if (isIcu) {
                      icuServices.push(svc);
                    } else {
                      staffServices.push(svc);
                    }
                  });

                  const renderNurseTable = (services, badgeText, badgeStyle) => (
                    <div className="col-span-2 border border-gray-100 rounded-lg overflow-hidden">
                      <div className="bg-[#F8FAFC] px-3 py-2 border-b border-gray-100 flex justify-between items-center">
                        <span className="font-bold text-[11px] text-[#061E8A] uppercase">Nurse Services</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${badgeStyle}`}>
                          {badgeText}
                        </span>
                      </div>
                      <table className="w-full text-left">
                        <thead className="bg-[#F1F5F9]">
                          <tr>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase">Service Name</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase">Nurse Name</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-right">Unit Price</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-center">Qty</th>
                            <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {services.map((svc, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 text-[13px]">
                              <td className="px-3 py-2 font-medium text-[#0F172A]">{svc.serviceName || "-"}</td>
                              <td className="px-3 py-2 text-gray-600 font-medium">{svc.nurseName || "-"}</td>
                              <td className="px-3 py-2 text-right text-gray-600">
                                Rs. {Number(svc.unitPrice || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="px-3 py-2 text-center text-gray-600 font-semibold">{svc.quantity || 1}</td>
                              <td className="px-3 py-2 text-right font-bold text-[#0F172A]">
                                Rs. {Number(svc.totalAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );

                  return (
                    <div className="col-span-2 space-y-3">
                      {icuServices.length > 0 && renderNurseTable(icuServices, "ICU", "bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/20")}
                      {staffServices.length > 0 && renderNurseTable(staffServices, "STAFF", "bg-[#E0E7FF] text-[#3730A3] border-[#3730A3]/20")}
                    </div>
                  );
                })()}

                {/* Insurance Policy Status Card in Modal */}
                {selectedInvoice?.insuranceClaimStatus === "Partially Approved" ? (
                  <div className="col-span-2 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg p-3.5 space-y-2">
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-gray-600 font-medium">Total Inpatient Bill:</span>
                      <span className="font-bold text-gray-900">Rs. {Number(selectedInvoice.totalAmount || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[12px]">
                      <span className="text-emerald-700 font-medium">Insurance Approved:</span>
                      <span className="font-bold text-emerald-700">- Rs. {Number(selectedInvoice.insuranceApprovedAmount || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[13px] pt-1.5 border-t border-emerald-200/80 font-bold">
                      <span className="text-gray-800">Remaining Balance (Patient):</span>
                      <span className="text-[#061E8A] text-[15px]">
                        Rs. {(Number(selectedInvoice.remainingBalance !== undefined && selectedInvoice.remainingBalance !== null ? selectedInvoice.remainingBalance : (selectedInvoice.totalAmount - (selectedInvoice.insuranceApprovedAmount || 0)))).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (paymentMethod === "Insurance" || selectedInvoice?.paymentMethod === "Insurance") && (
                  <div className="col-span-2">
                    {isLoadingPatient ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-gray-500 flex items-center gap-2">
                        <div className="w-3.5 h-3.5 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin"></div>
                        Checking patient insurance policy...
                      </div>
                    ) : patientDetails?.insuranceProvider ? (
                      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <ShieldCheck size={20} className="text-purple-700 shrink-0" />
                          <div>
                            <p className="text-[13px] font-bold text-purple-900 leading-tight">
                              {patientDetails.insuranceProvider}
                            </p>
                            <p className="text-[11px] text-purple-700 font-medium">
                              Policy: <span className="font-bold">{patientDetails.insurancePolicyNumber || "VERIFIED"}</span>
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded uppercase">
                          Verified Policy
                        </span>
                      </div>
                    ) : (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2.5">
                        <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-[12px] font-bold text-amber-900 leading-tight">No Insurance Policy Found</p>
                          <p className="text-[11px] text-amber-700 mt-0.5 mb-2 leading-tight">
                            Patient does not have an active insurance policy on record.
                          </p>
                          <a 
                            href={`/receptionist/insurance?patientId=${selectedInvoice.patientId || selectedInvoice.patientCode}&invoiceId=${selectedInvoice.invoiceId}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-[11px] font-bold rounded transition shadow-xs cursor-pointer"
                          >
                            <Plus size={13} /> Add Insurance Policy
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">
                    {selectedInvoice?.insuranceClaimStatus === "Partially Approved" ? "Patient Payment Method" : "Payment Method"}
                  </p>
                  {paymentMethod === "Insurance" && statusChoice === "Insurance Pending" ? (
                    <div className="mt-1 h-9 w-full px-3 border border-[#E2E8F0] rounded text-[13px] bg-[#F8FAFC] text-[#0F172A] font-semibold flex items-center justify-between cursor-not-allowed">
                      <span>Insurance</span>
                    </div>
                  ) : (
                    <>
                      <select 
                        value={paymentMethod}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPaymentMethod(val);
                          if (val === "Insurance") {
                            setStatusChoice("Insurance Pending");
                          } else {
                            if (statusChoice === "Insurance Pending") {
                              setStatusChoice("Pending");
                            }
                          }
                        }}
                        className="mt-1 h-9 w-full px-2 border border-[#E2E8F0] rounded text-[13px] bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A] cursor-pointer"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        {selectedInvoice?.insuranceClaimStatus !== "Rejected" && selectedInvoice?.insuranceClaimStatus !== "Partially Approved" && (
                          <option value="Insurance">Insurance</option>
                        )}
                      </select>
                      {selectedInvoice?.insuranceClaimStatus === "Rejected" && (
                        <p className="mt-1.5 text-[11px] font-semibold text-red-600">
                          Insurance Request Rejected
                        </p>
                      )}
                      {selectedInvoice?.insuranceClaimStatus === "Partially Approved" && (
                        <p className="mt-1 text-[11px] font-medium text-emerald-700">
                          For remaining balance Rs. {(Number(selectedInvoice.remainingBalance !== undefined && selectedInvoice.remainingBalance !== null ? selectedInvoice.remainingBalance : (selectedInvoice.totalAmount - (selectedInvoice.insuranceApprovedAmount || 0)))).toFixed(2)}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Status</p>
                  <select 
                    value={statusChoice}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "Cancel Insurance Request") {
                        handleCancelInsurance();
                        return;
                      }
                      setStatusChoice(val);
                    }}
                    className="mt-1 h-9 w-full px-2 border border-[#E2E8F0] rounded text-[13px] bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A] cursor-pointer"
                  >
                    {paymentMethod === "Insurance" && statusChoice === "Insurance Pending" ? (
                      <>
                        <option value="Insurance Pending">Insurance Pending</option>
                        <option value="Cancel Insurance Request">Cancel Insurance Request</option>
                      </>
                    ) : selectedInvoice?.insuranceClaimStatus === "Partially Approved" ? (
                      <>
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                        <option value="Cancel Insurance Request">Cancel Insurance Request</option>
                      </>
                    ) : (
                      <>
                        <option value="Pending">Pending</option>
                        <option value="Paid">Paid</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="col-span-2 border-t border-gray-100 pt-3 mt-1 flex justify-between items-center">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">
                      {selectedInvoice?.insuranceClaimStatus === "Partially Approved" ? "Patient Remaining Payable" : "Total Amount"}
                    </p>
                    {selectedInvoice?.insuranceClaimStatus === "Partially Approved" && (
                      <span className="text-[11px] text-gray-400">
                        Total Bill: Rs. {Number(selectedInvoice.totalAmount || 0).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <p className="text-[20px] font-bold text-[#061E8A]">
                    {(() => {
                      if (selectedInvoice?.insuranceClaimStatus === "Partially Approved") {
                        const rem = selectedInvoice.remainingBalance !== undefined && selectedInvoice.remainingBalance !== null
                          ? Number(selectedInvoice.remainingBalance)
                          : (Number(selectedInvoice.totalAmount || 0) - Number(selectedInvoice.insuranceApprovedAmount || 0));
                        return `Rs. ${rem.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                      }
                      return `Rs. ${Number(selectedInvoice?.totalAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                    })()}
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
                onClick={handleSavePaymentStatus}
                disabled={isSubmitting}
                className="px-5 py-2 bg-[#061E8A] rounded-lg text-sm font-bold text-white hover:opacity-90 transition disabled:bg-slate-400 cursor-pointer flex items-center gap-2"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
