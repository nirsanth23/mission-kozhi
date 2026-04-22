import React, { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, User, Stethoscope, Hash, Calendar, CheckCircle2, History } from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { calculatePrescriptionBill, formatBillAmount } from "../utils/prescriptionBilling.js";

export default function PrescriptionDetails() {
  const { pid } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { getPendingByPid, patientHistory, submitDispense } = usePrescription();
  const { medicines } = useMedicines();
  const [isPaymentVerified, setIsPaymentVerified] = useState(false);
  const [isMedicinesVerified, setIsMedicinesVerified] = useState(false);
  const source = searchParams.get("source");
  const historyIdParam = searchParams.get("id");
  const historyId = historyIdParam ? Number(historyIdParam) : null;

  const pendingData = getPendingByPid(pid);
  const historyData = historyId
    ? patientHistory.find((h) => h.dbId === historyId)
    : patientHistory.find((h) => h.pid === pid);

  const isFinishedView = source === "finished";
  const data = isFinishedView ? historyData : (pendingData || historyData);
  const isDispensed = !pendingData && Boolean(historyData);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[32px] shadow-xl border border-slate-100 text-center max-w-md">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Hash className="text-slate-400" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Not Found</h2>
          <p className="mt-2 text-slate-500 font-medium">This prescription may have already been dispensed or does not exist.</p>
          <button onClick={() => navigate(-1)} className="mt-6 font-bold text-sky-500 hover:text-sky-600">Go Back</button>
        </div>
      </div>
    );
  }

  const historyForPid = patientHistory.filter((h) => h.pid === data.pid);
  const bill = useMemo(
    () => calculatePrescriptionBill(data.items, medicines),
    [data.items, medicines]
  );
  const canDispense = !isDispensed && isPaymentVerified && isMedicinesVerified;

  const handleSubmit = () => {
    if (!canDispense) return;
    submitDispense(data.pid, bill.total);
    navigate("/patient-history"); 
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20">
      <div className="mx-auto max-w-[1300px] px-6 pt-10">
        
        {/* Navigation */}
        <button 
          onClick={() => navigate(-1)}
          className="group flex items-center gap-2 text-slate-400 hover:text-slate-900 font-bold transition-colors mb-8"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          {isDispensed ? "Back to Patient History" : "Back to Prescriptions"}
        </button>

        <div className="grid grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Medication Table */}
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <div className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden">
              {/* Header Info Bar */}
              <div className="bg-slate-50/50 px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 border-b border-slate-100">
                <MetaItem icon={Hash} label="Patient ID" value={data.pid} />
                <MetaItem icon={Stethoscope} label="Doctor" value={data.doctorName} />
                <MetaItem icon={User} label="Age" value={`${data.age} yrs`} />
                <MetaItem icon={Calendar} label="Prescribed" value={data.prescribedDate || data.date} />
              </div>

              {/* Medicine Table */}
              <div className="p-8">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Medication List</h3>
                <div className="space-y-4">
                  {bill.lineItems.map((it, idx) => (
                    <div 
                      key={idx}
                      className="flex items-center justify-between p-5 rounded-2xl border border-slate-50 bg-slate-50/30 group hover:bg-white hover:border-sky-100 hover:shadow-md hover:shadow-sky-500/5 transition-all"
                    >
                      <div className="flex-1">
                        <p className="font-bold text-slate-900 text-lg leading-none">{it.medicine}</p>
                        <p className="text-sm font-medium text-slate-500 mt-2 flex items-center gap-4">
                          <span>Qty: <b className="text-slate-700">{it.qty}</b></span>
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span>Duration: <b className="text-slate-700">{it.duration}</b></span>
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-xs font-bold text-slate-500">Unit: {formatBillAmount(it.unitPrice)}</p>
                        <p className="text-sm font-black text-slate-900 mt-1">{formatBillAmount(it.lineTotal)}</p>
                        <span className={`inline-block mt-2 text-[11px] font-black uppercase tracking-wider px-4 py-2 rounded-xl border ${isDispensed ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                          {isDispensed ? "Finished" : "Pending"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* PATIENT HISTORY SECTION */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 px-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <History size={18} />
                </div>
                <h2 className="text-xl font-black text-slate-900">Medicine History</h2>
              </div>

              <div className="space-y-4">
                {historyForPid.length > 0 ? historyForPid.map((h, hi) => (
                  <div key={hi} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                    <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-50">
                      <p className="text-sm font-bold text-slate-400">{h.date}</p>
                      <span className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold uppercase tracking-widest">
                        <CheckCircle2 size={14} /> Dispensed
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {h.items.map((it, idx) => (
                        <div key={idx} className="flex flex-col">
                          <span className="text-sm font-bold text-slate-800">{it.medicine}</span>
                          <span className="text-xs text-slate-500 font-medium">{it.qty} • {it.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )) : (
                  <div className="bg-white rounded-2xl p-10 text-center border border-dashed border-slate-200">
                    <p className="text-slate-400 font-bold">No previous records found for this patient.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Sidebar Action Card */}
          <div className="col-span-12 lg:col-span-4 sticky top-10">
            <div className="bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl shadow-slate-900/20">
              <div className="mb-8">
                <p className="text-slate-400 text-xs font-black uppercase tracking-widest mb-2">Current Patient</p>
                <h2 className="text-4xl font-black leading-tight tracking-tight">{data.patientName}</h2>
              </div>

              <div className="bg-white/10 rounded-2xl p-6 mb-8 backdrop-blur-md">
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mb-1">Queue Token</p>
                <p className="text-5xl font-black text-white leading-none">{data.tokenNo}</p>
              </div>

              <div className="bg-white/10 rounded-2xl p-6 mb-8 backdrop-blur-md">
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mb-3">Prescription Bill</p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70 font-semibold">Items</span>
                    <span className="font-bold">{bill.lineItems.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/70 font-semibold">Subtotal</span>
                    <span className="font-bold">{formatBillAmount(bill.total)}</span>
                  </div>
                  <div className="h-px bg-white/20 my-2" />
                  <div className="flex items-center justify-between text-lg">
                    <span className="text-white font-black">Total</span>
                    <span className="font-black">{formatBillAmount(bill.total)}</span>
                  </div>
                  {bill.unpricedCount > 0 && (
                    <p className="text-[11px] font-semibold text-amber-200 pt-1">
                      {bill.unpricedCount} medicine(s) are missing price in inventory and counted as Rs 0.00.
                    </p>
                  )}
                </div>
              </div>

              {isDispensed ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-emerald-700">
                  <p className="text-xs font-black uppercase tracking-widest">Status</p>
                  <p className="mt-1 text-lg font-black">Finished</p>
                  <p className="mt-1 text-sm font-semibold text-emerald-800/80">
                    This prescription is already dispensed and shown in read-only mode.
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-4 mb-10">
                    <StatusCheckbox
                      id="payment-verified"
                      label="Payment Verified"
                      checked={isPaymentVerified}
                      onChange={setIsPaymentVerified}
                    />
                    <StatusCheckbox
                      id="medicines-verified"
                      label="Medicines Verified"
                      checked={isMedicinesVerified}
                      onChange={setIsMedicinesVerified}
                    />
                  </div>

                  <PharmacistButton
                    onClick={handleSubmit}
                    variant="primary"
                    size="lg"
                    disabled={!canDispense}
                    className="w-full bg-sky-500 hover:bg-sky-400 text-white font-black h-16 rounded-2xl shadow-xl shadow-sky-500/20 transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-sky-500"
                  >
                    DISPENSE NOW
                  </PharmacistButton>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// UI Components
function StatusCheckbox({ id, label, checked, onChange }) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 cursor-pointer select-none">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 rounded border-primary/60 bg-transparent accent-primary focus:ring-2 focus:ring-primary/60"
      />
      <p className={`text-sm font-bold ${checked ? 'text-white' : 'text-white/70'}`}>{label}</p>
    </label>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 leading-none mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-800 leading-none">{value}</p>
      </div>
    </div>
  );
}

function StatusStep({ label, checked = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${checked ? 'bg-emerald-500 border-emerald-500' : 'border-white/20'}`}>
        {checked && <CheckCircle2 size={12} className="text-white" />}
      </div>
      <p className={`text-sm font-bold ${checked ? 'text-white' : 'text-white/40'}`}>{label}</p>
    </div>
  );
}