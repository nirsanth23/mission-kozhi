import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime, parseDispensedDate } from "../utils/dateUtils.js";

export default function Transactions() {
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedDate, selectedMedicine, selectedPatientId, selectedDoctorId]);

  const toInputDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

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

  const totalPages = Math.ceil(transactions.length / itemsPerPage) || 1;
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return transactions.slice(startIndex, startIndex + itemsPerPage);
  }, [transactions, currentPage]);

  return (
    <div className="p-8 bg-[#F8FAFC] min-h-screen">
      <h1 className="text-3xl font-extrabold text-slate-900">
        <Link to="/report-details" className="text-slate-400 hover:opacity-80">Report Details</Link>
        <span className="text-slate-400"> &nbsp;›&nbsp; </span>
        Transactions
      </h1>

      <div className="grid grid-cols-4 gap-6 mt-8">
        <div>
          <label className="text-sm font-medium text-slate-700">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Medicine Name</label>
          <select
            value={selectedMedicine}
            onChange={(e) => setSelectedMedicine(e.target.value)}
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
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
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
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
            className="mt-2 w-full border border-slate-200 rounded-lg px-4 py-3 bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-300"
          >
            <option value="">- Select Doctor ID -</option>
            {doctorIdOptions.map((doctorId) => (
              <option key={doctorId} value={doctorId}>{doctorId}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-8 rounded-2xl bg-white shadow-md p-6">
        <div className="grid grid-cols-5 font-semibold text-slate-700 pb-4 border-b">
          <div>Transaction ID</div>
          <div>Patient ID</div>
          <div>Doctor ID</div>
          <div>Date & Time</div>
          <div className="text-right">Revenue</div>
        </div>

        <div className="mt-4 space-y-4 max-h-[520px] overflow-y-auto">
          {transactions.length === 0 && (
            <p className="text-sm text-slate-500">No transactions found for selected filters.</p>
          )}

          {paginatedTransactions.map((transaction) => (
            <div key={transaction.key} className="grid grid-cols-5 text-sm text-slate-700 items-center">
              <Link to={`/pharmacist/transactions/${transaction.id}`} className="font-semibold text-[#53B4E4] hover:opacity-80">
                {transaction.id}
              </Link>
              <div>{transaction.patientId}</div>
              <div>{transaction.doctorId}</div>
              <div>{transaction.date}</div>
              <div className="text-right font-semibold">{formatBillAmount(transaction.revenue)}</div>
            </div>
          ))}
        </div>

        {/* Pagination Controls */}
        {transactions.length > 0 && (
          <div className="mt-8 flex items-center justify-between">
            <p className="text-sm text-slate-700 font-medium">
              Showing {transactions.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} to {Math.min(currentPage * itemsPerPage, transactions.length)} of {transactions.length} results
            </p>
            <div className="flex items-center gap-3">
              <PharmacistButton
                  variant="iconSolid"
                  size="squareMd"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className={currentPage === 1 ? "opacity-50 cursor-not-allowed" : ""}
              >
                <ChevronLeft size={18} />
              </PharmacistButton>
              <div className="flex items-center gap-2 rounded-xl bg-white shadow-sm border border-slate-100 px-5 py-2.5">
                <span className="text-sm font-bold text-slate-700">
                  Page {String(currentPage).padStart(2, '0')} of {String(totalPages).padStart(2, '0')}
                </span>
              </div>
              <PharmacistButton
                  variant="iconSolid"
                  size="squareMd"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className={currentPage === totalPages ? "opacity-50 cursor-not-allowed" : ""}
              >
                <ChevronRight size={18} />
              </PharmacistButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
