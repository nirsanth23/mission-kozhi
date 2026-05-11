import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime, parseDispensedDate } from "../utils/dateUtils.js";
import usePagination from "../hooks/usePagination.js";
import PaginationControls from "../components/PaginationControls.jsx";

export default function Transactions() {
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();

  // Keep filter state separate so the pharmacist can narrow the table without losing the full history.
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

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
        };
      });
  }, [patientHistory, selectedDate, selectedMedicine, selectedPatientId, selectedDoctorId]);

  // Pagination: Split the table into pages so the transaction list stays readable.
  const { currentPage, setCurrentPage, itemsPerPage, totalPages, paginatedItems: paginatedTransactions } = usePagination(transactions, 1, 15);

  return (
    <div className="p-8 bg-[#E6E8EB80] min-h-screen">
      <h1 className="text-3xl font-extrabold text-slate-900">
        <Link to="/report-details" className="text-slate-400 hover:opacity-80">Report Details</Link>
        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
        Transactions
      </h1>

      {/* Filter controls: Help the pharmacist narrow the transaction table by date, medicine, patient, or doctor. */}
      <div className="grid grid-cols-4 gap-6 mt-8">
        <div>
          <label className="text-sm font-medium text-slate-700">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/20 focus:border-[#0F2E6B]"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Medicine Name</label>
          <select
            value={selectedMedicine}
            onChange={(e) => setSelectedMedicine(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/20 focus:border-[#0F2E6B]"
          >
            <option value="">- Select Medicine -</option>
            {medicineOptions.map((medicineName) => (
              <option key={medicineName} value={medicineName}>{medicineName}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Patient ID</label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/20 focus:border-[#0F2E6B]"
          >
            <option value="">- Select Patient ID -</option>
            {patientIdOptions.map((patientId) => (
              <option key={patientId} value={patientId}>{patientId}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Doctor ID</label>
          <select
            value={selectedDoctorId}
            onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F2E6B]/20 focus:border-[#0F2E6B]"
          >
            <option value="">- Select Doctor ID -</option>
            {doctorIdOptions.map((doctorId) => (
              <option key={doctorId} value={doctorId}>{doctorId}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table: Show transaction rows in a compact list so details are easy to scan and open. */}
      <div className="mt-8 rounded-2xl bg-white shadow-md p-6">
        <div className="grid grid-cols-5 font-semibold text-slate-700 pb-4 border-b">
          <div>Transaction ID</div>
          <div>Patient ID</div>
          <div>Doctor ID</div>
          <div>Date & Time</div>
          <div className="text-right">Revenue</div>
        </div>

        <div className="mt-4 space-y-4 max-h-[520px] overflow-y-auto">
          {/* Table empty state: Make it clear when the chosen filters leave no matching results. */}
          {transactions.length === 0 && (
            <p className="text-sm text-slate-500">No transactions found for selected filters.</p>
          )}

          {paginatedTransactions.map((transaction) => (
            <div key={transaction.key} className="grid grid-cols-5 text-sm text-slate-700 items-center">
              {/* Table row link: Let the pharmacist jump into one transaction when they need the full breakdown. */}
              <Link to={`/pharmacist/transactions/${transaction.id}`} className="font-semibold text-[#0F2E6B] hover:opacity-80">
                {transaction.id}
              </Link>
              <div>{transaction.patientId}</div>
              <div>{transaction.doctorId}</div>
              <div>{transaction.date}</div>
              <div className="text-right font-semibold">{formatBillAmount(transaction.revenue)}</div>
            </div>
          ))}
        </div>

        {/* Table pagination: Keep long transaction histories manageable without overwhelming the screen. */}
        {transactions.length > 0 && (
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            onPrev={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            onNext={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          />
        )}
      </div>
    </div>
  );
}
