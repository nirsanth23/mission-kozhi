import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime, parseDispensedDate } from "../utils/dateUtils.js";
import usePagination from "../hooks/usePagination.js";
import { Eye, ChevronLeft, ChevronRight } from "lucide-react";
import TransactionDetailModal from "../components/TransactionDetailModal.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";

export default function Transactions() {
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();

  // Keep filter state separate so the pharmacist can narrow the table without losing the full history.
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  // Modal State for Viewing Transaction Details
  const [viewingTransaction, setViewingTransaction] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Convert dates into the input format so the table filter matches the browser date picker.
  const toInputDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Build dropdown options once so the filter controls stay fast and predictable.
  const medicineOptions = useMemo(() => {
    return [...new Set((medicines || []).map((medicine) => medicine.name).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [medicines]);

  const patientIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.pid).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  const doctorIdOptions = useMemo(() => {
    return [...new Set((patientHistory || []).map((entry) => entry.doctorId).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));
  }, [patientHistory]);

  // Filter and sort the table data so the most relevant transactions appear first.
  const transactions = useMemo(() => {
    const filtered = (patientHistory || []).filter((entry) => {
      const dispensedDate = parseDispensedDate(entry);

      if (selectedDate) {
        if (!dispensedDate || toInputDate(dispensedDate) !== selectedDate) {
          return false;
        }
      }

      if (selectedMedicine) {
        const hasMedicine = (entry.items || []).some((item) => item.medicine === selectedMedicine);
        if (!hasMedicine) {
          return false;
        }
      }

      if (selectedPatientId && entry.pid !== selectedPatientId) {
        return false;
      }

      if (selectedDoctorId && entry.doctorId !== selectedDoctorId) {
        return false;
      }

      return true;
    });

    return filtered
      .sort((a, b) => {
        const aDate = parseDispensedDate(a);
        const bDate = parseDispensedDate(b);

        if (aDate && bDate) {
          return bDate.getTime() - aDate.getTime();
        }

        if (aDate && !bDate) return -1;
        if (!aDate && bDate) return 1;

        return Number(b.dbId || 0) - Number(a.dbId || 0);
      })
      .map((entry, index) => {
        return {
          key: entry.dbId ? `tx-${entry.dbId}` : `tx-${entry.pid}-${index}`,
          id: entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`),
          patientId: entry.pid,
          doctorId: entry.doctorId || "-",
          date: formatDispensedDateTime(entry),
          revenue: Number(entry.billedAmount ?? 0),
          raw: entry,
        };
      });
  }, [patientHistory, selectedDate, selectedMedicine, selectedPatientId, selectedDoctorId]);

  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Pagination: Split the table into pages so the transaction list stays readable.
  const { currentPage, setCurrentPage, totalPages, paginatedItems: paginatedTransactions } = usePagination(transactions, 1, rowsPerPage);

  // Reset pagination to page 1 upon filtering or changing page size
  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedDate, selectedMedicine, selectedPatientId, selectedDoctorId, rowsPerPage]);

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* BREADCRUMB HEADER NAV */}
        <Breadcrumbs
          items={[
            { label: "Report Details", to: "/report-details" },
            { label: "Transactions" },
          ]}
        />

        {/* TOP ACTIONS CONTROL HEADER ROW */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Transactions</h1>
            <p className="text-slate-500 font-medium text-xs mt-1">
              Search and review dispensed medication invoices and customer logs.
            </p>
          </div>
        </div>

        {/* Filter controls: Help the pharmacist narrow the transaction table by date, medicine, patient, or doctor. */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Filter Transactions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#061E8A] focus:bg-white transition-all"
              />
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Medicine Name</label>
              <div className="relative">
                <select
                  value={selectedMedicine}
                  onChange={(e) => setSelectedMedicine(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Medicines -</option>
                  {medicineOptions.map((medicineName) => (
                    <option key={medicineName} value={medicineName}>{medicineName}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Patient ID</label>
              <div className="relative">
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Patients -</option>
                  {patientIdOptions.map((patientId) => (
                    <option key={patientId} value={patientId}>{patientId}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-2 block">Doctor ID</label>
              <div className="relative">
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer outline-none focus:border-[#061E8A] focus:bg-white transition-all"
                >
                  <option value="">- All Doctors -</option>
                  {doctorIdOptions.map((doctorId) => (
                    <option key={doctorId} value={doctorId}>{doctorId}</option>
                  ))}
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Transactions Table: Show transaction rows in a compact list so details are easy to scan and open. */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between mb-8">
          <div>
            <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
              <h2 className="text-sm font-extrabold text-[#061E8A]">
                Transaction Records
              </h2>
              <span className="bg-slate-50 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded border border-slate-100">
                {transactions.length} ITEMS
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                  <tr>
                    <th className="px-6 py-4">TRANSACTION ID</th>
                    <th className="px-4 py-4">PATIENT ID</th>
                    <th className="px-4 py-4">DOCTOR ID</th>
                    <th className="px-4 py-4">DATE & TIME</th>
                    <th className="px-4 py-4 text-right">REVENUE</th>
                    <th className="px-6 py-4 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-20 text-center font-semibold text-slate-400">
                        No transactions found for selected filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedTransactions.map((transaction) => (
                      <tr key={transaction.key} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-[#061E8A] font-extrabold">
                          {transaction.id}
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-500">
                          {transaction.patientId}
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-500">
                          {transaction.doctorId}
                        </td>
                        <td className="px-4 py-4 font-semibold text-slate-500">
                          {transaction.date}
                        </td>
                        <td className="px-4 py-4 text-right font-extrabold text-[#061E8A]">
                          {formatBillAmount(transaction.revenue)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setViewingTransaction(transaction.raw || transaction);
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors inline-flex cursor-pointer"
                            title="View Transaction Details"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table pagination: Keep long transaction histories manageable without overwhelming the screen. */}
          {transactions.length > 0 && (
            <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
              <span className="text-[11px] font-bold text-slate-400 uppercase">
                Showing {((currentPage - 1) * rowsPerPage) + 1} to {Math.min(currentPage * rowsPerPage, transactions.length)} of {transactions.length} transactions
              </span>
              
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-1">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${
                        currentPage === page 
                          ? "bg-[#061E8A] text-white" 
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                  <span>Rows per page:</span>
                  <select
                    value={rowsPerPage}
                    onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                    className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm animate-none"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Transaction Detail View Modal */}
        <TransactionDetailModal
          open={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setViewingTransaction(null);
          }}
          transaction={viewingTransaction}
        />

      </div>
    </div>
  );
}

