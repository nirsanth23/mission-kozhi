// Compatibility shim: re-exports everything from pagination.jsx
// Resolves Vite 404 caused by the .js → .jsx rename
export { default, Pagination, generatePagination, paginateData, usePagination, PAGE_SIZE_OPTIONS } from './pagination.jsx';
