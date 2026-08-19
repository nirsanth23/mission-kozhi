import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Generates an array of page numbers and ellipsis strings for pagination controls.
 * E.g., [1, 2, 3, 4, '...', 10] or [1, '...', 4, 5, 6, '...', 10]
 *
 * @param {number} currentPage - Currently active page (1-based)
 * @param {number} totalPages - Total number of pages
 * @returns {(number|string)[]} Array of page numbers and '...' strings
 */
export const generatePagination = (currentPage, totalPages) => {
  if (!totalPages || totalPages <= 0) return [1];

  if (totalPages <= 5) {
    // If 5 or fewer pages, show all pages
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    // Near the start
    return [1, 2, 3, 4, '...', totalPages];
  } else if (currentPage >= totalPages - 2) {
    // Near the end
    return [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  } else {
    // In the middle
    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
  }
};

/**
 * Standard page size options for tables across portals.
 */
export const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

/**
 * Helper to slice data array for the current page and itemsPerPage.
 *
 * @param {Array} data - Full dataset
 * @param {number} currentPage - Active page number (1-based)
 * @param {number} itemsPerPage - Rows per page
 * @returns {Array} Sliced dataset for current view
 */
export const paginateData = (data = [], currentPage = 1, itemsPerPage = 10) => {
  if (!Array.isArray(data)) return [];
  const startIndex = (currentPage - 1) * itemsPerPage;
  return data.slice(startIndex, startIndex + itemsPerPage);
};

/**
 * Custom React hook to manage pagination state effortlessly across portals.
 *
 * @param {Array} data - The dataset to paginate
 * @param {number} initialParam1 - Default rows per page (default: 10)
 * @param {number} initialParam2 - Default starting page (default: 1)
 */
export const usePagination = (data = [], initialParam1 = 10, initialParam2 = 1) => {
  let initialItemsPerPage = 10;
  let initialPage = 1;

  if (typeof initialParam1 === 'number' && typeof initialParam2 === 'number') {
    if (initialParam1 === 1 && initialParam2 > 1) {
      initialPage = 1;
      initialItemsPerPage = initialParam2;
    } else {
      initialItemsPerPage = initialParam1;
      initialPage = initialParam2;
    }
  } else if (typeof initialParam1 === 'number') {
    initialItemsPerPage = initialParam1;
  }

  const [currentPage, setCurrentPage] = React.useState(initialPage);
  const [itemsPerPage, setItemsPerPageState] = React.useState(initialItemsPerPage);

  // Auto-sync itemsPerPage if changed from outside by parent component
  React.useEffect(() => {
    let targetSize = 10;
    if (typeof initialParam1 === 'number' && typeof initialParam2 === 'number') {
      targetSize = (initialParam1 === 1 && initialParam2 > 1) ? initialParam2 : initialParam1;
    } else if (typeof initialParam1 === 'number') {
      targetSize = initialParam1;
    }
    setItemsPerPageState(targetSize);
  }, [initialParam1, initialParam2]);

  const totalItems = Array.isArray(data) ? data.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  // Auto-adjust current page if total pages shrinks
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const setItemsPerPage = (newSize) => {
    const size = Number(newSize);
    setItemsPerPageState(size);
    setCurrentPage(1); // Reset to page 1 on page size change
  };

  const paginatedData = React.useMemo(() => {
    return paginateData(data, currentPage, itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  return {
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalPages,
    totalItems,
    paginatedData,
    paginatedItems: paginatedData,
  };
};

/**
 * Universal, reusable Pagination component matching HMS design.
 * Supports both receptionist portal props and other portal props interchangeably.
 *
 * Props supported:
 * - currentPage (number)
 * - totalPages (number)
 * - totalItems (number)
 * - rowsPerPage / itemsPerPage (number)
 * - onPageChange (function)
 * - onRowsPerPageChange / onItemsPerPageChange (function)
 * - rowsPerPageOptions / pageSizeOptions (array)
 * - itemLabel / itemName (string)
 * - showRowsPerPage (boolean)
 * - className (string)
 */
export function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  rowsPerPage,
  itemsPerPage = 10,
  onPageChange,
  onRowsPerPageChange,
  onItemsPerPageChange,
  rowsPerPageOptions,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabel,
  itemName,
  className = '',
  showRowsPerPage = true,
}) {
  // Support prop aliases from both branches
  const effectiveRowsPerPage = rowsPerPage !== undefined ? rowsPerPage : itemsPerPage;
  const effectiveOnRowsChange = onRowsPerPageChange || onItemsPerPageChange;
  const effectiveOptions = rowsPerPageOptions || pageSizeOptions;
  const effectiveLabel = itemLabel || itemName || "ITEMS";

  if (!totalItems || totalItems <= 0) return null;

  const safeTotalPages = Math.max(1, totalPages || 1);
  const safeCurrentPage = Math.max(1, Math.min(currentPage, safeTotalPages));
  const pages = generatePagination(safeCurrentPage, safeTotalPages);

  const startItem = (safeCurrentPage - 1) * effectiveRowsPerPage + 1;
  const endItem = Math.min(safeCurrentPage * effectiveRowsPerPage, totalItems);

  const handlePageClick = (page) => {
    if (page === '...' || page === safeCurrentPage) return;
    if (onPageChange) onPageChange(page);
  };

  const handlePrev = () => {
    if (safeCurrentPage > 1 && onPageChange) {
      onPageChange(safeCurrentPage - 1);
    }
  };

  const handleNext = () => {
    if (safeCurrentPage < safeTotalPages && onPageChange) {
      onPageChange(safeCurrentPage + 1);
    }
  };

  return (
    <div
      className={`px-6 py-3.5 flex flex-col sm:flex-row justify-between items-center bg-slate-50/50 gap-4 border-t border-slate-100 ${className}`}
    >
      {/* Left: Showing Range Info */}
      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        SHOWING {startItem} TO {endItem} OF {totalItems} {effectiveLabel}
      </span>

      {/* Right: Controls */}
      <div className="flex items-center gap-6">
        {/* Page Buttons */}
        <div className="flex items-center gap-1">
          {/* Previous Button */}
          <button
            type="button"
            disabled={safeCurrentPage <= 1}
            onClick={handlePrev}
            className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:bg-slate-50 transition cursor-pointer text-slate-600 flex items-center justify-center"
            title="Previous Page"
            aria-label="Previous Page"
          >
            <ChevronLeft size={14} />
          </button>

          {/* Numbered Page Buttons */}
          {pages.map((page, idx) => {
            if (page === '...') {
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
                    ? 'bg-[#061E8A] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm'
                }`}
              >
                {page}
              </button>
            );
          })}

          {/* Next Button */}
          <button
            type="button"
            disabled={safeCurrentPage >= safeTotalPages}
            onClick={handleNext}
            className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:bg-slate-50 transition cursor-pointer text-slate-600 flex items-center justify-center"
            title="Next Page"
            aria-label="Next Page"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* Rows Per Page Dropdown */}
        {showRowsPerPage && effectiveOnRowsChange && (
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <span>ROWS:</span>
            <select
              value={effectiveRowsPerPage}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                effectiveOnRowsChange(newSize);
              }}
              className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm cursor-pointer text-xs font-semibold"
            >
              {effectiveOptions.map((opt) => (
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

export default Pagination;
