import React from "react";
import Pagination from "../../../utils/pagination.jsx";

export default function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage = 10,
  onPrev,
  onNext,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemName = "items",
  showRowsPerPage = true,
  className = "",
}) {
  const handlePageChange = (newPage) => {
    if (onPageChange) {
      onPageChange(newPage);
    } else if (newPage < currentPage && onPrev) {
      onPrev();
    } else if (newPage > currentPage && onNext) {
      onNext();
    }
  };

  return (
    <Pagination
      currentPage={currentPage}
      totalPages={totalPages}
      totalItems={totalItems}
      itemsPerPage={itemsPerPage}
      onPageChange={handlePageChange}
      onItemsPerPageChange={onItemsPerPageChange}
      pageSizeOptions={pageSizeOptions}
      itemName={itemName}
      showRowsPerPage={showRowsPerPage}
      className={className}
    />
  );
}
