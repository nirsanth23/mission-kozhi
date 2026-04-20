import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { 
  ChevronRight, 
  Clock, 
  CheckCircle, 
  User, 
  ArrowRight,
  Inbox,
  Calendar
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import { calculatePrescriptionBill, formatBillAmount } from "../utils/prescriptionBilling.js";

export default function Prescriptions() {
  const { pendingPrescriptions, patientHistory } = usePrescription();
  const { medicines } = useMedicines();
  const [activeTab, setActiveTab] = useState("pending");

  const currentRows = useMemo(() => {
    const list = activeTab === "pending" ? pendingPrescriptions : patientHistory;
    return [...list].reverse(); // Show latest first
  }, [activeTab, pendingPrescriptions, patientHistory]);

  const currentRowsWithBill = useMemo(
    () =>
      currentRows.map((item) => ({
        ...item,
        bill: calculatePrescriptionBill(item.items, medicines),
      })),
    [currentRows, medicines]
  );

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900" style={{ fontFamily: "Poppins" }}>
      <div className="mx-auto max-w-5xl px-6 py-12">
        
        {/* Header Area */}
        <header className="mb-10 flex flex-col items-center text-center">
          {/* <div className="bg-primary/10 text-primary px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4">
            Pharmacy Management
          </div> */}
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Prescriptions
          </h1>
          <p className="mt-3 text-lg text-slate-500">
                Manage and dispense medical orders          </p>
        </header>

        {/* The Toggle Switcher */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200 shadow-inner">
            <button
              onClick={() => setActiveTab("pending")}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                activeTab === "pending" 
                ? "bg-white text-primary shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Pending
              <span className={`ml-1 px-2 py-0.5 rounded-md text-[10px] ${activeTab === 'pending' ? 'bg-primary/15 text-primary' : 'bg-slate-200'}`}>
                {pendingPrescriptions.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab("finished")}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                activeTab === "finished" 
                ? "bg-white text-emerald-600 shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Finished
              <span className={`ml-1 px-2 py-0.5 rounded-md text-[10px] ${activeTab === 'finished' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200'}`}>
                {patientHistory.length}
              </span>
            </button>
          </div>
        </div>

        {/* Content List */}
        <div className="space-y-4">
          {currentRowsWithBill.map((item, idx) => (
            activeTab === "finished" ? (
              <Link
                key={idx}
                to={`/prescription/${item.pid}?source=finished&id=${item.dbId ?? ""}`}
                className="group relative block bg-white border border-slate-200 p-3 rounded-3xl hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-100/60 transition-all duration-300"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  {/* Left: Patient Info */}
                  <div className="flex items-start gap-5">
                    <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'pending' ? 'bg-primary/10 text-primary' : 'bg-emerald-50 text-emerald-600'}`}>
                      <User size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                        {item.patientName || "Walk-in Patient"}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm font-medium text-slate-400 uppercase tracking-tighter">
                        <span>ID: {item.pid}</span>
                        <span className="h-1 w-1 bg-slate-300 rounded-full" />
                        <span>Doc: {item.doctorName || item.doctorId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Meta & Action */}
                  <div className="flex items-center justify-between md:justify-end gap-8 pt-0 md:pt-0">
                    <div className="flex flex-col items-start md:items-end">
                      <div className="flex items-center gap-1.5 text-slate-600 text-sm font-semibold">
                        <Calendar size={14} className="text-slate-400" />
                        {item.date || item.dt}
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-500">
                        Bill: {formatBillAmount(item.bill.total)}
                      </div>
                      <div className={`mt-1 text-xs font-bold uppercase tracking-widest ${activeTab === 'pending' ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {activeTab === 'pending' ? 'Needs Dispensing' : 'Completed'}
                      </div>
                    </div>

                    <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <CheckCircle size={20} />
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div 
                key={idx}
                className="group relative bg-white border border-slate-200 p-3 rounded-3xl hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                
                  {/* Left: Patient Info */}
                  <div className="flex items-start gap-5">
                    <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'pending' ? 'bg-primary/10 text-primary' : 'bg-emerald-50 text-emerald-600'}`}>
                      <User size={28} />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-primary transition-colors">
                        {item.patientName || "Walk-in Patient"}
                      </h3>
                      <div className="flex items-center gap-3 mt-1 text-sm font-medium text-slate-400 uppercase tracking-tighter">
                        <span>ID: {item.pid}</span>
                        <span className="h-1 w-1 bg-slate-300 rounded-full" />
                        <span>Doc: {item.doctorName || item.doctorId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Meta & Action */}
                  <div className="flex items-center justify-between md:justify-end gap-8 pt-0 md:pt-0">
                    <div className="flex flex-col items-start md:items-end">
                      <div className="flex items-center gap-1.5 text-slate-600 text-sm font-semibold">
                        <Calendar size={14} className="text-slate-400" />
                        {item.date || item.dt}
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-500">
                        Bill: {formatBillAmount(item.bill.total)}
                      </div>
                      <div className={`mt-1 text-xs font-bold uppercase tracking-widest ${activeTab === 'pending' ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {activeTab === 'pending' ? 'Needs Dispensing' : 'Completed'}
                      </div>
                    </div>

                    <Link
                      to={`/prescription/${item.pid}`}
                      className="h-12 w-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center hover:bg-primary hover:scale-110 transition-all duration-200 shadow-lg shadow-slate-200"
                    >
                      <ArrowRight size={20} />
                    </Link>
                  </div>
                </div>
              </div>
            )
          ))}

          {/* Empty State */}
          {currentRows.length === 0 && (
            <div className="bg-slate-50 rounded-[40px] border-2 border-dashed border-slate-200 py-20 flex flex-col items-center">
              <div className="bg-white p-4 rounded-3xl shadow-sm mb-4">
                <Inbox size={48} className="text-slate-300" />
              </div>
              <p className="text-slate-900 font-bold text-lg">All caught up!</p>
              <p className="text-slate-500 mt-1">No {activeTab} prescriptions found in the system.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}