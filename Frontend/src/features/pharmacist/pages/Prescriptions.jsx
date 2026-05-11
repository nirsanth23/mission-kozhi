import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Inbox,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { usePrescription } from "../context/PrescriptionContext.jsx";
import { useMedicines } from "../context/MedicineContext.jsx";
import PrescriptionListCard from "../components/PrescriptionListCard.jsx";
import PharmacistButton from "../components/PharmacistButton.jsx";
import { getPrescriptionRows } from "../utils/prescriptionViewModels.js";

export default function Prescriptions() {
  const { pendingPrescriptions, patientHistory } = usePrescription();
  const { medicines } = useMedicines();
  const [searchParams, setSearchParams] = useSearchParams();
  // Persist the active tab in the URL so the user's view preference survives a page refresh.
  // This also makes tab state shareable via URL and integrates with browser history.
  const initialTab = searchParams.get("tab") === "finished" ? "finished" : "pending";
  const [activeTab, setActiveTab] = useState(initialTab);
  const isFinishedTab = activeTab === "finished";

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // When switching tabs, reset pagination to page 1 so users always see fresh results
  // and the URL reflects the new tab to preserve navigation state.
  const setTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "finished" ? { tab: "finished" } : {});
    setCurrentPage(1);
  };

  // Compute the active tab's prescription list (pending or finished) along with enriched
  // display data (formatted dates, billing amounts) only when inputs change to avoid
  // expensive recalculations on every render.
  const currentRows = useMemo(
    () => getPrescriptionRows(activeTab, pendingPrescriptions, patientHistory, medicines),
    [activeTab, pendingPrescriptions, patientHistory, medicines]
  );

  // Slice the full list into pages so large prescription lists don't render all cards at once,
  // keeping the UI fast and responsive.
  const totalPages = Math.ceil(currentRows.length / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return currentRows.slice(startIndex, startIndex + itemsPerPage);
  }, [currentRows, currentPage]);

  return (
    <div className="min-h-screen bg-[#E6E8EB80] text-slate-900" style={{ fontFamily: "Poppins" }}>
      <div className="mx-auto max-w-5xl px-6 py-12">

        <header className="mb-10 flex flex-col items-center text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Prescriptions
          </h1>
          <p className="mt-3 text-lg text-slate-500">
            Manage and dispense medical orders          </p>
        </header>

        <div className="flex justify-center mb-12">
          <div className="inline-flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200 shadow-inner">
            <button
              onClick={() => setTab("pending")}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${activeTab === "pending"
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
              className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${activeTab === "finished"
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

        <div className="space-y-4">
          {paginatedRows.map((item, idx) => (
            <PrescriptionListCard
              key={`${item.dbId || item.pid}-${idx}`}
              item={item}
              isFinished={isFinishedTab}
            />
          ))}

          {/* Show a friendly empty state message so users know the list is empty vs. loading. */}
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

        {/* Show pagination controls only when there are results to avoid cluttering the empty state. */}
        {currentRows.length > 0 && (
          <div className="mt-8 flex items-center justify-between">
            <p className="text-sm text-slate-700 font-medium">
              Showing {currentRows.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} to {Math.min(currentPage * itemsPerPage, currentRows.length)} of {currentRows.length} results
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