import React from "react";
import PharmacistButton from "./PharmacistButton.jsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PaginationControls({ currentPage, totalPages, onPrev, onNext }) {
  return (
    // Keep navigation predictable so long medicine lists are easier to browse.
    <div className="mt-6 flex items-center justify-between">
      <p className="text-sm text-slate-700">
        Showing {currentPage && totalPages ? `${String(currentPage).padStart(2, '0')}` : "00"} of {String(totalPages).padStart(2, '0')}
      </p>

      <div className="flex items-center gap-3">
        <PharmacistButton
          variant="iconSolid"
          size="squareMd"
          onClick={onPrev}
          disabled={currentPage === 1}
          className={currentPage === 1 ? "opacity-50 cursor-not-allowed" : ""}
        >
          <ChevronLeft size={18} />
        </PharmacistButton>

        <div className="flex items-center gap-2 rounded-lg bg-white shadow-card px-4 py-2">
          <span className="text-sm font-semibold text-slate-700">Page {String(currentPage).padStart(2, '0')} of {String(totalPages).padStart(2, '0')}</span>
        </div>

        <PharmacistButton
          variant="iconSolid"
          size="squareMd"
          onClick={onNext}
          disabled={currentPage === totalPages}
          className={currentPage === totalPages ? "opacity-50 cursor-not-allowed" : ""}
        >
          <ChevronRight size={18} />
        </PharmacistButton>
      </div>
    </div>
  );
}
