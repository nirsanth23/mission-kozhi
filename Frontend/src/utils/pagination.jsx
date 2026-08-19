import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Generate an array of page numbers and ellipsis strings for pagination navigation.
 * E.g., [1, 2, 3, 4, '...', 10] or [1, '...', 4, 5, 6, '...', 10]
 */
export const generatePagination = (currentPage, totalPages) => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, '...', totalPages];
  } else if (currentPage >= totalPages - 2) {
    return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  } else {
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  }
};

/**
 * Reusable Table Pagination Component matching the Hospital Management System standard design.
 * 
 * Props:
 * - currentPage (number): Currently active page (1-based)
 * - totalPages (number): Total number of pages
 * - totalItems (number): Total number of items across all pages
 * - rowsPerPage (number): Items per page (e.g., 5, 10, 20, 50)
 * - onPageChange (function): Callback when page changes (newPage) => void
 * - onRowsPerPageChange (function): Callback when rowsPerPage changes (newRowsPerPage) => void
 * - rowsPerPageOptions (array): Options for rows per page dropdown, defaults to [5, 10, 20, 50]
 * - itemLabel (string): Singular/plural label, defaults to "ITEMS"
 * - className (string): Extra container CSS classes
 * - showRowsPerPage (boolean): Whether to display rows per page dropdown, defaults to true
 */
export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  rowsPerPage = 10,
  onPageChange,
  onRowsPerPageChange,
  rowsPerPageOptions = [5, 10, 20, 50],
  itemLabel = "ITEMS",
  className = "",
  showRowsPerPage = true,
}) {
  if (!totalItems || totalItems <= 0) return null;

  const safeCurrentPage = Math.max(1, Math.min(currentPage, totalPages || 1));
  const pages = generatePagination(safeCurrentPage, totalPages || 1);

  const startItem = (safeCurrentPage - 1) * rowsPerPage + 1;
  const endItem = Math.min(safeCurrentPage * rowsPerPage, totalItems);

  const handlePageClick = (page) => {
    if (page === "..." || page === safeCurrentPage) return;
    if (onPageChange) onPageChange(page);
  };

  const handlePrev = () => {
    if (safeCurrentPage > 1 && onPageChange) {
      onPageChange(safeCurrentPage - 1);
    }
  };

  const handleNext = () => {
    if (safeCurrentPage < totalPages && onPageChange) {
      onPageChange(safeCurrentPage + 1);
    }
  };

  return (
    <div
      className={`px-6 py-3.5 flex flex-col sm:flex-row justify-between items-center bg-slate-50/50 gap-4 border-t border-slate-100 ${className}`}
    >
      {/* Left: Showing Range Info */}
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        SHOWING {startItem} TO {endItem} OF {totalItems} {itemLabel}
      </span>

      {/* Right: Controls */}
      <div className="flex items-center gap-6">
        {/* Page Buttons */}
        <div className="flex items-center gap-1">
          {/* Previous Button */}
          <button
            type="button"
            disabled={safeCurrentPage === 1}
            onClick={handlePrev}
            className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:bg-slate-50 transition cursor-pointer text-slate-600 flex items-center justify-center"
            title="Previous Page"
          >
            <ChevronLeft size={14} />
          </button>

          {/* Numbered Page Buttons */}
          {pages.map((page, idx) => {
            if (page === "...") {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="h-7 w-7 flex items-center justify-center font-bold text-xs text-slate-400 select-none"
                >
                  ...
                </span>
              );
            }

            const isActive = safeCurrentPage === page;
            return (
              <button
                key={`page-${page}`}
                type="button"
                onClick={() => handlePageClick(page)}
                className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#061E8A] text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"
                }`}
              >
                {page}
              </button>
            );
          })}

          {/* Next Button */}
          <button
            type="button"
            disabled={safeCurrentPage === totalPages}
            onClick={handleNext}
            className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:bg-slate-50 transition cursor-pointer text-slate-600 flex items-center justify-center"
            title="Next Page"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Rows Per Page Dropdown */}
        {showRowsPerPage && onRowsPerPageChange && (
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <span>ROWS:</span>
            <select
              value={rowsPerPage}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                onRowsPerPageChange(newSize);
              }}
              className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm cursor-pointer text-xs font-semibold"
            >
              {rowsPerPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}

export { Pagination };
