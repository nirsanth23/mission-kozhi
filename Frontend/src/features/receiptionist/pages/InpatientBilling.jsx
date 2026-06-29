import React, { useState, useEffect } from "react";
import { Search, ListFilter, FileText, X, ShieldCheck, CheckCircle2, Clock, AlertCircle, Building, Activity } from "lucide-react";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function InpatientBilling({ transactions, onUpdate, isLoading }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  // View Invoice Modal states
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [patientDetails, setPatientDetails] = useState(null);
  const [isLoadingPatient, setIsLoadingPatient] = useState(false);
  const [insuranceDecision, setInsuranceDecision] = useState("Self-Pay"); // "Self-Pay" or "Use Insurance"

  const openViewModal = async (tx) => {
    setSelectedInvoice(tx);
    setPaymentMethod("Cash");
    setInsuranceDecision("Self-Pay");
    setIsViewModalOpen(true);
    setPatientDetails(null);



    setIsLoadingPatient(true);
    try {
      const res = await fetch(`/api/patients/${tx.patientId}`, { headers: getAuthHeaders() });
      if (res.ok) {
        setPatientDetails(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingPatient(false);
    }
  };




  const handlePayment = async () => {
    if (!selectedInvoice) return;
    
    setIsSubmitting(true);



    if (insuranceDecision === "Use Insurance") {
      try {
        const res = await fetch(`/api/receptionist/inpatient-billing/${selectedInvoice.invoiceId}/use-insurance`, {
          method: "POST",
          headers: getAuthHeaders()
        });

        if (res.ok) {
          Swal.fire({ title: "Success", text: "Insurance claim has been generated.", icon: "success", timer: 1500, showConfirmButton: false });
          setIsViewModalOpen(false);
          onUpdate();
        } else {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to use insurance");
        }
      } catch (err) {
        console.error(err);
        Swal.fire({ title: "Error", text: err.message, icon: "error", confirmButtonColor: "#061E8A" });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      const res = await fetch(`/api/receptionist/inpatient-billing/${selectedInvoice.invoiceId}/pay`, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ paymentMethod })
      });

      if (res.ok) {
        Swal.fire({ title: "Payment Successful", text: "The bill has been marked as Paid.", icon: "success", timer: 1500, showConfirmButton: false });
        setIsViewModalOpen(false);
        onUpdate();
      } else {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to process payment");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({ title: "Error", text: err.message, icon: "error", confirmButtonColor: "#061E8A" });
    } finally {
      setIsSubmitting(false);
    }
  };



  const displayTransactions = transactions || [];

  const filteredTransactions = displayTransactions.filter(tx => {
    const matchesSearch = (tx.patientName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                          (tx.invoiceId?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || (tx.status && tx.status.toLowerCase() === statusFilter.toLowerCase());
    return matchesSearch && matchesStatus;
  });

  const parseJsonSafe = (jsonStr) => {
    if (!jsonStr) return [];
    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      return [];
    }
  };

  return (
    <div className="lg:col-span-12 bg-white border border-[#C5C5D4] rounded-[12px] shadow-sm flex flex-col">
      <div className="p-6 border-b border-[#C5C5D4] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0B1C30] leading-[28px]">Inpatient Billing Records</h2>
          <p className="text-[13px] text-gray-500 mt-1">Generated automatically upon patient discharge.</p>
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
                <button onClick={() => { setStatusFilter("Insurance Pending"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Insurance Pending" ? "bg-gray-100 text-purple-600" : "text-gray-700 hover:bg-gray-50"}`}>Insurance Pending</button>
                <button onClick={() => { setStatusFilter("Awaiting Patient Payment"); setIsFilterDropdownOpen(false); }} className={`w-full text-left px-4 py-2 text-xs font-semibold ${statusFilter === "Awaiting Patient Payment" ? "bg-gray-100 text-blue-600" : "text-gray-700 hover:bg-gray-50"}`}>Awaiting Patient Payment</button>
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
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Admit Date</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Discharge Date</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Total Amount</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Method</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider">Status</th>
              <th className="px-6 py-4 text-[12px] font-semibold tracking-wider text-center">Action</th>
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
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan="8" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                  No inpatient billing records found.
                </td>
              </tr>
            ) : (
              filteredTransactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors text-[13px]">
                  <td className="px-6 py-4 font-bold text-[#061E8A]">{tx.invoiceId}</td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30]">{tx.patientName}</td>
                  <td className="px-6 py-4 text-gray-600">{tx.admitDate ? tx.admitDate.split(" ")[0] : "-"}</td>
                  <td className="px-6 py-4 text-gray-600">{tx.dischargeDate ? tx.dischargeDate.split(" ")[0] : "-"}</td>
                  <td className="px-6 py-4 font-semibold text-[#0B1C30]">
                    Rs. {tx.totalAmount?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-[#454652] font-medium">{tx.paymentMethod}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center justify-center px-2.5 h-[22px] rounded-full text-[10px] font-bold uppercase tracking-wide ${
                        tx.status === "Paid"
                          ? "bg-[#DCFCE7] text-[#15803D]"
                          : tx.status === "Pending"
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : tx.status === "Insurance Pending"
                          ? "bg-purple-100 text-purple-700"
                          : tx.status === "Awaiting Patient Payment"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => openViewModal(tx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] text-[12px] font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <FileText size={14} className="text-[#061E8A]" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Invoice Modal */}
      {isViewModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[800px] max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#061E8A]/10 flex items-center justify-center">
                  <FileText size={20} className="text-[#061E8A]" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-[#0F172A]">Detailed Invoice</h3>
                  <p className="text-[12px] text-gray-500 font-medium">Invoice #{selectedInvoice.invoiceId}</p>
                </div>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-200 transition text-[#64748B] cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto bg-white flex-1 space-y-6">
              {/* Patient Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-1">Patient Name</p>
                  <p className="text-[13px] font-bold text-gray-900">{selectedInvoice.patientName}</p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-1">Patient ID</p>
                  <p className="text-[13px] font-bold text-gray-900">{selectedInvoice.patientId}</p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-1">Admit Date</p>
                  <p className="text-[13px] font-bold text-gray-900">{selectedInvoice.admitDate?.split(" ")[0]}</p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wider mb-1">Discharge Date</p>
                  <p className="text-[13px] font-bold text-gray-900">{selectedInvoice.dischargeDate?.split(" ")[0]}</p>
                </div>
              </div>

              {/* Room Charges */}
              <div>
                <h4 className="text-[14px] font-bold text-[#061E8A] mb-3 flex items-center gap-2">
                  <Building size={16} /> Room Charges
                </h4>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[13px] table-fixed">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                      <tr>
                        <th className="px-4 py-2 w-[40%]">Ward Name</th>
                        <th className="px-4 py-2 text-right w-[20%]">Charge/Day</th>
                        <th className="px-4 py-2 text-center w-[20%]">Days Stayed</th>
                        <th className="px-4 py-2 text-right w-[20%]">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {parseJsonSafe(selectedInvoice.roomChargesJson).map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-medium">{item.wardName}</td>
                          <td className="px-4 py-2.5 text-right">Rs. {item.chargePerDay?.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-center">{item.daysStayed}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-gray-900">Rs. {item.total?.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Doctor Charges */}
              <div>
                <h4 className="text-[14px] font-bold text-[#061E8A] mb-3 flex items-center gap-2">
                  <ShieldCheck size={16} /> Doctor Charges
                </h4>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[13px] table-fixed">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                      <tr>
                        <th className="px-4 py-2 w-[40%]">Doctor & Charge</th>
                        <th className="px-4 py-2 text-right w-[20%]">Unit Price</th>
                        <th className="px-4 py-2 text-center w-[20%]">Qty</th>
                        <th className="px-4 py-2 text-right w-[20%]">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {parseJsonSafe(selectedInvoice.doctorChargesJson).map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-medium">
                            <div className="text-[#061E8A] font-bold">{item.chargeName}</div>
                            {item.doctorName && <div className="text-gray-500 text-[11px] font-normal">{item.doctorName}</div>}
                          </td>
                          <td className="px-4 py-2.5 text-right">Rs. {item.unitPrice?.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-center">{item.quantity}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-gray-900">Rs. {item.total?.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Nursing Charges */}
              <div>
                <h4 className="text-[14px] font-bold text-[#061E8A] mb-3 flex items-center gap-2">
                  <Activity size={16} /> Nursing Charges
                </h4>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[13px] table-fixed">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                      <tr>
                        <th className="px-4 py-2 w-[40%]">Nurse & Service</th>
                        <th className="px-4 py-2 text-right w-[20%]">Unit Price</th>
                        <th className="px-4 py-2 text-center w-[20%]">Qty</th>
                        <th className="px-4 py-2 text-right w-[20%]">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {parseJsonSafe(selectedInvoice.nursingChargesJson).map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-medium">
                            <div className="text-[#061E8A] font-bold">{item.serviceName}</div>
                            {item.nurseNames && item.nurseNames.length > 0 && (
                              <div className="text-gray-500 text-[11px] font-normal">{item.nurseNames.join(", ")}</div>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">Rs. {item.unitPrice?.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-center">{item.quantity}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-gray-900">Rs. {item.total?.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

            {/* Payment Section & Summary */}
            <div className="bg-gray-50 border-t border-gray-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              
              {/* Left Side: Payment Controls */}
              <div className="flex-1 w-full">
                {selectedInvoice.status === "Paid" ? (
                  <div className="bg-[#DCFCE7] border border-[#BBF7D0] rounded-xl p-4 flex items-center gap-3">
                    <CheckCircle2 className="text-[#15803D]" size={24} />
                    <div>
                      <p className="text-[#15803D] font-bold text-[14px]">Payment Completed</p>
                      <p className="text-[#166534] text-[12px] mt-0.5">Paid via {selectedInvoice.paymentMethod}</p>
                    </div>
                  </div>
                ) : selectedInvoice.status === "Insurance Pending" ? (
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <Clock className="text-purple-600" size={24} />
                      <div>
                        <p className="text-purple-700 font-bold text-[14px]">Insurance Claim Pending</p>
                        <p className="text-purple-600 text-[12px] mt-0.5">Waiting for insurance provider approval.</p>
                      </div>
                    </div>

                  </div>
                ) : isLoadingPatient ? (
                  <div className="flex items-center gap-2 text-gray-500 text-[13px]">
                    <div className="w-4 h-4 rounded-full border-2 border-[#061E8A] border-t-transparent animate-spin"></div>
                    Checking patient details...
                  </div>
                ) : (
                  <div className="space-y-4 max-w-[350px]">
                    {patientDetails?.insuranceProvider ? (
                      <div className="bg-white border border-gray-200 p-3 rounded-xl shadow-sm">
                        <label className="text-[12px] font-bold text-gray-700 uppercase block mb-2">Payment Option</label>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setInsuranceDecision("Self-Pay")}
                            className={`flex-1 py-2 px-3 text-[13px] font-semibold rounded-lg border transition ${insuranceDecision === "Self-Pay" ? "bg-[#061E8A] text-white border-[#061E8A]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"}`}
                          >
                            Self-Pay
                          </button>
                          <button 
                            onClick={() => setInsuranceDecision("Use Insurance")}
                            className={`flex-1 py-2 px-3 text-[13px] font-semibold rounded-lg border transition flex items-center justify-center gap-1.5 ${insuranceDecision === "Use Insurance" ? "bg-purple-600 text-white border-purple-600" : "bg-white text-purple-600 border-purple-200 hover:bg-purple-50"}`}
                          >
                            <ShieldCheck size={14} /> Use Insurance
                          </button>
                        </div>
                        {insuranceDecision === "Use Insurance" && (
                          <p className="text-[11px] text-gray-500 mt-2 leading-tight">
                            Status will change to "Insurance Pending" and a claim will be automatically created for {patientDetails.insuranceProvider}.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl shadow-sm flex items-start gap-3">
                        <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={16} />
                        <div>
                          <p className="text-[13px] font-bold text-amber-800">No Insurance Found</p>
                          <p className="text-[11px] text-amber-700 mt-0.5 mb-2 leading-tight">
                            Patient does not have insurance details saved.
                          </p>
                          <a 
                            href={`/receptionist/insurance?patientId=${selectedInvoice.patientId}&invoiceId=${selectedInvoice.invoiceId}`}
                            className="inline-flex px-3 py-1.5 bg-white text-amber-700 border border-amber-300 hover:bg-amber-100 font-bold text-[11px] rounded transition"
                          >
                            Add Insurance First
                          </a>
                        </div>
                      </div>
                    )}

                    {insuranceDecision === "Self-Pay" ? (
                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1 block">Payment Method</label>
                          <select 
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-[13px] focus:ring-2 focus:ring-[#061E8A] outline-none"
                          >
                            <option value="Cash">Cash</option>
                            <option value="Card">Card</option>
                          </select>
                        </div>
                        <button 
                          onClick={handlePayment}
                          disabled={isSubmitting}
                          className="w-full h-10 bg-[#061E8A] hover:bg-[#0A2BA8] disabled:bg-gray-400 text-white font-bold rounded-lg text-[13px] transition-colors shadow-sm"
                        >
                          {isSubmitting ? "Processing..." : `Save Payment (Rs. ${selectedInvoice.remainingBalance?.toFixed(2)})`}
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={handlePayment}
                        disabled={isSubmitting}
                        className="w-full h-10 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white font-bold rounded-lg text-[13px] transition-colors shadow-sm flex items-center justify-center gap-2"
                      >
                        <ShieldCheck size={16} /> {isSubmitting ? "Processing..." : `Submit Claim (Rs. ${selectedInvoice.remainingBalance?.toFixed(2)})`}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Right Side: Bill Summary */}
              <div className="w-full md:w-[350px] space-y-2">
                <div className="flex justify-between items-center text-[13px] text-gray-600 font-medium">
                  <span>Total Bill Amount</span>
                  <span>Rs. {selectedInvoice.totalAmount?.toFixed(2)}</span>
                </div>
                {selectedInvoice.insuranceApprovedAmount > 0 && (
                  <div className="flex justify-between items-center text-[13px] text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                    <span>Insurance Covered</span>
                    <span>- Rs. {selectedInvoice.insuranceApprovedAmount?.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-[16px] font-black text-[#061E8A] pt-2 border-t border-gray-200">
                  <span>Remaining Balance</span>
                  <span>Rs. {selectedInvoice.remainingBalance?.toFixed(2)}</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
