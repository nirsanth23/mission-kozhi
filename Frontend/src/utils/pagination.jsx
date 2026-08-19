import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Generates an array of page numbers and ellipsis strings for pagination controls.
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
 * @param {number} initialItemsPerPage - Default rows per page (default: 10)
 * @param {number} initialPage - Default starting page (default: 1)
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
 * Universal, reusable Pagination component with "Rows per page" selector.
 *
 * @param {Object} props
 * @param {number} props.currentPage - Current active page
 * @param {number} props.totalPages - Total number of pages
 * @param {number} [props.totalItems] - Total count of items
 * @param {number} props.itemsPerPage - Current rows per page
 * @param {Function} props.onPageChange - Callback when page changes (newPage) => void
 * @param {Function} [props.onItemsPerPageChange] - Callback when rows-per-page changes (newSize) => void
 * @param {number[]} [props.pageSizeOptions] - Array of options for rows per page (default: [5, 10, 20, 50])
 * @param {string} [props.itemName] - Label for items (e.g. "patients", "rows", "records")
 * @param {boolean} [props.showRowsPerPage] - Whether to show the rows-per-page selector (default: true)
 * @param {string} [props.className] - Additional wrapper CSS classes
 */
export const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  totalItems,
  itemsPerPage = 10,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemName = 'entries',
  showRowsPerPage = true,
  className = '',
}) => {
  const safeTotalPages = Math.max(1, totalPages);
  const pages = generatePagination(currentPage, safeTotalPages);

  const startItem = totalItems !== undefined && totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const endItem = totalItems !== undefined ? Math.min(currentPage * itemsPerPage, totalItems) : 0;

  const handlePrev = () => {
    if (currentPage > 1 && onPageChange) {
      onPageChange(currentPage - 1);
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

      {/* Right: Page Navigation Buttons */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentPage <= 1}
          aria-label="Previous Page"
          className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors outline-none cursor-pointer bg-white"
        >
          <ChevronLeft size={16} />
        </button>

        {pages.map((page, idx) => {
          if (page === '...') {
            return (
              <span
                key={`dots-${idx}`}
                className="w-7 h-7 flex items-center justify-center text-gray-400 text-[12px] font-bold"
              >
                ...
              </span>
            );
          }

          const isActive = currentPage === page;

          return (
            <button
              type="button"
              key={`page-${page}`}
              onClick={() => onPageChange && onPageChange(page)}
              className={`w-7 h-7 rounded-lg text-[12px] font-bold transition-all outline-none cursor-pointer flex items-center justify-center
                ${
                  isActive
                    ? 'bg-white border-2 border-[#061E8A] text-[#061E8A] shadow-xs'
                    : 'border border-gray-200 text-gray-600 hover:bg-gray-50 bg-white'
                }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleNext}
          disabled={currentPage >= safeTotalPages}
          aria-label="Next Page"
          className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors outline-none cursor-pointer bg-white"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
