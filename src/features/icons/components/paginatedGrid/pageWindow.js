export const getPageWindow = (currentPage, totalPages) => {
  const count = Number.isFinite(totalPages) ? Math.max(1, Math.floor(totalPages)) : 1;
  const page = Math.max(0, Math.min(count - 1, Number.isFinite(currentPage) ? Math.floor(currentPage) : 0));
  const start = Math.max(0, page - 1);
  const end = Math.min(count - 1, page + 1);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};
