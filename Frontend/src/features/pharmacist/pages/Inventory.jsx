import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { getInventoryMetrics } from "../utils/inventoryMetrics.js";
import { SHORTAGE_THRESHOLD } from "../utils/inventoryMetrics.js";
import {
  Filter,
  Plus,
  Pill,
  Search,
  Eye,
  Edit2,
  Trash2,
  PackagePlus,
  Truck
} from "lucide-react";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal.jsx";

export default function Inventory() {
  const navigate = useNavigate();
  const { medicines, groups, fetchMedicines, fetchGroups, deleteMedicine } = useMedicines();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadInventory = async () => {
      try {
        setIsLoading(true);
        setLoadError("");
        await Promise.all([
          fetchMedicines?.(),
          fetchGroups?.(),
        ]);
      } catch (error) {
        console.error("Failed to load inventory from backend", error);
        if (isMounted) {
          setLoadError(error?.response?.data?.message || "Failed to load inventory from the backend.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadInventory();

    return () => {
      isMounted = false;
    };
  }, [fetchMedicines, fetchGroups]);

  const { medicinesAvailable, lowStockCount, expiredStockCount } = useMemo(
    () => getInventoryMetrics(medicines, groups),
    [medicines, groups]
  );

  // Calculate out of stock count
  const outOfStockCount = useMemo(() => {
    return medicines.filter((m) => (m.activeStock ?? 0) === 0).length;
  }, [medicines]);

  // Calculate inventory value
  const inventoryValue = useMemo(() => {
    return medicines.reduce((total, medicine) => {
      const price = medicine.price ? parseFloat(medicine.price) : 0;
      const stock = medicine.activeStock ?? 0;
      return total + (price * stock);
    }, 0);
  }, [medicines]);

  // Filter medicines based on search query and selected group
  const filteredMedicines = useMemo(() => {
    let result = medicines;

    // Filter by group if selected
    if (selectedGroup) {
      result = result.filter((m) => m.group === selectedGroup);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((m) =>
        m.name?.toLowerCase().includes(query) ||
        String(m.id).includes(query) ||
        (m.group ?? "").toLowerCase().includes(query)
      );
    }

    return result;
  }, [medicines, searchQuery, selectedGroup]);

  // Show severity colors only when counts > 0; otherwise fall back to default blue styling
  const lowStockFontColor = lowStockCount === 0 ? undefined : 'text-orange-500';
  const lowStockTrendColor = lowStockCount === 0 ? undefined : 'text-orange-500';
  const expiredFontColor = expiredStockCount === 0 ? undefined : '#B91C1C';
  const expiredTrendColor = expiredStockCount === 0 ? undefined : (expiredStockCount > 0 ? '#B91C1C' : '#15803D');

  const handleDeleteMedicine = async () => {
    if (!deleteTarget) return;

    try {
      await deleteMedicine(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      console.error("Failed to delete medicine", error);
      setLoadError(error?.response?.data?.message || "Failed to delete medicine.");
    }
  };

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B] tracking-tight">Medicine Inventory</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Real-time clinical stock monitoring and distribution.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/inventory/suppliers/new")}
            className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
            <Truck size={16} /> Add Supplier
          </button>
          <button
            onClick={() => navigate("/medicines/new")}
            className="flex items-center gap-2 bg-[#0F2E6B] px-4 py-2 rounded-lg font-bold text-white text-xs shadow-md shadow-blue-900/10 hover:bg-[#0A1F4D] transition-colors"
          >
            <Plus size={16} /> Add Medicine
          </button>
        </div>
      </div>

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
          fontColor="#0F2E6B"
        />
        <InventoryStatCard
          label="LOW STOCK ALERT"
          value={lowStockCount}
          trend={`${lowStockCount} low stocks`}
          fontColor={lowStockFontColor}
          trendColor={lowStockTrendColor}
          isOrangeBorder={lowStockCount > 0}
          onClick={() => navigate("/low-stocks")}
        />
        <InventoryStatCard
          label="EXPIRED MEDICINES"
          value={expiredStockCount}
          trend={`${expiredStockCount} expired stocks`}
          fontColor={expiredFontColor}
          trendColor={expiredTrendColor}
          isRedBorder={expiredStockCount > 0}
          onClick={() => navigate("/expired-medicines")}
        />
        <InventoryStatCard
          label="INVENTORY VALUE"
          value={`${(inventoryValue / 1000).toFixed(1)}k`}
          trend="LKR Total"
        />
      </div>

      {/* SEARCH AND FILTER CORES TOOLBAR */}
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
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-xs shadow-sm hover:bg-slate-50 transition-colors">
          <Filter size={14} /> {selectedGroup ? `Group: ${selectedGroup}` : "All groups"}
        </button>
      </div>

      {/* MEDICINE LIST TABLE (Updated text sizes to match precise low-profile schema) */}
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
              filteredMedicines.slice(0, 10).map((medicine) => {
                const batches = medicine.stockBatches ?? [];
                const earliestExpiry = batches.length > 0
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
                    onDelete={() => setDeleteTarget(medicine)}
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

        {/* PAGINATION FOOTER CONTROL PANEL */}
        <div className="px-6 py-4 flex justify-between items-center bg-slate-50/30 text-[10px] font-black tracking-wider text-slate-400 uppercase">
          <span>SHOWING {Math.min(10, filteredMedicines.length)} OF {filteredMedicines.length} ITEMS</span>
          <div className="flex gap-2">
            <button className="h-7 w-7 flex items-center justify-center rounded bg-[#0F2E6B] text-white text-xs font-bold">1</button>
            {filteredMedicines.length > 10 && (
              <button className="h-7 w-7 flex items-center justify-center rounded bg-white border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors">2</button>
            )}
          </div>
        </div>
      </div>

      {/* FILTER MODAL OVERLAY */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-extrabold text-[#0F2E6B] uppercase tracking-wider">Filter by Group</h2>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold"
              >
                ×
              </button>
            </div>

            <div className="space-y-1.5 mb-6 max-h-64 overflow-y-auto">
              <button
                onClick={() => {
                  setSelectedGroup(null);
                  setIsFilterModalOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 rounded-lg font-bold text-xs transition-colors ${selectedGroup === null
                  ? "bg-[#0F2E6B] text-white"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
              >
                All Groups
              </button>

              {groups && groups.length > 0 ? (
                groups.map((group) => {
                  const groupId = typeof group === 'object' ? group.id : group;
                  const groupName = typeof group === 'object' ? group.groupName : group;

                  return (
                    <button
                      key={groupId}
                      onClick={() => {
                        setSelectedGroup(groupName);
                        setIsFilterModalOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 rounded-lg font-bold text-xs transition-colors ${selectedGroup === groupName
                        ? "bg-[#0F2E6B] text-white"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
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

      <ConfirmDeleteModal
        open={!!deleteTarget}
        title={deleteTarget ? `Delete ${deleteTarget.name}` : "Delete Medicine"}
        message={deleteTarget ? `Remove “${deleteTarget.name}” from inventory? This cannot be undone.` : undefined}
        onConfirm={handleDeleteMedicine}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function InventoryStatCard({ label, value, trend, isBlueBorder, isRedBorder, isOrangeBorder, fontColor, trendColor, onClick }) {
  const isFontClass = fontColor && fontColor.startsWith('text-');
  const isTrendClass = trendColor && trendColor.startsWith('text-');
  const borderLeftClass = isBlueBorder
    ? 'border-l-blue-900'
    : isRedBorder
      ? 'border-l-red-600'
      : isOrangeBorder
        ? 'border-l-orange-500'
        : 'border-l-transparent';

  return (
    <button
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 border-l-4 text-left transition-all hover:shadow-md flex flex-col justify-between min-h-[135px] ${borderLeftClass}`}
    >
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-baseline justify-between gap-2 w-full mt-auto">
        <span
          className={`text-3xl font-black leading-none ${isFontClass ? fontColor : ''}`}
          style={fontColor && !isFontClass ? { color: fontColor } : (!fontColor ? { color: '#0F2E6B' } : undefined)}
        >
          {value}
        </span>
      </div>
      <p
        className={`text-[10px] mt-2 font-bold leading-none ${isTrendClass ? trendColor : ''}`}
        style={trendColor && !isTrendClass ? { color: trendColor } : (!trendColor ? { color: '#64748B' } : undefined)}
      >
        {trend}
      </p>
    </button>
  );
}

function MedicineRow({ medicineId, medicineCode, name, group, stock, total, status, price, expiry, onDelete }) {
  const navigate = useNavigate();
  const percentage = total > 0 ? (stock / total) * 100 : 0;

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
            <div className="font-extrabold text-slate-900 text-sm">{name}</div>
            <div className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
              Medicine ID: {medicineCode}
            </div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-slate-500 font-medium">{group}</td>
      <td className="px-6 py-4 min-w-[180px]">
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full ${current.bar}`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 mt-1 font-bold">{stock} / {total} Units</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 font-extrabold text-slate-800">{price}</td>
      <td className="px-6 py-4">
        <div className="font-extrabold text-slate-800">{expiry}</div>
        {status === 'OUT' && <span className="text-red-500 text-[10px] font-bold block mt-0.5">⚠️ Action Required</span>}
        {status === 'LOW' && <span className="text-orange-500 text-[10px] font-bold block mt-0.5">⚠️ Reorder Soon</span>}
      </td>
      <td className="px-6 py-4 text-center">
        <div className="flex items-center justify-center gap-2.5">
          <button
            onClick={() => navigate(`/medicines/${medicineId}`)}
            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="View Details"
          >
            <Eye size={15} />
          </button>
          <button
            onClick={() => navigate(`/medicines/${medicineId}/edit`)}
            className="p-1.5 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
            title="Edit Record"
          >
            <Edit2 size={15} />
          </button>
          <button
            onClick={() => navigate(`/medicines/${medicineId}/add-stock`)}
            className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title="Add Stock Batch"
          >
            <PackagePlus size={15} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Delete Medicine"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  );
}