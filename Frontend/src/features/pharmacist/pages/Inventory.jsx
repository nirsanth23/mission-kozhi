import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { useMedicineGroups } from "../context/MedicineGroupContext";
import { getInventoryMetrics, SHORTAGE_THRESHOLD } from "../utils/inventoryMetrics.js";
import usePagination from "../hooks/usePagination.js";
import {
  Filter,
  Plus,
  Pill,
  Search,
  Eye,
  Edit2,
  Trash2,
  PackagePlus,
  Truck,
  FolderHeart,
  AlertTriangle,
  Download,
  Inbox,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Pencil,
  X,
  Mail,
  Phone,
  Clock
} from "lucide-react";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";
import ConfirmDisposalModal from "../components/ConfirmDisposalModal.jsx";
import Swal from "sweetalert2";
import { usePendingRequests, findPendingRequestForMedicine } from "../utils/pendingRequestsHelper.js";

// ─── Tabs Config ──────────────────────────────────────────────────────────────

const TABS = [
  { id: "medicines", label: "Medicines", icon: Pill },
  { id: "medicine-groups", label: "Medicine Groups", icon: FolderHeart },
  { id: "low-stock", label: "Low Stock", icon: AlertTriangle },
  { id: "expired", label: "Expired", icon: Trash2 },
  { id: "suppliers", label: "Suppliers", icon: Truck },
];

// ─── Tab: Medicines ───────────────────────────────────────────────────────────

function MedicinesTab({ medicines, groups, isLoading, loadError }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const { deleteMedicine } = useMedicines();
  const [disposalTarget, setDisposalTarget] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const promptDeleteMedicine = (medicine) => {
    setDisposalTarget(medicine);
  };


  const { medicinesAvailable, lowStockCount, expiredStockCount } = useMemo(
    () => getInventoryMetrics(medicines, groups),
    [medicines, groups]
  );

  const outOfStockCount = useMemo(
    () => medicines.filter((m) => (m.activeStock ?? 0) === 0).length,
    [medicines]
  );

  const inventoryValue = useMemo(
    () =>
      medicines.reduce((total, medicine) => {
        const price = medicine.price ? parseFloat(medicine.price) : 0;
        const stock = medicine.activeStock ?? 0;
        return total + price * stock;
      }, 0),
    [medicines]
  );

  const filteredMedicines = useMemo(() => {
    let result = medicines;
    if (selectedGroup) result = result.filter((m) => m.group === selectedGroup);
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.name?.toLowerCase().includes(query) ||
          String(m.id).includes(query) ||
          (m.group ?? "").toLowerCase().includes(query)
      );
    }
    return result;
  }, [medicines, searchQuery, selectedGroup]);

  const { currentPage, setCurrentPage, totalPages, paginatedItems: paginatedMedicines } = usePagination(filteredMedicines, 1, rowsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedGroup, setCurrentPage]);

  const lowStockFontColor = lowStockCount === 0 ? undefined : "text-orange-500";
  const lowStockTrendColor = lowStockCount === 0 ? undefined : "text-orange-500";
  const expiredFontColor = expiredStockCount === 0 ? undefined : "#B91C1C";
  const expiredTrendColor = expiredStockCount === 0 ? undefined : (expiredStockCount > 0 ? "#B91C1C" : "#15803D");

  return (
    <div>
      {loadError && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <InventoryStatCard
          label="TOTAL STOCK ITEMS"
          value={medicinesAvailable}
          trend={`${medicines.length} medicines`}
          fontColor="#061E8A"
        />
        <InventoryStatCard
          label="LOW STOCK ALERT"
          value={lowStockCount}
          trend={`${lowStockCount} low stocks`}
          fontColor={lowStockFontColor}
          trendColor={lowStockTrendColor}
          isOrangeBorder={lowStockCount > 0}
        />
        <InventoryStatCard
          label="EXPIRED MEDICINES"
          value={expiredStockCount}
          trend={`${expiredStockCount} expired stocks`}
          fontColor={expiredFontColor}
          trendColor={expiredTrendColor}
          isRedBorder={expiredStockCount > 0}
        />
        <InventoryStatCard
          label="INVENTORY VALUE"
          value={`${(inventoryValue / 1000).toFixed(1)}k`}
          trend="LKR Total"
        />
      </div>

      {/* SEARCH AND FILTER TOOLBAR */}
      <div className="mb-6 flex gap-3">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by medicine name, ID, or group..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 transition-colors"
          />
        </div>
        <button
          onClick={() => setIsFilterModalOpen(true)}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors"
        >
          <Filter size={14} /> {selectedGroup ? `Group: ${selectedGroup}` : "All groups"}
        </button>
        <button
          onClick={() => navigate("/inventory/suppliers/new")}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors"
        >
          <Truck size={16} /> Add Supplier
        </button>
        <button
          onClick={() => navigate("/medicines/new")}
          className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs shadow-md shadow-blue-900/10 hover:bg-[#04155f] transition-colors"
        >
          <Plus size={16} /> Add Medicine
        </button>
      </div>

      {/* MEDICINE TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold border-b border-slate-100 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-6 py-3.5">MEDICINE NAME</th>
              <th className="px-6 py-3.5">GROUP</th>
              <th className="px-6 py-3.5">STOCK LEVEL</th>
              <th className="px-6 py-3.5">UNIT PRICE</th>
              <th className="px-6 py-3.5">EXPIRY DATE</th>
              <th className="px-6 py-3.5 text-center">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {isLoading ? (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center">
                  <p className="text-slate-400 font-bold">Loading inventory from backend...</p>
                </td>
              </tr>
            ) : filteredMedicines.length > 0 ? (
              paginatedMedicines.map((medicine) => {
                const batches = (medicine.stockBatches ?? []).filter((b) => (b.quantity ?? 0) > 0);
                const earliestExpiry =
                  batches.length > 0
                    ? new Date(Math.min(...batches.map((b) => new Date(b.expiryDate).getTime())))
                    : null;
                const status =
                  medicine.activeStock === 0 ? "OUT" :
                    medicine.activeStock < SHORTAGE_THRESHOLD ? "LOW" : "OK";
                const unitPrice = medicine.price ? parseFloat(medicine.price) : 0;
                return (
                  <MedicineRow
                    key={medicine.id}
                    medicineId={medicine.id}
                    medicineCode={medicine.sku || `SKU-${medicine.id}`}
                    name={medicine.name}
                    group={medicine.group || "Uncategorized"}
                    stock={medicine.activeStock ?? 0}
                    total={batches.reduce((sum, b) => sum + (b.quantity ?? 0), 0)}
                    status={status}
                    price={`${unitPrice.toFixed(2)} LKR`}
                    expiry={
                      earliestExpiry
                        ? earliestExpiry.toLocaleDateString("en-GB", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                        : "N/A"
                    }
                    onDelete={() => promptDeleteMedicine(medicine)}
                  />
                );
              })
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center">
                  <p className="text-slate-400 font-bold">No medicines registered found.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {filteredMedicines.length > 0 && (
          <div className="px-6 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50 text-[10px] font-black tracking-wider text-slate-400 uppercase">
            <span>
              SHOWING {Math.min((currentPage - 1) * rowsPerPage + 1, filteredMedicines.length)} TO {Math.min(currentPage * rowsPerPage, filteredMedicines.length)} OF {filteredMedicines.length} ITEMS
            </span>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm text-slate-600 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all cursor-pointer ${currentPage === page ? "bg-[#061E8A] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"}`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm text-slate-600 cursor-pointer"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FILTER MODAL */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-extrabold text-[#061E8A] uppercase tracking-wider">Filter by Group</h2>
              <button onClick={() => setIsFilterModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>
            <div className="space-y-1.5 mb-6 max-h-64 overflow-y-auto">
              <button
                onClick={() => { setSelectedGroup(null); setIsFilterModalOpen(false); }}
                className={`w-full text-left px-4 py-2.5 rounded-lg font-bold text-xs transition-colors ${selectedGroup === null ? "bg-[#061E8A] text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
              >
                All Groups
              </button>
              {groups && groups.length > 0 ? (
                groups.map((group) => {
                  const groupId = typeof group === "object" ? group.id : group;
                  const groupName = typeof group === "object" ? group.groupName : group;
                  return (
                    <button
                      key={groupId}
                      onClick={() => { setSelectedGroup(groupName); setIsFilterModalOpen(false); }}
                      className={`w-full text-left px-4 py-2.5 rounded-lg font-bold text-xs transition-colors ${selectedGroup === groupName ? "bg-[#061E8A] text-white" : "bg-slate-50 text-slate-700 hover:bg-slate-100"}`}
                    >
                      {groupName}
                    </button>
                  );
                })
              ) : (
                <p className="text-slate-400 text-xs py-4 text-center">No groups available</p>
              )}
            </div>
            <div className="flex gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="flex-1 px-4 py-2 bg-slate-50 text-slate-500 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Disposal Modal */}
      <ConfirmDisposalModal
        open={!!disposalTarget}
        title={`Dispose Pharmacy Item: ${disposalTarget?.name}`}
        message={`Are you sure you want to delete ${disposalTarget?.name}? This action will soft-delete the record and log it in the Disposal Report.`}
        type="medicine"
        onConfirm={async (reason) => {
          if (!disposalTarget) return;
          try {
            await deleteMedicine(disposalTarget.id, reason);
            Swal.fire({
              toast: true,
              position: "top-end",
              icon: "success",
              title: `${disposalTarget.name} soft-deleted successfully.`,
              showConfirmButton: false,
              timer: 2000
            });
          } catch (error) {
            console.error("Failed to delete medicine", error);
            Swal.fire("Error", "Failed to delete medicine.", "error");
          } finally {
            setDisposalTarget(null);
          }
        }}
        onCancel={() => setDisposalTarget(null)}
      />
    </div>
  );
}

// ─── Tab: Medicine Groups ─────────────────────────────────────────────────────

function MedicineGroupsTab({ groups, medicines }) {
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { deleteGroup } = useMedicineGroups();

  const totalCount = groups.length;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) =>
      (g.groupName || g.name || "").toLowerCase().includes(q)
    );
  }, [groups, query]);

  React.useEffect(() => { setCurrentPage(1); }, [query]);

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return filteredRows.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredRows, currentPage, rowsPerPage]);

  const medicineCountByGroup = useMemo(() => {
    const counts = {};
    medicines.forEach((m) => {
      if (m.group) counts[m.group] = (counts[m.group] || 0) + 1;
    });
    return counts;
  }, [medicines]);

  return (
    <div>
      {/* TOOLBAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#061E8A] bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-lg">
          <FolderHeart size={14} className="text-[#061E8A]" />
          <span>Active Sub-categories:</span>
          <span className="bg-[#061E8A] text-white rounded px-1.5 py-0.5 font-black">{String(totalCount).padStart(2, "0")}</span>
        </div>
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search therapeutic categories..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
            />
          </div>
          <button className="flex items-center gap-1.5 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white shadow-sm hover:bg-slate-50">
            <Filter size={14} /> Filter View
          </button>
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Download size={16} /> Export
          </button>
          <Link
            to="/medicine-groups/new"
            className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-colors"
          >
            <Plus size={16} /> Add Group
          </Link>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
            <tr>
              <th className="px-8 py-4 w-7/12">Group Name</th>
              <th className="px-6 py-4 w-3/12">No. of Associated Medicines</th>
              <th className="px-8 py-4 text-center w-2/12">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">No Groups Found</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">Try altering your search keywords.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((g, idx) => {
                const displayName = g.groupName || g.name;
                const count = medicineCountByGroup[displayName] ?? 0;
                return (
                  <tr key={`${displayName}-${idx}`} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-4">
                      <span className="text-slate-900 font-bold text-sm">{displayName}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded ${count === 0 ? "bg-slate-100 text-slate-400" : "bg-blue-50 text-blue-700"}`}>
                        {String(count).padStart(2, "0")} Medicines
                      </span>
                    </td>
                    <td className="px-8 py-4">
                      <div className="flex items-center justify-center gap-4">
                        <Link
                          to={`/medicine-groups/${encodeURIComponent(displayName)}`}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link
                          to={`/medicine-groups/${g.id}/edit`}
                          className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: g.id, name: displayName })}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Group"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {filteredRows.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, filteredRows.length)} of {filteredRows.length} categories
            </span>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page ? "bg-[#061E8A] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"}`}
                  >
                    {page}
                  </button>
                ))}
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDeleteModal
        open={!!deleteTarget}
        title="Delete Medicine Group"
        message={`Are you sure you want to delete the group "${deleteTarget?.name}"? This action cannot be undone.`}
        onConfirm={async () => {
          try { await deleteGroup(deleteTarget.id); } catch (e) { console.error(e); }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ─── Tab: Low Stock ───────────────────────────────────────────────────────────

function LowStockTab({ medicines }) {
  const [query, setQuery] = useState("");
  const [expand, setExpand] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const lowStockMedicines = useMemo(
    () =>
      medicines
        .map((m) => ({ ...m, lowStockBatches: (m.stockBatches ?? []).filter((b) => !b.expired) }))
        .filter((m) => (m.activeStock ?? 0) < SHORTAGE_THRESHOLD),
    [medicines]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lowStockMedicines;
    return lowStockMedicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        String(m.id).includes(q) ||
        (m.group ?? "").toLowerCase().includes(q)
    );
  }, [lowStockMedicines, query]);

  const { currentPage, setCurrentPage, totalPages, paginatedItems: paginatedRows } = usePagination(rows, 1, rowsPerPage);

  const totalAlertUnits = useMemo(
    () => lowStockMedicines.reduce((a, m) => a + (m.activeStock ?? 0), 0),
    [lowStockMedicines]
  );

  return (
    <div>
      {/* TOOLBAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-orange-700 bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg">
            <AlertTriangle size={14} />
            <span>Shortage SKUs:</span>
            <span className="bg-orange-600 text-white rounded px-1.5 py-0.5 font-black">
              {String(lowStockMedicines.length).padStart(2, "0")}
            </span>
          </div>
          {lowStockMedicines.length > 0 && (
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {totalAlertUnits} Total Units Left Across Restock Stream
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search shortages by name, ID or group..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
            />
          </div>
          <button className="flex items-center gap-1.5 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white shadow-sm hover:bg-slate-50">
            <Filter size={14} /> Filter View
          </button>
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
            <tr>
              <th className="px-8 py-4 w-4/12">Medicine Name</th>
              <th className="px-4 py-4 w-1/12">ID</th>
              <th className="px-4 py-4 w-2/12">Group</th>
              <th className="px-4 py-4 w-1/12">Low Stock Qty</th>
              <th className="px-4 py-4 w-1/12">Expired Qty</th>
              <th className="px-4 py-4 text-center w-2/12">Active Batches</th>
              <th className="px-8 py-4 text-right w-1/12">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">No Low Stock Shortages</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">All matching active stocks are currently above limits.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((m) => (
                <React.Fragment key={m.id}>
                  <tr className={`hover:bg-slate-50/30 transition-colors ${expand === m.id ? "bg-orange-50/20" : ""}`}>
                    <td className="px-8 py-4">
                      <span className="text-slate-900 font-extrabold text-sm">{m.name}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-400 font-mono">{m.sku || `SKU-${m.id}`}</td>
                    <td className="px-4 py-4 text-slate-500 font-medium">{m.group || "—"}</td>
                    <td className="px-4 py-4">
                      <span className="bg-orange-50 text-orange-500 border border-orange-100 text-[11px] font-black px-2.5 py-0.5 rounded">
                        {m.activeStock ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded ${(m.expiredStock ?? 0) > 0 ? "bg-red-50 text-red-600 border border-red-100" : "bg-slate-100 text-slate-400"}`}>
                        {m.expiredStock ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => setExpand(expand === m.id ? null : m.id)}
                        className="inline-flex items-center gap-1.5 border border-slate-200 bg-white shadow-sm px-3 py-1 rounded text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition-all"
                      >
                        <span>{m.lowStockBatches.length} Batch{m.lowStockBatches.length !== 1 ? "es" : ""}</span>
                        <ChevronDown size={12} className={`transition-transform duration-200 ${expand === m.id ? "rotate-180 text-orange-600" : ""}`} />
                      </button>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <Link to={`/medicines/${m.id}`} className="inline-block p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Details">
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                  {expand === m.id && (
                    <tr>
                      <td colSpan={7} className="px-8 py-3 bg-orange-50/10 border-t border-b border-orange-100/40">
                        <div className="rounded-xl border border-orange-200/50 bg-white overflow-hidden shadow-sm">
                          <div className="grid grid-cols-4 bg-slate-50/80 px-6 py-2.5 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                            <div>Batch Reference</div>
                            <div>Batch Balance</div>
                            <div>Manufacturing Date</div>
                            <div>Expiry Date</div>
                          </div>
                          <div className="divide-y divide-slate-50">
                            {m.lowStockBatches.map((batch) => {
                              const sorted = [...(m.stockBatches || [])].sort((a, b) => (a.id || 0) - (b.id || 0));
                              const originalIdx = sorted.findIndex(b => b.id === batch.id);
                              const seq = originalIdx !== -1 ? originalIdx + 1 : 1;
                              const sku = m.sku || `SKU-${m.id}`;
                              const batchCode = `${sku}-B${seq}`;
                              return (
                                <div key={batch.id} className="grid grid-cols-4 px-6 py-3 text-xs text-slate-600 font-bold">
                                  <div className="font-extrabold text-[#061E8A] font-mono">{batchCode}</div>
                                  <div>{batch.quantity} Units</div>
                                  <div className="text-slate-400 font-medium">{batch.manufacturingDate || "—"}</div>
                                  <div className="text-orange-600 font-black">{batch.expiryDate || "—"}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>

        {rows.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, rows.length)} of {rows.length} shortages
            </span>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button key={page} onClick={() => setCurrentPage(page)} className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page ? "bg-[#061E8A] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"}`}>
                    {page}
                  </button>
                ))}
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows per page:</span>
                <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm">
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Tab: Expired ─────────────────────────────────────────────────────────────

function ExpiredTab({ medicines }) {
  const [query, setQuery] = useState("");
  const [expand, setExpand] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const expiredMedicines = useMemo(
    () =>
      medicines
        .map((m) => ({ ...m, expiredBatches: (m.stockBatches ?? []).filter((b) => b.expired) }))
        .filter((m) => m.expiredBatches.length > 0),
    [medicines]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expiredMedicines;
    return expiredMedicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        String(m.id).includes(q) ||
        (m.group ?? "").toLowerCase().includes(q)
    );
  }, [expiredMedicines, query]);

  const { currentPage, setCurrentPage, totalPages, paginatedItems: paginatedRows } = usePagination(rows, 1, rowsPerPage);

  const totalExpiredUnits = useMemo(
    () => expiredMedicines.reduce((a, m) => a + (m.expiredStock ?? 0), 0),
    [expiredMedicines]
  );

  return (
    <div>
      {/* TOOLBAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-red-700 bg-red-50 border border-red-100 px-3 py-1.5 rounded-lg">
            <AlertTriangle size={14} />
            <span>Expired SKUs:</span>
            <span className="bg-red-600 text-white rounded px-1.5 py-0.5 font-black">
              {String(expiredMedicines.length).padStart(2, "0")}
            </span>
          </div>
          {expiredMedicines.length > 0 && (
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {totalExpiredUnits} Total Units Expired Across Active Batches
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search quarantine by name, ID or group..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
            />
          </div>
          <button className="flex items-center gap-1.5 border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white shadow-sm hover:bg-slate-50">
            <Filter size={14} /> Filter View
          </button>
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold tracking-wider border-b border-slate-100 uppercase text-[10px]">
            <tr>
              <th className="px-8 py-4 w-4/12">Medicine Name</th>
              <th className="px-4 py-4 w-1/12">ID</th>
              <th className="px-4 py-4 w-2/12">Group</th>
              <th className="px-4 py-4 w-1/12">Expired Qty</th>
              <th className="px-4 py-4 w-1/12">Active Qty</th>
              <th className="px-4 py-4 text-center w-2/12">Quarantine Batches</th>
              <th className="px-8 py-4 text-right w-1/12">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">Quarantine Sheet Clear</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">No expired batches currently exist inside active warehouses.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((m) => (
                <React.Fragment key={m.id}>
                  <tr className={`hover:bg-slate-50/30 transition-colors ${expand === m.id ? "bg-red-50/20" : ""}`}>
                    <td className="px-8 py-4">
                      <span className="text-slate-900 font-extrabold text-sm">{m.name}</span>
                    </td>
                    <td className="px-4 py-4 text-slate-400 font-mono">{m.sku || `SKU-${m.id}`}</td>
                    <td className="px-4 py-4 text-slate-500 font-medium">{m.group || "—"}</td>
                    <td className="px-4 py-4">
                      <span className="bg-red-50 text-red-600 border border-red-100 text-[11px] font-black px-2.5 py-0.5 rounded">
                        {m.expiredStock ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded ${m.activeStock > 0 ? "bg-green-50 text-green-700 border border-green-100" : "bg-slate-100 text-slate-400"}`}>
                        {m.activeStock ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        type="button"
                        onClick={() => setExpand(expand === m.id ? null : m.id)}
                        className="inline-flex items-center gap-1.5 border border-slate-200 bg-white shadow-sm px-3 py-1 rounded text-[11px] font-bold text-slate-600 hover:bg-slate-50 transition-all"
                      >
                        <span>{m.expiredBatches.length} Batch{m.expiredBatches.length !== 1 ? "es" : ""}</span>
                        <ChevronDown size={12} className={`transition-transform duration-200 ${expand === m.id ? "rotate-180 text-red-600" : ""}`} />
                      </button>
                    </td>
                    <td className="px-8 py-4 text-right">
                      <Link to={`/medicines/${m.id}`} className="inline-block p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Details">
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                  {expand === m.id && (
                    <tr>
                      <td colSpan={7} className="px-8 py-3 bg-red-50/10 border-t border-b border-red-100/40">
                        <div className="rounded-xl border border-red-200/50 bg-white overflow-hidden shadow-sm">
                          <div className="grid grid-cols-4 bg-slate-50/80 px-6 py-2.5 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100">
                            <div>Quarantined Reference</div>
                            <div>Outdated Quantity</div>
                            <div>Manufacturing Date</div>
                            <div>Disposal Due Expiry</div>
                          </div>
                          <div className="divide-y divide-slate-50">
                            {m.expiredBatches.map((batch) => {
                              const sorted = [...(m.stockBatches || [])].sort((a, b) => (a.id || 0) - (b.id || 0));
                              const originalIdx = sorted.findIndex(b => b.id === batch.id);
                              const seq = originalIdx !== -1 ? originalIdx + 1 : 1;
                              const sku = m.sku || `SKU-${m.id}`;
                              const batchCode = `${sku}-B${seq}`;
                              return (
                                <div key={batch.id} className="grid grid-cols-4 px-6 py-3 text-xs text-slate-600 font-bold">
                                  <div className="font-extrabold text-[#061E8A] font-mono">{batchCode}</div>
                                  <div>{batch.quantity} Units</div>
                                  <div className="text-slate-400 font-medium">{batch.manufacturingDate || "—"}</div>
                                  <div className="text-red-500 font-black">{batch.expiryDate || "—"}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>

        {rows.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, rows.length)} of {rows.length} items
            </span>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button key={page} onClick={() => setCurrentPage(page)} className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page ? "bg-[#061E8A] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"}`}>
                    {page}
                  </button>
                ))}
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows per page:</span>
                <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm">
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shared Sub-components ────────────────────────────────────────────────────

function InventoryStatCard({ label, value, trend, isBlueBorder, isRedBorder, isOrangeBorder, fontColor, trendColor, onClick }) {
  const isFontClass = fontColor && fontColor.startsWith("text-");
  const isTrendClass = trendColor && trendColor.startsWith("text-");
  const borderLeftClass = isBlueBorder
    ? "border-l-blue-900"
    : isRedBorder
      ? "border-l-red-600"
      : isOrangeBorder
        ? "border-l-orange-500"
        : "border-l-transparent";

  return (
    <button
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass}`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ""}`}
          style={fontColor && !isFontClass ? { color: fontColor } : (!fontColor ? { color: "#061E8A" } : undefined)}
        >
          {value}
        </span>
      </div>
      <p
        className={`text-[10px] mt-2 font-bold leading-none ${isTrendClass ? trendColor : ""}`}
        style={trendColor && !isTrendClass ? { color: trendColor } : (!trendColor ? { color: "#64748B" } : undefined)}
      >
        {trend}
      </p>
    </button>
  );
}

function MedicineRow({ medicineId, medicineCode, name, group, stock, total, status, price, expiry, onDelete }) {
  const navigate = useNavigate();
  const percentage = total > 0 ? (stock / total) * 100 : 0;

  const allPendingRequests = usePendingRequests();
  const pendingReq = useMemo(
    () => findPendingRequestForMedicine(allPendingRequests, medicineId, name),
    [allPendingRequests, medicineId, name]
  );

  const statusConfig = {
    OK: { bar: "bg-blue-900", text: "text-blue-900" },
    LOW: { bar: "bg-orange-500", text: "text-orange-500" },
    OUT: { bar: "bg-red-500", text: "text-red-500" },
  };

  const current = statusConfig[status] || statusConfig.OK;

  return (
    <tr className="hover:bg-slate-50/50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg border border-blue-100/50 shrink-0">
            <Pill size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 text-sm">{name}</span>
              {pendingReq && (
                <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-black px-1.5 py-0.5 rounded flex items-center gap-0.5" title="Stock request pending admin approval">
                  <Clock size={10} className="text-amber-600 animate-spin" /> Pending
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">Medicine ID: {medicineCode}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-slate-500 font-medium">{group}</td>
      <td className="px-6 py-4 min-w-[180px]">
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full ${current.bar}`} style={{ width: `${percentage}%` }} />
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-bold">{stock} / {total} Units</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 font-extrabold text-slate-800">{price}</td>
      <td className="px-6 py-4">
        <div className="font-extrabold text-slate-800">{expiry}</div>
        {pendingReq ? (
          <span className="text-amber-600 text-[10px] font-extrabold block mt-0.5 flex items-center gap-1">
            Request Pending for Review
          </span>
        ) : (
          <>
            {status === "OUT" && <span className="text-red-500 text-[10px] font-bold block mt-0.5">Reorder Soon</span>}
            {status === "LOW" && <span className="text-orange-500 text-[10px] font-bold block mt-0.5">Reorder Soon</span>}
          </>
        )}
      </td>
      <td className="px-6 py-4 text-center">
        <div className="flex items-center justify-center gap-2.5">
          <button onClick={() => navigate(`/medicines/${medicineId}`)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="View Details">
            <Eye size={15} />
          </button>
          <button onClick={() => navigate(`/medicines/${medicineId}/edit`)} className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors" title="Edit Record">
            <Edit2 size={15} />
          </button>
          <button
            onClick={() => navigate(`/medicines/${medicineId}/add-stock`)}
            className={`p-1.5 rounded-lg transition-colors ${pendingReq
              ? "text-amber-600 bg-amber-50 hover:bg-amber-100"
              : "text-slate-400 hover:text-green-600 hover:bg-green-50"
              }`}
            title={pendingReq ? `Stock Request Pending Admin Approval (${pendingReq.id})` : "Request Stock Supply from Admin"}
          >
            <PackagePlus size={15} />
          </button>
          <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete Medicine">
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Tab: Suppliers ──────────────────────────────────────────────────────────

function SuppliersTab() {
  const navigate = useNavigate();
  const { suppliers = [], fetchSuppliers, updateSupplier, deleteSupplier } = useMedicines();
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Generate circular initials badge helper
  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  // Initials badge color palette generator
  const getInitialsBadgeColor = (name) => {
    const colors = [
      "bg-blue-100 text-[#061E8A]",
      "bg-purple-100 text-purple-700",
      "bg-emerald-100 text-emerald-700",
      "bg-amber-100 text-amber-700",
      "bg-indigo-100 text-indigo-700",
      "bg-pink-100 text-pink-700"
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewingSupplier, setViewingSupplier] = useState(null);

  useEffect(() => {
    fetchSuppliers?.().catch((err) => {
      console.error("Failed to load suppliers from backend", err);
    });
  }, [fetchSuppliers]);

  const pharmaceuticalSuppliers = useMemo(() => {
    const keywords = [
      "pharmaceutical",
      "pharma",
      "antibiotic",
      "vaccine",
      "tablet",
      "injection",
      "capsule",
      "medicine",
      "drug",
      "syrup",
      "medical supply",
      "medical supplies"
    ];
    return suppliers.filter((s) => {
      const category = (s.category || "").toLowerCase();
      return keywords.some((kw) => category.includes(kw));
    });
  }, [suppliers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pharmaceuticalSuppliers;
    return pharmaceuticalSuppliers.filter((s) =>
      (s.name || "").toLowerCase().includes(q) ||
      (s.contactPerson || "").toLowerCase().includes(q) ||
      (s.email || "").toLowerCase().includes(q) ||
      (s.phone || "").toLowerCase().includes(q)
    );
  }, [pharmaceuticalSuppliers, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [filtered, currentPage, rowsPerPage]);

  const openEdit = (supplier) => {
    setEditForm({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      category: supplier.category || "",
      status: supplier.status || "Active",
      notes: supplier.notes || "",
    });
    setEditing(supplier);
  };

  const onEditChange = (k) => (e) => setEditForm((p) => ({ ...p, [k]: e.target.value }));

  const saveEdit = async () => {
    if (!editing) return;
    setIsSaving(true);
    try {
      await updateSupplier(editing.id, { ...editing, ...editForm });
      setEditing(null);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Failed to update supplier");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSupplier(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.message || "Failed to delete supplier");
    }
  };

  return (
    <div>
      {/* TOOLBAR */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#061E8A] bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-lg">
          <Truck size={14} className="text-[#061E8A]" />
          <span>Active Suppliers:</span>
          <span className="bg-[#061E8A] text-white rounded px-1.5 py-0.5 font-black">
            {String(pharmaceuticalSuppliers.filter((s) => (s.status || "").toLowerCase() === "active").length).padStart(2, "0")}
          </span>
        </div>
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative flex-1 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#061E8A] transition-colors" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search suppliers..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all"
            />
          </div>
          <button
            onClick={() => navigate("/inventory/suppliers/new")}
            className="flex items-center gap-2 bg-[#061E8A] px-4 py-2 rounded-lg font-bold text-white text-xs hover:bg-[#04155f] shadow-md shadow-blue-900/10 transition-colors"
          >
            <Plus size={16} /> Add Supplier
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider select-none border-b border-slate-100">
            <tr>
              <th className="py-3 px-8">Supplier Name</th>
              <th className="py-3 px-6">Contact Details</th>
              <th className="py-3 px-6">Categories Supplied</th>
              <th className="py-3 px-6">Status</th>
              <th className="py-3 px-8 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 font-bold text-slate-700">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-20 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <Truck size={40} className="text-slate-300 mb-2" />
                    <p className="text-sm font-bold text-slate-800">No Suppliers Found</p>
                    <p className="text-slate-400 text-xs font-normal mt-0.5">Try altering your search keywords.</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRows.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  {/* Supplier Name with Avatar Initial Badge */}
                  <td className="px-8 py-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shadow-sm shrink-0 ${getInitialsBadgeColor(
                          s.name
                        )}`}
                      >
                        {getInitials(s.name)}
                      </div>
                      <div>
                        <p className="font-bold text-[#061E8A] leading-tight hover:underline cursor-pointer">
                          {s.name}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1 font-semibold">
                          {s.id ? `ID: SUP-${s.id.toString().padStart(4, "0")}` : "ID: MOCK"}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Contact Details */}
                  <td className="px-6 py-4 font-semibold text-slate-650">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-500 font-medium text-[11px]">
                        <Mail size={12} className="text-slate-450 shrink-0" />
                        <span>{s.email}</span>
                      </div>
                      {s.phone && (
                        <div className="flex items-center gap-1.5 text-slate-400 font-medium text-[10px]">
                          <Phone size={11} className="text-slate-450 shrink-0" />
                          <span>{s.phone}</span>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Categories tag list */}
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                      {(s.category || "")
                        .split(",")
                        .map((cat) => cat.trim())
                        .filter((cat) => cat.length > 0)
                        .map((cat, i) => (
                          <span
                            key={i}
                            className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 text-[#061E8A]"
                          >
                            {cat}
                          </span>
                        ))}
                    </div>
                  </td>

                  {/* Status badge pill */}
                  <td className="px-6 py-4">
                    <span
                      className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${s.status?.toUpperCase() === "ACTIVE"
                        ? "bg-[#0D7A5F] text-white"
                        : s.status?.toUpperCase() === "PENDING"
                          ? "bg-orange-50 text-orange-500 border border-orange-100"
                          : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                        }`}
                    >
                      {s.status || "Active"}
                    </span>
                  </td>

                  {/* Action buttons */}
                  <td className="px-8 py-4">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => setViewingSupplier(s)}
                        className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer"
                        title="Edit Supplier"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(s)}
                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                        title="Delete Supplier"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {filtered.length > 0 && (
          <div className="px-8 py-4 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4 border-t border-slate-50">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, filtered.length)} of {filtered.length} suppliers
            </span>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-1">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-7 w-7 flex items-center justify-center font-bold text-xs rounded transition-all ${currentPage === page ? "bg-[#061E8A] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm"}`}
                  >
                    {page}
                  </button>
                ))}
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} className="p-1.5 border border-slate-200 bg-white rounded disabled:opacity-40 disabled:cursor-not-allowed shadow-sm">
                  <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 outline-none text-slate-700 shadow-sm"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]" onClick={() => setEditing(null)}>
          <div className="relative w-full max-w-2xl rounded-2xl bg-white px-8 py-8 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setEditing(null)} className="absolute right-5 top-5 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>

            <div className="flex items-center gap-4 mb-4">
              <div className="h-14 w-14 flex items-center justify-center rounded-full bg-blue-50 text-blue-600">
                <Truck size={22} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#061E8A]">Edit Supplier</h2>
                <p className="text-sm text-slate-500">Update supplier contact and procurement details.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.name} onChange={onEditChange('name')} placeholder="Name" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.contactPerson} onChange={onEditChange('contactPerson')} placeholder="Contact Person" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.email} onChange={onEditChange('email')} placeholder="Email" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.phone} onChange={onEditChange('phone')} placeholder="Phone" />
              <input className="col-span-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.address} onChange={onEditChange('address')} placeholder="Address" />
              <input className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" value={editForm.category} onChange={onEditChange('category')} placeholder="Category" />
              <div className="relative">
                <select className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 pr-10 py-2.5 text-sm h-[42px] appearance-none cursor-pointer" value={editForm.status} onChange={onEditChange('status')}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </div>
              <textarea className="col-span-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm" rows={3} value={editForm.notes} onChange={onEditChange('notes')} placeholder="Notes" />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setEditing(null)} className="px-4 py-2 bg-slate-50 text-slate-500 text-xs font-bold rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors">Cancel</button>
              <button onClick={saveEdit} disabled={isSaving} className="px-4 py-2 bg-[#061E8A] text-white text-xs font-bold rounded-lg hover:bg-[#04155f] transition-colors">{isSaving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-500/35 backdrop-blur-[1px]" onClick={() => setViewingSupplier(null)}>
          <div className="relative w-full max-w-lg rounded-2xl bg-white px-8 py-8 shadow-2xl border border-slate-200 font-sans" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setViewingSupplier(null)} className="absolute right-5 top-5 text-slate-400 hover:text-slate-650 cursor-pointer">
              <X size={20} />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="h-12 w-12 flex items-center justify-center rounded-full bg-blue-50 text-[#061E8A] shrink-0">
                <Truck size={22} />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#061E8A] leading-tight">{viewingSupplier.name}</h2>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  {viewingSupplier.id ? `ID: SUP-${viewingSupplier.id.toString().padStart(4, "0")}` : "ID: MOCK"}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Contact Person</span>
                  <span className="font-bold text-slate-700">{viewingSupplier.contactPerson || "—"}</span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Status</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wide inline-block ${viewingSupplier.status?.toUpperCase() === "ACTIVE"
                    ? "bg-[#0D7A5F] text-white"
                    : viewingSupplier.status?.toUpperCase() === "PENDING"
                      ? "bg-orange-50 text-orange-500 border border-orange-100"
                      : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                    }`}>
                    {viewingSupplier.status || "Active"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Email Address</span>
                  <span className="font-bold text-slate-700">{viewingSupplier.email || "—"}</span>
                </div>
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Phone Number</span>
                  <span className="font-bold text-slate-700">{viewingSupplier.phone || "—"}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Categories Supplied</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {(viewingSupplier.category || "")
                    .split(",")
                    .map((cat) => cat.trim())
                    .filter((cat) => cat.length > 0)
                    .map((cat, i) => (
                      <span key={i} className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-white text-[#061E8A] border border-slate-200">
                        {cat}
                      </span>
                    ))}
                  {!viewingSupplier.category && <span className="font-bold text-slate-700">—</span>}
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 font-medium">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Office Address</span>
                <span className="text-slate-650 leading-relaxed font-semibold">{viewingSupplier.address || "—"}</span>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 font-medium">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">Procurement Notes</span>
                <p className="text-slate-650 leading-relaxed font-semibold whitespace-pre-wrap">{viewingSupplier.notes || "No internal notes recorded."}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button onClick={() => setViewingSupplier(null)} className="px-5 py-2.5 bg-[#061E8A] text-white text-xs font-bold rounded-xl hover:bg-[#04155f] transition-colors cursor-pointer">
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        open={!!deleteTarget}
        title={deleteTarget ? `Delete ${deleteTarget.name}` : "Delete Supplier"}
        message={deleteTarget ? `Remove “${deleteTarget.name}” from suppliers? This action cannot be undone.` : undefined}
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Inventory() {
  const { medicines, groups, fetchMedicines, fetchGroups } = useMedicines();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "medicines");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        await Promise.all([fetchMedicines?.(), fetchGroups?.()]);
      } catch (error) {
        console.error("Failed to load inventory from backend", error);
        if (isMounted)
          setLoadError(error?.response?.data?.message || "Failed to load inventory from the backend.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [fetchMedicines, fetchGroups]);

  const renderTab = () => {
    switch (activeTab) {
      case "medicines": return <MedicinesTab medicines={medicines} groups={groups} isLoading={isLoading} loadError={loadError} />;
      case "medicine-groups": return <MedicineGroupsTab groups={groups} medicines={medicines} />;
      case "low-stock": return <LowStockTab medicines={medicines} />;
      case "expired": return <ExpiredTab medicines={medicines} />;
      case "suppliers": return <SuppliersTab />;
      default: return <MedicinesTab medicines={medicines} groups={groups} isLoading={isLoading} loadError={loadError} />;
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* HEADER */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#061E8A] tracking-tight">Medicine Inventory</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Real-time clinical stock monitoring and distribution.
          </p>
        </div>
        <div>
          <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors cursor-pointer">
            <Download size={16} /> Export Metrics
          </button>
        </div>
      </div>

      {/* TAB NAVIGATION */}
      <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl w-fit overflow-x-auto mb-8">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${active
                ? "bg-white text-[#061E8A] shadow-sm shadow-slate-200"
                : "text-slate-500 hover:text-slate-700"
                }`}
            >
              <tab.icon size={13} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      {renderTab()}
    </div>
  );
}