import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";

export default function Transactions() {
  const { patientHistory } = usePrescription();
  const { medicines } = useMedicines();

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedMedicine, setSelectedMedicine] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  const parseDispensedDate = (entry) => {
    if (entry.dispensedAt) {
      const parsed = new Date(entry.dispensedAt);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }

    if (entry.date && /^\d{2}\/\d{2}\/\d{4}$/.test(entry.date)) {
      const [day, month, year] = entry.date.split("/").map(Number);
      return new Date(year, month - 1, day);
    }

    return null;
  };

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
        const date = parseDispensedDate(entry);
        const displayDate = date
          ? date.toLocaleString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })
          : entry.date || "-";

        return {
          key: entry.dbId ? `tx-${entry.dbId}` : `tx-${entry.pid}-${index}`,
          id: entry.transactionId || (entry.dbId ? `T${String(entry.dbId).padStart(4, "0")}` : `T${String(index + 1).padStart(4, "0")}`),
          patientId: entry.pid,
          doctorId: entry.doctorId || "-",
          date: displayDate,
          revenue: Number(entry.billedAmount ?? 0),
        };
      });
  }, [patientHistory, selectedDate, selectedMedicine, selectedPatientId, selectedDoctorId]);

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

          {transactions.map((transaction) => (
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
      </div>
    </div>
  );
}
