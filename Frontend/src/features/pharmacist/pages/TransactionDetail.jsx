import { Link, useParams } from "react-router-dom";
import { useMemo } from "react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime } from "../utils/dateUtils.js";

const ArrowLeft = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
);

function parseDoseDetails(duration = "") {
  // Parse compact dose text so the table can show clear morning/afternoon/night columns.
  const normalized = String(duration || "");
  const [dosePart, mealPart] = normalized.split("—").map((part) => part?.trim() || "");

  const morningMatch = dosePart.match(/M:([^\s]+)/i);
  const afternoonMatch = dosePart.match(/A:([^\s]+)/i);
  const nightMatch = dosePart.match(/N:([^\s]+)/i);

  return {
    mealTime: mealPart || "-",
    morning: morningMatch?.[1] || "0",
    afternoon: afternoonMatch?.[1] || "0",
    night: nightMatch?.[1] || "0",
  };
}

export default function TransactionDetail() {
  const { id } = useParams();
  const { patientHistory } = usePrescription();

  // Resolve by transactionId or dbId so deep links still work across old and new records.
  const transaction = useMemo(
    () =>
      patientHistory.find(
        (entry) =>
          String(entry.transactionId) === String(id) ||
          String(entry.dbId) === String(id)
      ),
    [patientHistory, id]
  );

  // Keep date formatting centralized so this page matches report and table date style.
  const formattedDateTime = useMemo(() => formatDispensedDateTime(transaction), [transaction]);

  if (!transaction) {
    return (
      <div className="bg-[#F2F4F7] min-h-screen flex items-center justify-center p-8">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
          <h1 className="text-2xl font-black text-slate-900 mb-2">Transaction not found</h1>
          <p className="text-slate-500 mb-6 text-sm">The record you are looking for doesn't exist or has been archived.</p>
          <Link
            to="/report-details"
            className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 bg-[#0F2E6B] text-white rounded-lg text-sm font-bold hover:bg-[#0A1F4D] transition-colors"
          >
            <ArrowLeft /> Back to Reports
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      <div className="max-w-7xl mx-auto">
        
        {/* TOP ACTIONS CONTROL HEADER ROW */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">
              Transaction Details
            </h1>
            <p className="text-slate-500 font-medium text-xs mt-1">
              <Link to="/report-details" className="text-slate-400 hover:text-[#0F2E6B] transition-colors">Report Details</Link>
              <span className="text-slate-300 mx-2">/</span>
              <Link to="/transactions" className="text-slate-400 hover:text-[#0F2E6B] transition-colors">Transactions</Link>
              <span className="text-slate-300 mx-2">/</span>
              ID: {transaction.transactionId || id}
            </p>
          </div>
          <div className="flex items-center gap-3">
             <span className="px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black border border-emerald-100 tracking-wider uppercase">
               COMPLETED
             </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Table: Use a column layout so pharmacists can quickly scan dosage instructions safely. */}
          <div className="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 bg-slate-50/20">
              <h2 className="text-sm font-extrabold text-[#0F2E6B]">
                Prescription Items
              </h2>
              <span className="bg-slate-50 text-slate-500 text-[10px] font-black px-2 py-0.5 rounded border border-slate-100">
                {transaction.items.length} ITEMS
              </span>
            </div>

            {/* Table: Fixed headers reduce mistakes when comparing quantity, meal time, and dose timing. */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                  <tr>
                    <th className="px-6 py-4">Medicine Name</th>
                    <th className="px-6 py-4 text-right">Quantity</th>
                    <th className="px-6 py-4 text-right">Meal Time</th>
                    <th className="px-6 py-4 text-right">Dosage (M / A / N)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                  {transaction.items.map((item, idx) => {
                    // Parse once per row so table cells stay simple and readable.
                    const doseDetails = parseDoseDetails(item.duration);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-[#0F2E6B] font-extrabold">{item.medicine}</td>
                        <td className="px-6 py-4 text-right text-slate-500">{item.qty}</td>
                        <td className="px-6 py-4 text-right text-slate-500">{doseDetails.mealTime}</td>
                        <td className="px-6 py-4 text-right text-slate-500">
                          {doseDetails.morning} - {doseDetails.afternoon} - {doseDetails.night}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Stat Card: Keep key transaction facts in one compact panel for quick confirmation. */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6 pb-4 border-b border-slate-100">Transaction Info</h3>
              
              <div className="space-y-1">
                <InfoBlock label="Patient ID" value={transaction.pid} />
                <InfoBlock label="Doctor ID" value={transaction.doctorId || "N/A"} />
                <InfoBlock label="Dispensed At" value={formattedDateTime} />
                
                <div className="pt-6 mt-2">
                  {/* Stat Card: Highlight total revenue separately so billing value stands out instantly. */}
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Revenue</p>
                  <p className="text-3xl font-black text-[#0F2E6B] tracking-tight">
                    {formatBillAmount(transaction.billedAmount || 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function InfoBlock({ label, value }) {
  return (
    <div className="flex justify-between items-center py-3.5 border-b border-slate-100 last:border-0">
      {/* Keep label/value rows consistent so sidebar stat-card details are easy to scan. */}
      <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="text-sm font-bold text-slate-700">{value}</span>
    </div>
  );
}