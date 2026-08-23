import React, { useState } from "react";
import { Search, ListFilter, Eye, X, FileDown } from "lucide-react";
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [statusChoice, setStatusChoice] = useState("Paid");

  const openViewModal = (tx) => {
    setSelectedInvoice(tx);
    setPaymentMethod(tx.paymentMethod && tx.paymentMethod !== "-" ? tx.paymentMethod : "Cash");
    setStatusChoice(tx.status || "Paid");
    setIsViewModalOpen(true);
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
                  <td className="px-6 py-4 text-[#454652] font-medium">{tx.paymentMethod || "-"}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center px-2.5 h-[22px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        tx.status?.toLowerCase() === "paid"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : tx.status?.toLowerCase() === "pending"
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {tx.status || "Pending"}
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

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredTransactions.length}
        rowsPerPage={rowsPerPage}
        onPageChange={(p) => setCurrentPage(p)}
        onRowsPerPageChange={(size) => { setRowsPerPage(size); setCurrentPage(1); }}
        rowsPerPageOptions={[5, 10, 20, 50]}
        itemLabel="INVOICES"
        className="rounded-b-[12px]"
      />

      {/* View Details Modal */}
      {isViewModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[540px] max-h-[90vh] flex flex-col overflow-hidden relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC] shrink-0">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Eye size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Transaction Details</h3>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B] cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                <div className="col-span-2 flex justify-between border-b border-gray-100 pb-3 mb-1">
                  <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Invoice ID</p>
                    <p className="text-[14px] font-bold text-[#0B1C30] mt-0.5">{selectedInvoice.invoiceId ? selectedInvoice.invoiceId.replace(/^INV/i, "INI") : "-"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-gray-400 uppercase">Status</p>
                    <p className={`text-[13px] font-bold mt-0.5 ${
                      selectedInvoice.status?.toLowerCase() === "paid" ? "text-[#15803D]" : "text-[#B45309]"
                    }`}>
                      {selectedInvoice.status || "Pending"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient Name</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedInvoice.patientName}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Patient ID</p>
                  <p className="text-[15px] font-bold text-[#0F172A] mt-0.5">{selectedInvoice.patientId || "-"}</p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Admit Date</p>
                  <p className="text-[13px] font-medium text-[#0F172A] mt-0.5">{selectedInvoice.admitDate || "-"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Discharge Date</p>
                  <p className="text-[13px] font-medium text-[#0F172A] mt-0.5">{selectedInvoice.dischargeDate || "-"}</p>
                </div>

                <div className="col-span-2">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Doctor In-Charge</p>
                  <p className="text-[13px] font-bold text-[#061E8A] mt-0.5">
                    {selectedInvoice.doctorIncharge ? (selectedInvoice.doctorIncharge.startsWith("Dr.") ? selectedInvoice.doctorIncharge : `Dr. ${selectedInvoice.doctorIncharge}`) : "N/A"}
                  </p>
                </div>

                {/* Room Charges Table */}
                <div className="col-span-2 border border-gray-100 rounded-lg overflow-hidden">
                  <div className="bg-[#F8FAFC] px-3 py-2 border-b border-gray-100 font-bold text-[11px] text-[#061E8A] uppercase">
                    Room Charge
                  </div>
                  <table className="w-full text-left">
                    <thead className="bg-[#F1F5F9]">
                      <tr>
                        <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase">Room Type</th>
                        <th className="px-3 py-2 text-[10px] font-semibold text-gray-500 uppercase text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(() => {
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

                        return parsedRoom.map((item, idx) => {
                          const isOT = (item.roomName || "").toLowerCase().includes("operation theater") || 
                                       (item.roomName || "").toLowerCase().includes("operation theatre");
                          return (
                            <tr key={idx} className="bg-white text-[13px]">
                              <td className="px-3 py-2.5 font-medium text-[#0F172A]">
                                {item.roomName || "General Ward Room"} {isOT ? "" : `x ${item.daysStayed || 1} day(s)`}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-[#0F172A] text-right">
                                Rs. {Number(item.total || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Nurse Services Table(s) */}
                {(() => {
                  let parsedNurse = [];
                  try {
                    if (selectedInvoice.nursingChargesJson) {
                      parsedNurse = JSON.parse(selectedInvoice.nursingChargesJson);
                    }
                  } catch (e) {}

                  const filteredNurse = parsedNurse.filter(svc => {
                    const cat = (svc.nurseCategory || "").toLowerCase();
                    const type = (svc.nurseType || "").toLowerCase();
                    const sName = (svc.serviceName || svc.serviceType || "").toLowerCase();
                    const details = (svc.details || "").toLowerCase();
                    return !cat.includes("dressing") && !type.includes("dressing") && !sName.includes("dressing nurse") && !details.includes("dressing nurse");
                  });

                  if (!filteredNurse || filteredNurse.length === 0) {
                    return (
                      <div className="col-span-2 border border-gray-100 rounded-lg overflow-hidden">
                        <div className="bg-[#F8FAFC] px-3 py-2 border-b border-gray-100 font-bold text-[11px] text-[#061E8A] uppercase">
                          Nurse Services
                        </div>
                        <div className="p-3 text-center text-xs text-gray-400 font-medium bg-white">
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

                <div>
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Payment Method</p>
                  <select 
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1 h-9 w-full px-2 border border-[#E2E8F0] rounded text-[13px] bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A]"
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
                    className="mt-1 h-9 w-full px-2 border border-[#E2E8F0] rounded text-[13px] bg-white outline-none focus:border-[#061E8A] transition-colors text-[#0F172A]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>

                <div className="col-span-2 border-t border-gray-100 pt-3 mt-1 flex justify-between items-center">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase">Total Amount</p>
                  <p className="text-[20px] font-bold text-[#061E8A]">
                    {(() => {
                      let roomSum = 0;
                      let parsedRoom = [];
                      try {
                        if (selectedInvoice.roomChargesJson) parsedRoom = JSON.parse(selectedInvoice.roomChargesJson);
                      } catch (e) {}
                      parsedRoom.forEach(r => { roomSum += Number(r.total || 0); });

                      let nurseSum = 0;
                      let parsedNurse = [];
                      try {
                        if (selectedInvoice.nursingChargesJson) parsedNurse = JSON.parse(selectedInvoice.nursingChargesJson);
                      } catch (e) {}
                      parsedNurse.forEach(n => {
                        const cat = (n.nurseCategory || "").toLowerCase();
                        const type = (n.nurseType || "").toLowerCase();
                        const sName = (n.serviceName || n.serviceType || "").toLowerCase();
                        const details = (n.details || "").toLowerCase();
                        if (!cat.includes("dressing") && !type.includes("dressing") && !sName.includes("dressing nurse") && !details.includes("dressing nurse")) {
                          nurseSum += Number(n.totalAmount || n.total || 0);
                        }
                      });

                      let otherSum = 0;
                      let parsedOther = [];
                      try {
                        if (selectedInvoice.otherChargesJson) parsedOther = JSON.parse(selectedInvoice.otherChargesJson);
                      } catch (e) {}
                      parsedOther.forEach(o => { otherSum += Number(o.total || o.amount || 0); });

                      const calculatedTotal = roomSum + nurseSum + otherSum;
                      const finalTotal = calculatedTotal > 0 ? calculatedTotal : (Number(selectedInvoice.totalAmount) || 0);
                      return `Rs. ${Number(finalTotal).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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
