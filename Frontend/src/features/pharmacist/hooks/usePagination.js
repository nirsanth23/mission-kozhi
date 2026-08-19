import { useState, useMemo, useEffect } from "react";
import { paginateData } from "../../../utils/pagination.jsx";

export default function usePagination(items = [], initialPage = 1, initialPerPage = 10) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [itemsPerPage, setItemsPerPage] = useState(initialPerPage);

  // Sync itemsPerPage whenever initialPerPage prop changes from parent
  useEffect(() => {
    if (initialPerPage && initialPerPage !== itemsPerPage) {
      setItemsPerPage(initialPerPage);
      setCurrentPage(1);
    }
  }, [initialPerPage]);

  useEffect(() => {
    // Reset to first page so filters never leave users on an empty page.
    setCurrentPage(1);
  }, [items]);

  const totalPages = Math.max(1, Math.ceil((items?.length || 0) / itemsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedItems = useMemo(() => {
    return paginateData(items, currentPage, itemsPerPage);
  }, [items, currentPage, itemsPerPage]);

  return {
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalPages,
    totalItems: items?.length || 0,
    paginatedItems,
    paginatedData: paginatedItems,
  };
}
