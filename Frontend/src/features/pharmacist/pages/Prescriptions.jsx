import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { 
  Inbox,
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PrescriptionListCard from "../components/PrescriptionListCard.jsx";
import { getPrescriptionRows } from "../utils/prescriptionViewModels.js";

export default function Prescriptions() {
  const { pendingPrescriptions, patientHistory } = usePrescription();
  const { medicines } = useMedicines();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "finished" ? "finished" : "pending";
  const [activeTab, setActiveTab] = useState(initialTab);
  const isFinishedTab = activeTab === "finished";

  const setTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "finished" ? { tab: "finished" } : {});
  };

  const currentRows = useMemo(
    () => getPrescriptionRows(activeTab, pendingPrescriptions, patientHistory, medicines),
    [activeTab, pendingPrescriptions, patientHistory, medicines]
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
              onClick={() => setTab("pending")}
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
              onClick={() => setTab("finished")}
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
          {currentRows.map((item, idx) => (
            <PrescriptionListCard
              key={`${item.dbId || item.pid}-${idx}`}
              item={item}
              isFinished={isFinishedTab}
            />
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