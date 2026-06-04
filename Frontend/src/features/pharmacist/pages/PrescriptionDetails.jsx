import React, { useMemo, useState, useEffect } from "react";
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
  Info
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { calculatePrescriptionBill, formatBillAmount } from "../utils/prescriptionBilling.js";
import { resolvePrescriptionDetailsData } from "../utils/prescriptionViewModels.js";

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

  const [isVerified, setIsVerified] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  useEffect(() => {
    if (isDispensed) {
      setIsVerified(true);
      setIsPaid(true);
    }
  }, [isDispensed]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F2F4F7] flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[32px] shadow-xl border border-slate-100 text-center max-w-md">
          <h2 className="text-2xl font-black text-slate-900">Prescription Not Found</h2>
          <button onClick={() => navigate(-1)} className="mt-6 font-bold text-[#0F2E6B] underline">Go Back</button>
        </div>
      </div>
    );
  }

  const handleSubmit = async () => {
    await submitDispense(data.pid, bill.total * 1.05);
    navigate("/prescriptions?tab=finished");
  };

  const labelCls = "text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-0.5";
  const valCls = "text-xs font-bold text-slate-800";

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      <div className="max-w-7xl mx-auto">

        {/* Breadcrumb Header Nav */}
        <div className="text-xs font-bold text-slate-400 mb-4 flex items-center gap-2">
          <Link to="/prescriptions" className="hover:text-slate-600">prescription</Link>
          <span>/</span>
          <span className="text-[#0F2E6B]">Prescription Details</span>
        </div>

        {/* Prescription Metadata Sub-header Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-[#0F2E6B]">Prescription Details</h1>
              <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded border ${isDispensed
                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                : 'bg-amber-50 text-amber-600 border-amber-100'
                }`}>
                {isDispensed ? "Dispensed" : "Pending"}
              </span>
            </div>
            <p className="text-slate-500 text-xs font-medium mt-0.5">Overview for Monday, Oct 23rd • Shift: Morning (Inpatient)</p>
          </div>

          <div className="bg-white px-6 py-3 rounded-xl shadow-sm border border-slate-100 grid grid-cols-4 gap-8">
            <div>
              <span className={labelCls}>RX ID</span>
              <span className="text-xs font-extrabold text-blue-700">RX-{data.dbId || data.pid}</span>
            </div>
            <div>
              <span className={labelCls}>STATUS</span>
              <span className={`text-xs font-extrabold ${isDispensed ? 'text-emerald-600' : 'text-amber-600'}`}>
                {isDispensed ? "Dispensed" : "Pending"}
              </span>
            </div>
            <div><span className={labelCls}>ISSUE DATE</span><span className={valCls}>Today, 10 May 2024</span></div>
            <div><span className={labelCls}>PRESCRIPTION TYPE</span><span className="text-xs font-extrabold text-slate-800">New Prescription</span></div>
          </div>
        </div>

        {/* Master Column Blueprint */}
        <div className="grid grid-cols-12 gap-6 items-start">

          {/* LEFT 8-COLUMNS MAIN GRID CANVAS */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

            {/* Patient & Doctor Demographic Split Card Row */}
            <div className="grid grid-cols-2 gap-6">
              {/* Patient Block */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xs font-extrabold text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                    <User size={14} /> Patient Details
                  </h3>
                  <button type="button" className="text-[10px] font-bold text-blue-600 hover:underline">View Full Profile</button>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0 border border-slate-200">AS</div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Name</span><span className="text-xs font-extrabold text-slate-800">{data.patientName || "Anita Sharma"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>+91 98765 43210</span></div>
                    <div><span className={labelCls}>Patient ID</span><span className={valCls}>PAT-10345</span></div>
                    <div><span className={labelCls}>Blood Group</span><span className="text-xs font-extrabold text-red-600">B+</span></div>
                  </div>
                </div>
              </div>

              {/* Doctor Block */}
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xs font-extrabold text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                    <Stethoscope size={14} /> Doctor Details
                  </h3>
                  <button type="button" className="text-[10px] font-bold text-blue-600 hover:underline">View Doctor Profile</button>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0 border border-slate-200">PN</div>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 w-full">
                    <div><span className={labelCls}>Physician</span><span className="text-xs font-extrabold text-slate-800">{data.doctorName || "Dr. Priya Nair"}</span></div>
                    <div><span className={labelCls}>Contact</span><span className={valCls}>+91 87654 32109</span></div>
                    <div><span className={labelCls}>Designation</span><span className={valCls}>MBBS, MD (General)</span></div>
                    <div><span className={labelCls}>Clinic Location</span><span className={valCls}>City Clinic, Bangalore</span></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Medicine Items Data Table Sheet */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/40">
                <h3 className="text-xs font-extrabold text-[#0F2E6B] uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} /> Medicine List
                </h3>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/50 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3">Medicine</th>
                    <th className="px-4 py-3">Form</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-4 py-3">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-slate-700 font-bold">
                  {bill.lineItems.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-slate-900">{item.medicine}</td>
                      <td className="px-4 py-4 text-slate-500 font-medium">{item.dosageForm || "Capsule"}</td>
                      <td className="px-4 py-4 text-slate-900">{item.qty}</td>
                      <td className="px-4 py-4 text-slate-600">{item.duration || "4 Days"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Instruction Panels Split Deck */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h4 className="text-xs font-extrabold text-[#0F2E6B] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <Info size={14} /> Dosage Instructions
                </h4>
                <ul className="space-y-3 text-xs text-slate-600 font-medium">
                  <li className="flex items-start gap-2">✔ <span>Take medicines exactly as prescribed by your doctor.</span></li>
                  <li className="flex items-start gap-2">✔ <span>Do not skip doses and complete the full course.</span></li>
                  <li className="flex items-start gap-2">✔ <span>Store in a cool, dry place away from direct sunlight.</span></li>
                </ul>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h4 className="text-xs font-extrabold text-[#0F2E6B] uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <FileText size={14} /> Additional Notes
                </h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {data.notes || "No additional notes provided."}
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT 4-COLUMNS SYSTEM SIDEBAR TRACK */}
          <div className="col-span-12 lg:col-span-4 space-y-6">

            {/* Dispensing Checklist Module */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-5 flex items-center gap-1.5">
                <Clock size={14} /> Dispensing Checklist
              </h3>
              <div className="space-y-2">

                {/* 1. Prescription Created */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    checked={true}
                    onChange={() => { }}
                    onClick={(e) => e.preventDefault()}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-300 rounded cursor-default focus:ring-emerald-500"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800">Prescription Created</p>
                    <p className="text-[10px] text-slate-400 font-medium">10 May 2024, 10:00 AM</p>
                  </div>
                </div>

                {/* 2. Verified by Pharmacist */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    id="verify-rx"
                    checked={isVerified}
                    disabled={isDispensed}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-400 rounded focus:ring-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <label htmlFor="verify-rx" className="cursor-pointer disabled:cursor-not-allowed">
                    <p className={`text-xs font-bold ${isVerified ? 'text-emerald-700' : 'text-slate-800'}`}>{isVerified ? "Prescription Verified" : "Verify prescription details"}</p>
                  </label>
                </div>

                {/* 3. Bill Paid */}
                <div className="flex gap-3 items-center p-1">
                  <input
                    type="checkbox"
                    id="pay-bill"
                    checked={isPaid}
                    disabled={isDispensed}
                    onChange={(e) => setIsPaid(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 accent-emerald-600 bg-white border-slate-400 rounded focus:ring-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <label htmlFor="pay-bill" className="cursor-pointer disabled:cursor-not-allowed">
                    <p className={`text-xs font-bold ${isPaid ? 'text-emerald-700' : 'text-slate-800'}`}>{isPaid ? "Bill Paid" : "Mark bill as paid"}</p>
                  </label>
                </div>

              </div>
            </div>

            {/* Context Clinical Alert Warning Window */}
            {(() => {
              const hasAllergies = data.allergies && data.allergies.trim().toLowerCase() !== "none" && data.allergies.trim() !== "";
              return (
                <div className={`p-5 rounded-2xl border space-y-3 ${hasAllergies ? "bg-red-50 border-red-100" : "bg-emerald-50 border-emerald-100"}`}>
                  <div className="flex gap-3 items-start">
                    {hasAllergies
                      ? <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
                      : <CheckCircle className="text-emerald-500 shrink-0 mt-0.5" size={16} />}
                    <div>
                      <h4 className={`text-xs font-black uppercase tracking-wider ${hasAllergies ? "text-red-700" : "text-emerald-700"}`}>
                        Allergy Status
                      </h4>
                      <p className={`text-[11px] font-semibold mt-1 leading-relaxed ${hasAllergies ? "text-red-600" : "text-emerald-600"}`}>
                        {hasAllergies
                          ? `Patient is allergic to ${data.allergies}.`
                          : "No known allergies recorded."}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Invoiced Accounting Summary Panel Box */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-xs font-black text-[#0F2E6B] uppercase tracking-wider mb-4">Prescription Summary</h3>
              <div className="space-y-2 text-xs font-medium text-slate-600 pb-3 border-b border-slate-100">
                <div className="flex justify-between">
                  <span>Subtotal ({bill.lineItems.length} {bill.lineItems.length === 1 ? 'Item' : 'Items'})</span>
                  <span className="font-bold text-slate-800">₹ {bill.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (CGST 5%)</span>
                  <span className="font-bold text-slate-800">₹ {(bill.total * 0.05).toFixed(2)}</span>
                </div>
              </div>
              <div className="pt-3 flex justify-between items-baseline">
                <span className="text-xs font-extrabold text-slate-800">Total Amount</span>
                <span className="text-xl font-black text-blue-700">₹ {(bill.total * 1.05).toFixed(2)}</span>
              </div>
            </div>

          </div>

        </div>

        {/* BOTTOM GLOBAL FORM DISPATCH FOOTER ROW */}
        <div className="mt-8 flex flex-col sm:flex-row justify-between items-center bg-white border border-slate-100 rounded-2xl p-4 gap-4 shadow-sm">
          <button
            type="button"
            className="flex items-center gap-2 border border-slate-200 px-4 py-2 bg-white rounded-xl text-xs font-bold text-slate-600 shadow-sm hover:bg-slate-50 transition-all"
          >
            <Printer size={16} /> Print Prescription
          </button>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 bg-slate-50 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-100 transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!isVerified || !isPaid || isDispensed}
              className={`px-6 py-2.5 text-white rounded-xl text-xs font-bold shadow-lg transition-all ${(!isVerified || !isPaid || isDispensed)
                ? 'bg-slate-300 shadow-none cursor-not-allowed text-slate-500'
                : 'bg-[#0F2E6B] shadow-blue-900/10 hover:bg-[#153b82]'
                }`}
            >
              {isDispensed ? "Dispensed" : "Proceed to Dispense →"}
            </button>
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
      <div className={`w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0 border-2 bg-white ${completed ? 'border-emerald-500 text-emerald-500' :
        current ? 'border-blue-600 text-blue-600 shadow-sm' : 'border-slate-200'
        }`}>
        {completed && <CheckCircle size={10} fill="currentColor" className="text-white" />}
        {current && <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
      </div>
      <div>
        <p className={`text-xs font-extrabold ${current ? 'text-blue-700' : 'text-slate-800'}`}>{title}</p>
        <p className="text-[10px] text-slate-400 font-medium mt-0.5">{desc}</p>
      </div>
    </div>
  );
}