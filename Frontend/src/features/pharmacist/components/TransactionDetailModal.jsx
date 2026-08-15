import React from "react";
import { X, Receipt, User, Stethoscope, Calendar, Clock, Pill, DollarSign, AlertCircle, FileText, CheckCircle2 } from "lucide-react";
import { formatBillAmount } from "../utils/prescriptionBilling.js";
import { formatDispensedDateTime } from "../utils/dateUtils.js";

function parseDoseDetails(item = {}) {
  if (item.morningDose !== undefined && item.afternoonDose !== undefined && item.nightDose !== undefined) {
    return {
      mealTime: item.mealTime || "-",
      morning: item.morningDose ?? "0",
      afternoon: item.afternoonDose ?? "0",
      night: item.nightDose ?? "0",
    };
  }
  const normalized = String(item.duration || "");
  const [dosePart, mealPart] = normalized.split("—").map((part) => part?.trim() || "");

  const morningMatch = dosePart.match(/M:([^\s]+)/i);
  const afternoonMatch = dosePart.match(/A:([^\s]+)/i);
  const nightMatch = dosePart.match(/N:([^\s]+)/i);

  return {
    mealTime: mealPart || item.mealTime || "-",
    morning: morningMatch?.[1] || "0",
    afternoon: afternoonMatch?.[1] || "0",
    night: nightMatch?.[1] || "0",
  };
}

export default function TransactionDetailModal({ open, onClose, transaction }) {
  if (!open || !transaction) return null;

  const formattedDateTime = formatDispensedDateTime(transaction);
  const items = transaction.items || [];
  const totalAmount = Number(transaction.billedAmount ?? transaction.revenue ?? 0);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div className="relative z-[101] w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] my-auto animate-in zoom-in-95 fade-in duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#061E8A] to-[#0a2cb8] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center text-white border border-white/10">
              <Receipt size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-black tracking-tight">Transaction Details</h2>
                <span className="bg-white/20 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  {transaction.transactionId || (transaction.dbId ? `T${String(transaction.dbId).padStart(4, "0")}` : transaction.id)}
                </span>
                <span className="bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={11} />
                  COMPLETED
                </span>
              </div>
              <p className="text-xs text-white/70 font-medium mt-0.5">
                Dispensed on {formattedDateTime}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/5"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-[#F8FAFC]">
          
          {/* Patient & Doctor & Summary Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Patient Info Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <div className="flex items-center gap-2 mb-3 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <User size={14} className="text-[#061E8A]" />
                <span>Patient Information</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Name:</span>
                  <span className="font-extrabold text-slate-800">{transaction.patientName || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Patient ID:</span>
                  <span className="font-bold text-[#061E8A] bg-blue-50 px-1.5 py-0.5 rounded text-[11px]">{transaction.pid || transaction.patientId || "-"}</span>
                </div>
                {(transaction.patientGender || transaction.age) && (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Gender / Age:</span>
                    <span className="font-semibold text-slate-700">
                      {[transaction.patientGender, transaction.age && `${transaction.age} yrs`].filter(Boolean).join(" • ") || "-"}
                    </span>
                  </div>
                )}
                {transaction.patientPhone && (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Phone:</span>
                    <span className="font-semibold text-slate-700">{transaction.patientPhone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Doctor Info Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <div className="flex items-center gap-2 mb-3 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <Stethoscope size={14} className="text-[#061E8A]" />
                <span>Doctor Information</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Name:</span>
                  <span className="font-extrabold text-slate-800">{transaction.doctorName || transaction.doctor || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Doctor ID:</span>
                  <span className="font-bold text-slate-700">{transaction.doctorId || "-"}</span>
                </div>
                {transaction.doctorSpecialization && (
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-semibold">Specialization:</span>
                    <span className="font-semibold text-slate-700">{transaction.doctorSpecialization}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Billing & Meta Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                <DollarSign size={14} className="text-[#061E8A]" />
                <span>Revenue Summary</span>
              </div>
              <div className="bg-blue-50/60 border border-blue-100/60 rounded-xl p-3 text-center my-auto">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">Total Billed Amount</span>
                <span className="text-2xl font-black text-[#061E8A] tracking-tight block mt-0.5">
                  {formatBillAmount(totalAmount)}
                </span>
              </div>
            </div>

          </div>

          {/* Allergies & Notes Callout (if any) */}
          {(transaction.allergies || transaction.notes) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {transaction.allergies && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs">
                  <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-amber-900 block">Allergies Warning:</span>
                    <span className="text-amber-800">{transaction.allergies}</span>
                  </div>
                </div>
              )}
              {transaction.notes && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs">
                  <FileText size={16} className="text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-blue-900 block">Clinical Notes:</span>
                    <span className="text-blue-800">{transaction.notes}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Medicines Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pill size={16} className="text-[#061E8A]" />
                <h3 className="text-xs font-black uppercase tracking-wider text-[#061E8A]">
                  Dispensed Medicines ({items.length})
                </h3>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-4 py-3">Medicine Name</th>
                    <th className="px-4 py-3 text-center">Dosage (M / A / N)</th>
                    <th className="px-4 py-3 text-center">Meal Time</th>
                    <th className="px-4 py-3 text-right">Quantity</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-5 py-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                        No medicine items recorded for this transaction.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, idx) => {
                      const dose = parseDoseDetails(item);
                      const unitPrice = Number(item.unitPrice ?? 0);
                      const lineTotal = Number(item.lineTotal ?? (unitPrice * (item.qty || 1)));

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-5 py-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                          <td className="px-4 py-3.5">
                            <span className="font-extrabold text-slate-800 block text-[13px]">
                              {item.medicine || item.medicineName || "-"}
                            </span>
                            {(item.strength || item.dosageForm) && (
                              <span className="text-[10px] text-slate-400 font-semibold block">
                                {[item.strength, item.dosageForm].filter(Boolean).join(" • ")}
                              </span>
                            )}
                            {item.specialInstructions && (
                              <span className="text-[10px] text-blue-600 font-medium italic block mt-0.5">
                                Note: {item.specialInstructions}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center text-slate-600 font-semibold">
                            <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-bold">
                              {dose.morning} - {dose.afternoon} - {dose.night}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center text-slate-500 font-semibold">
                            {dose.mealTime}
                          </td>
                          <td className="px-4 py-3.5 text-right font-extrabold text-[#061E8A]">
                            {item.qty || "-"}
                          </td>
                          <td className="px-4 py-3.5 text-right text-slate-500 font-semibold">
                            {unitPrice > 0 ? formatBillAmount(unitPrice) : "-"}
                          </td>
                          <td className="px-5 py-3.5 text-right font-extrabold text-slate-800">
                            {lineTotal > 0 ? formatBillAmount(lineTotal) : "-"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Total Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">Total Transaction Revenue</span>
              <span className="text-base font-black text-[#061E8A]">
                {formatBillAmount(totalAmount)}
              </span>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-400 font-medium">
            Status: <span className="text-emerald-600 font-bold">Dispensed & Paid</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
