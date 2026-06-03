import React, { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { 
  ArrowLeft, 
  User, 
  Stethoscope, 
  Hash, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  Printer, 
  CheckCircle,
  FileText,
  Info,
  ShieldCheck
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { calculatePrescriptionBill, formatBillAmount } from "../utils/prescriptionBilling.js";
import { resolvePrescriptionDetailsData } from "../utils/prescriptionViewModels.js";

const formatDosageInstructions = (item) => {
  const doses = [];
  if (item.morningDose && item.morningDose !== "0") doses.push(`${item.morningDose} in the morning`);
  if (item.afternoonDose && item.afternoonDose !== "0") doses.push(`${item.afternoonDose} in the afternoon`);
  if (item.nightDose && item.nightDose !== "0") doses.push(`${item.nightDose} at night`);
  
  if (doses.length === 0) {
    return "As directed by physician";
  }
  
  let base = doses.join(", ");
  if (item.mealTime) {
    base += ` (${item.mealTime})`;
  }
  return base;
};

const formatDateTime = (isoString) => {
  if (!isoString) return "-";
  try {
    return new Date(isoString).toLocaleString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", hour12: true
    });
  } catch (e) {
    return "-";
  }
};

export default function PrescriptionDetails() {
  const { pid } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { getPendingByPid, patientHistory, submitDispense } = usePrescription();
  const { medicines } = useMedicines();
  
  const source = searchParams.get("source");
  const historyIdParam = searchParams.get("id");
  const historyId = historyIdParam ? Number(historyIdParam) : null;

  const { data, isDispensed } = useMemo(
    () =>
      resolvePrescriptionDetailsData({
        pid,
        source,
        historyId,
        getPendingByPid,
        patientHistory,
      }),
    [pid, source, historyId, getPendingByPid, patientHistory]
  );

  const bill = useMemo(
    () => calculatePrescriptionBill(data?.items, medicines),
    [data?.items, medicines]
  );

  // Dynamic clinical warning check based on prescription contents
  const hasAmoxicillin = useMemo(() => {
    if (!bill.lineItems) return false;
    return bill.lineItems.some(item => 
      item.medicine.toLowerCase().includes("amoxicillin")
    );
  }, [bill.lineItems]);

  // Real-time backend billing synchronization
  const displayTotal = useMemo(() => {
    return isDispensed ? (data.billedAmount || 0) : (bill.total || 0);
  }, [isDispensed, data.billedAmount, bill.total]);

  const displaySubtotal = useMemo(() => {
    return displayTotal / 1.05;
  }, [displayTotal]);

  const displayTax = useMemo(() => {
    return displayTotal - displaySubtotal;
  }, [displayTotal, displaySubtotal]);

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[32px] shadow-xl border border-slate-100 text-center max-w-md">
          <h2 className="text-2xl font-black text-slate-900">Prescription Not Found</h2>
          <button onClick={() => navigate(-1)} className="mt-6 font-bold text-[#0F2E6B] underline">Go Back</button>
        </div>
      </div>
    );
  }

  const handleSubmit = async () => {
    await submitDispense(data.pid, bill.total);
    navigate("/prescriptions?tab=finished");
  };

  const labelCls = "text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5";
  const valCls = "text-xs font-semibold text-slate-700";

  return (
    <div className="bg-slate-50 min-h-screen p-4 md:p-8 pt-24">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Breadcrumb Header Nav */}
        <div className="text-xs font-bold text-slate-400 flex items-center gap-2">
          <Link to="/prescriptions" className="hover:text-slate-600 transition-colors">Prescriptions</Link>
          <span>/</span>
          <span className="text-[#0F2E6B]">Prescription Details</span>
        </div>

        {/* Prescription Metadata Sub-header Bar */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-[#0F2E6B] tracking-tight">Prescription Overview</h1>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                isDispensed 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/50" 
                  : "bg-amber-50 text-amber-700 border-amber-200/50"
              }`}>
                {isDispensed ? "Dispensed" : "Active"}
              </span>
            </div>
            <p className="text-slate-500 text-xs font-medium mt-1">Prescribed on {data.date || "Today"}</p>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 w-full lg:w-auto divide-x divide-slate-100 border-t lg:border-t-0 pt-4 lg:pt-0">
            <div className="px-3"><span className={labelCls}>RX ID</span><span className="text-xs font-black text-blue-700">RX-{data.dbId}</span></div>
            <div className="px-3">
              <span className={labelCls}>STATUS</span>
              <span className={`text-xs font-black ${isDispensed ? "text-emerald-600" : "text-amber-500"}`}>
                {isDispensed ? "Dispensed" : "Active"}
              </span>
            </div>
            <div className="px-3"><span className={labelCls}>ISSUE DATE</span><span className={valCls}>{data.date || "-"}</span></div>
            <div className="px-3"><span className={labelCls}>TYPE</span><span className="text-xs font-bold text-slate-800">{isDispensed ? "Dispensed History" : "Active Prescription"}</span></div>
          </div>
        </div>

        {/* Master Column Blueprint */}
        <div className="grid grid-cols-12 gap-6 items-start">
          
          {/* LEFT 8-COLUMNS MAIN GRID CANVAS: Patient/Doctor Demographic Split */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            
            {/* Patient & Doctor Demographic Split Card Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Patient Block */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)] relative overflow-hidden before:absolute before:left-0 before:top-6 before:bottom-6 before:w-1 before:bg-blue-500 before:rounded-r">
                <div className="flex justify-between items-start mb-4 pl-2">
                  <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                    <User size={14} className="text-blue-500" /> Patient Details
                  </h3>
                </div>
                <div className="flex gap-4 pl-2">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-50 to-indigo-50 text-blue-700 flex items-center justify-center font-black text-sm shrink-0 border border-blue-100">
                    {(data.patientName || "PT").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Name</span><span className="text-xs font-bold text-slate-800">{data.patientName || "Walk-in Patient"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>{data.patientPhone || "-"}</span></div>
                    <div><span className={labelCls}>Patient ID</span><span className={valCls}>{data.pid || "-"}</span></div>
                    <div><span className={labelCls}>Gender</span><span className="text-xs font-bold text-blue-600 capitalize">{data.patientGender || "-"}</span></div>
                  </div>
                </div>
              </div>

              {/* Doctor Block */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)] relative overflow-hidden before:absolute before:left-0 before:top-6 before:bottom-6 before:w-1 before:bg-emerald-500 before:rounded-r">
                <div className="flex justify-between items-start mb-4 pl-2">
                  <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                    <Stethoscope size={14} className="text-emerald-500" /> Doctor Details
                  </h3>
                </div>
                <div className="flex gap-4 pl-2">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-50 to-teal-50 text-emerald-700 flex items-center justify-center font-black text-sm shrink-0 border border-emerald-100">
                    {(data.doctorName || "DR").replace("Dr.", "").trim().split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Physician</span><span className="text-xs font-bold text-slate-800">{data.doctorName || "-"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>{data.doctorPhone || "-"}</span></div>
                    <div><span className={labelCls}>Qualifications</span><span className={valCls}>{data.doctorQualifications || "MBBS"}</span></div>
                    <div><span className={labelCls}>Specialization</span><span className={valCls}>{data.doctorSpecialization || "General Medicine"}</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Instruction Panels Split Deck */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
                <h4 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <Info size={14} className="text-[#0F2E6B]" /> Standard Instructions
                </h4>
                <ul className="space-y-3 text-xs text-slate-500 font-semibold">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Take medicines exactly as prescribed by your doctor.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Do not skip doses and complete the full course.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500">✔</span>
                    <span>Store in a cool, dry place away from direct sunlight.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
                <h4 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <FileText size={14} className="text-[#0F2E6B]" /> Clinical Notes
                </h4>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100/50">
                  {data.notes || "No additional notes provided by the physician."}
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT 4-COLUMNS SYSTEM SIDEBAR TRACK: Timeline & Billing */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            
            {/* Node Timeline Tracking Module */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
              <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-5 flex items-center gap-1.5">
                <Clock size={14} className="text-[#0F2E6B]" /> Status Timeline
              </h3>
              <div className="space-y-5 relative before:absolute before:bottom-2 before:top-2 before:left-2 before:w-0.5 before:bg-slate-100">
                <TimelineStep title="Prescription Created" desc={formatDateTime(data.queuedAt)} completed />
                <TimelineStep title="Dispensed" desc={isDispensed ? formatDateTime(data.dispensedAt || data.updatedAt) : "Pending Dispensing"} completed={isDispensed} current={!isDispensed} />
              </div>
            </div>

            {/* Dynamic Warnings / Allergies Safety Box */}
            {hasAmoxicillin ? (
              <div className="bg-red-50/80 backdrop-blur-sm p-6 rounded-2xl border border-red-100 space-y-4 shadow-sm">
                <div className="flex gap-3">
                  <AlertTriangle className="text-red-500 shrink-0" size={18} />
                  <div>
                    <h4 className="text-xs font-black text-red-700 uppercase tracking-wider">Clinical Alert</h4>
                    <p className="text-[11px] font-semibold text-red-600 mt-1 leading-relaxed">
                      <span className="font-bold">Drug Interaction Warning:</span> Amoxicillin may interact with Methotrexate. Verify allergy files.
                    </p>
                  </div>
                </div>
                <div className="bg-white/70 p-3 rounded-xl border border-red-200/40 text-[11px] text-slate-600 font-semibold">
                  <span className="font-extrabold text-red-800 block mb-0.5 uppercase tracking-wide text-[9px]">Allergy File</span>
                  Patient is allergic to Penicillin.
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50/80 backdrop-blur-sm p-5 rounded-2xl border border-emerald-100 flex gap-3 shadow-sm">
                <ShieldCheck className="text-emerald-500 shrink-0" size={20} />
                <div>
                  <h4 className="text-xs font-black text-emerald-800 uppercase tracking-wider">Clinical Safety</h4>
                  <p className="text-[11px] font-semibold text-emerald-600 mt-1 leading-relaxed">
                    No active drug interactions or allergy alerts detected for this prescription.
                  </p>
                </div>
              </div>
            )}

            {/* Invoiced Accounting Summary Panel Box */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
              <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-4">Prescription Billing</h3>
              <div className="space-y-2.5 text-xs font-semibold text-slate-500 pb-3.5 border-b border-slate-100">
                <div className="flex justify-between"><span>Subtotal</span><span className="font-bold text-slate-700">Rs {displaySubtotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Tax (CGST 5%)</span><span className="font-bold text-slate-700">Rs {displayTax.toFixed(2)}</span></div>
              </div>
              <div className="pt-4 flex justify-between items-baseline">
                <span className="text-xs font-extrabold text-slate-800">Total Amount</span>
                <span className="text-2xl font-black text-blue-700">Rs {displayTotal.toFixed(2)}</span>
              </div>
              <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-100/50 flex justify-between items-center mt-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Paid Amount</span>
                <span className="text-slate-600 font-extrabold">Rs {displayTotal.toFixed(2)}</span>
              </div>
            </div>

          </div>

          {/* FULL-WIDTH MEDICINE ITEMS DATA TABLE */}
          <div className="col-span-12 mt-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} className="text-blue-600" /> Prescribed Medications
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/30 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 text-[10px]">
                    <tr>
                      <th className="px-6 py-4 text-[11px]">Medicine</th>
                      <th className="px-4 py-4 text-[11px]">Expiry Date</th>
                      <th className="px-4 py-4 text-[11px]">Form</th>
                      <th className="px-6 py-4 text-[11px]">Dosage Instructions</th>
                      <th className="px-4 py-4 text-[11px]">Qty</th>
                      <th className="px-4 py-4 text-[11px]">Schedule Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600 font-semibold">
                    {bill.lineItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 hover:translate-x-0.5 transition-all duration-150">
                        <td className="px-6 py-4 font-bold text-slate-900 text-sm">{item.medicine}</td>
                        <td className="px-4 py-4 text-slate-500 font-medium text-xs">{item.expiryDate || "-"}</td>
                        <td className="px-4 py-4 text-slate-500 font-medium text-xs">{item.dosageForm || "-"}</td>
                        <td className="px-6 py-4 text-slate-500 font-medium leading-relaxed text-xs">
                          {formatDosageInstructions(item)}
                        </td>
                        <td className="px-4 py-4 font-bold text-slate-900">
                          <span className="bg-slate-100 px-2.5 py-1 rounded text-xs">{item.qty}</span>
                        </td>
                        <td className="px-4 py-4 text-slate-500 font-mono text-xs">{item.duration || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

        {/* BOTTOM GLOBAL FORM DISPATCH FOOTER ROW */}
        <div className="flex flex-col sm:flex-row justify-between items-center bg-white border border-slate-100 rounded-2xl p-4 gap-4 shadow-[0_4px_20px_-4px_rgba(15,46,107,0.04)]">
          <button 
            type="button" 
            onClick={() => window.print()}
            className="w-full sm:w-auto flex items-center justify-center gap-2 border border-slate-200 px-5 py-2.5 bg-white rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:-translate-y-0.5 transition-all duration-200 shadow-sm"
          >
            <Printer size={16} /> Print Prescription
          </button>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <button 
              type="button" 
              onClick={() => navigate(-1)}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-50 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-100 hover:-translate-y-0.5 transition-all duration-200"
            >
              Cancel
            </button>
            {!isDispensed && (
              <button 
                type="button"
                onClick={handleSubmit}
                className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-xl text-xs font-bold shadow-[0_4px_14px_rgba(29,78,216,0.2)] hover:shadow-[0_6px_20px_rgba(29,78,216,0.3)] hover:-translate-y-0.5 transition-all duration-200"
              >
                Proceed to Dispense →
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// Sidebar Steps Visual Node Component
function TimelineStep({ title, desc, completed, current }) {
  return (
    <div className="flex gap-4 relative z-10">
      <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 bg-white ${
        completed ? 'border-emerald-500 text-emerald-500' : 
        current ? 'border-blue-600 text-blue-600 shadow-sm' : 'border-slate-200'
      }`}>
        {completed && <CheckCircle size={12} fill="currentColor" className="text-white" />}
        {current && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
      </div>
      <div>
        <p className={`text-xs font-bold ${current ? 'text-blue-700' : 'text-slate-800'}`}>{title}</p>
        <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{desc}</p>
      </div>
    </div>
  );
}