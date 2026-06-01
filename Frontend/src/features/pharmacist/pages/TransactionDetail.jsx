import { Link, useParams } from "react-router-dom";
import { useMemo } from "react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime } from "../utils/dateUtils.js";

const ArrowLeft = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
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
      <div className="max-w-3xl mx-auto mt-20 text-center" style={{ fontFamily: "Poppins" }}>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Transaction not found</h1>
        <p className="text-slate-500 mb-8">The record you are looking for doesn't exist or has been archived.</p>
        <Link to="/report-details" className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-all">
          <ArrowLeft /> Back to Reports
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 lg:p-10" style={{ fontFamily: "Poppins" }}>
      {/* Header: Keep transaction identity and status visible before details to speed verification. */}
      <div className="mb-8">
        <Link to="/transactions" className="flex items-center gap-2 text-slate-500 hover:text-[#53B4E4] transition-colors mb-4 text-sm font-medium">
          <ArrowLeft /> Back to Transactions 
        </Link>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#53B4E4]">Transaction Overview</span>
            <h1 className="text-3xl font-black text-slate-900 mt-1">
              ID: {transaction.transactionId || id}
            </h1>
          </div>
          <div className="flex items-center gap-3">
             <span className="px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold border border-emerald-100">
               COMPLETED
             </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table: Use a column layout so pharmacists can quickly scan dosage instructions safely. */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50 bg-slate-50/50">
              <h3 className="font-bold text-slate-800">Prescription Items</h3>
            </div>
            {/* Table: Fixed headers reduce mistakes when comparing quantity, meal time, and dose timing. */}
            <table className="w-full text-left">
              <thead>
                <tr className="text-slate-400 text-xs uppercase tracking-tighter">
                  <th className="px-6 py-4 font-medium">Medicine Name</th>
                  <th className="px-6 py-4 font-medium text-right">Quantity</th>
                  <th className="px-6 py-4 font-medium text-right">Meal Time</th>
                  <th className="px-6 py-4 font-medium text-right">Morning / Afternoon / Night</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {transaction.items.map((item, idx) => {
                  // Parse once per row so table cells stay simple and readable.
                  const doseDetails = parseDoseDetails(item.duration);
                  return (
                    <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-700">{item.medicine}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{item.qty}</td>
                      <td className="px-6 py-4 text-right text-slate-600">{doseDetails.mealTime}</td>
                      <td className="px-6 py-4 text-right text-slate-600">
                        {doseDetails.morning} / {doseDetails.afternoon} / {doseDetails.night}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stat Card: Keep key transaction facts in one compact panel for quick confirmation. */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-6 pb-4 border-b border-slate-50">Transaction Info</h3>
            
            <div className="space-y-5">
              <InfoBlock label="Patient ID" value={transaction.pid} />
              <InfoBlock label="Doctor ID" value={transaction.doctorId || "N/A"} />
              <InfoBlock label="Dispensed At" value={formattedDateTime} />
              
              <div className="pt-4 mt-4 border-t border-slate-50">
                {/* Stat Card: Highlight total revenue separately so billing value stands out instantly. */}
                <p className="text-slate-400 text-xs font-medium uppercase mb-1">Total Revenue</p>
                <p className="text-3xl font-black text-slate-900 tracking-tight">
                  {formatBillAmount(transaction.billedAmount || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Graph: Intentionally omitted here to keep this page focused on one transaction, not trends. */}
        </div>
      </div>
    </div>
  );
}


function InfoBlock({ label, value }) {
  return (
    <div>
      {/* Keep label/value rows consistent so sidebar stat-card details are easy to scan. */}
      <p className="text-slate-400 text-xs font-medium uppercase">{label}</p>
      <p className="mt-1 font-bold text-slate-800">{value}</p>
    </div>
  );
}