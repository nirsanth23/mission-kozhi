import { useState, useMemo, useEffect } from "react";

export default function usePagination(items = [], initialPage = 1, initialPerPage = 10) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [itemsPerPage, setItemsPerPage] = useState(initialPerPage);

  useEffect(() => {
    // Reset to first page so filters never leave users on an empty page.
    setCurrentPage(1);
  }, [items]);

  const totalPages = Math.max(1, Math.ceil((items?.length || 0) / itemsPerPage));

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return (items || []).slice(startIndex, startIndex + itemsPerPage);
  }, [items, currentPage, itemsPerPage]);

  return {
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    totalPages,
    paginatedItems,
  };
}
