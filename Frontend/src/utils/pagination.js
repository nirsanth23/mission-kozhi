export const generatePagination = (currentPage, totalPages) => {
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
