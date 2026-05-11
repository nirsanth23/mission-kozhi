import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMedicines } from "../context/MedicineContext.jsx";
import { getInventoryMetrics } from "../utils/inventoryMetrics.js";
import { SHORTAGE_THRESHOLD } from "../utils/inventoryMetrics.js";
import { 
  Filter, 
  Plus, 
  MoreVertical, 
  Pill, 
  Activity, 
  AlertCircle,
  Search,
  Eye,
  Edit2,
  Trash2
} from "lucide-react";

export default function Inventory() {
  const navigate = useNavigate();
  const { medicines, groups } = useMedicines();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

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

  return (
    <div className="bg-[#F2F4F7] min-h-screen p-8 pt-24">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F2E6B]">Medicine Inventory</h1>
          <p className="text-slate-500 mt-1 font-medium text-sm">
            Real-time clinical stock monitoring and distribution.
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsFilterModalOpen(true)}
            className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-sm shadow-sm hover:bg-slate-50">
            <Filter size={18} /> Filter View
          </button>
          <button
            onClick={() => navigate("/medicines/new")}
            className="flex items-center gap-2 bg-[#0F2E6B] px-4 py-2 rounded-lg font-bold text-white text-sm"
          >
            <Plus size={18} /> Add Medicine
          </button>
        </div>
      </div>

      {/* TOP STAT CARDS */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        <InventoryStatCard 
          label="TOTAL SKUS" 
          value={medicinesAvailable} 
          subValue={`${medicines.length > 0 ? '+' + Math.floor(medicines.length * 0.03) : '0'} new`}
          subColor="text-blue-600" 
        />
        <InventoryStatCard 
          label="LOW STOCK ALERT" 
          value={lowStockCount} 
          subValue="Action required" 
          subColor="text-orange-600" 
        />
        <InventoryStatCard 
          label="OUT OF STOCK" 
          value={outOfStockCount} 
          subValue={outOfStockCount > 0 ? "Critical" : "Healthy"} 
          subColor={outOfStockCount > 0 ? "text-red-600" : "text-green-600"} 
        />
        <InventoryStatCard 
          label="INVENTORY VALUE" 
          value={`${(inventoryValue / 1000).toFixed(1)}k`} 
          subValue="LKR Total" 
          subColor="text-slate-400" 
        />
      </div>

      {/* SEARCH AND FILTER */}
      <div className="mb-6 flex gap-3">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by medicine name, ID, or group..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:border-blue-500"
          />
        </div>
        <button 
          onClick={() => setIsFilterModalOpen(true)}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg font-bold text-slate-700 text-sm shadow-sm hover:bg-slate-50">
          <Filter size={18} /> {selectedGroup ? `Group: ${selectedGroup}` : "All groups"}
        </button>
      </div>

      {/* MEDICINE LIST TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50/50 text-slate-400 font-bold border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">MEDICINE NAME</th>
              <th className="px-6 py-4">GROUP</th>
              <th className="px-6 py-4">STOCK LEVEL</th>
              <th className="px-6 py-4">UNIT PRICE</th>
              <th className="px-6 py-4">EXPIRY DATE</th>
              <th className="px-6 py-4 text-center">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredMedicines.length > 0 ? (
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
                  />
                );
              })
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-8 text-center">
                  <p className="text-slate-400 font-medium">No medicines found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* PAGINATION FOOTER */}
        <div className="px-6 py-4 flex justify-between items-center bg-slate-50/30 text-xs font-bold text-slate-400">
          <span>SHOWING {Math.min(10, filteredMedicines.length)} OF {filteredMedicines.length} ITEMS</span>
          <div className="flex gap-2">
            <button className="h-8 w-8 flex items-center justify-center rounded bg-[#0F2E6B] text-white">1</button>
            {filteredMedicines.length > 10 && (
              <button className="h-8 w-8 flex items-center justify-center rounded bg-white border border-slate-200">2</button>
            )}
          </div>
        </div>
      </div>

      {/* FILTER MODAL */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-[#0F2E6B]">Filter by Group</h2>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-2 mb-6 max-h-64 overflow-y-auto">
              {/* Clear Filter Button */}
              <button
                onClick={() => {
                  setSelectedGroup(null);
                  setIsFilterModalOpen(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg font-bold text-sm transition-colors ${
                  selectedGroup === null
                    ? "bg-[#0F2E6B] text-white"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                All Groups
              </button>

              {/* Group Options */}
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
                      className={`w-full text-left px-4 py-3 rounded-lg font-bold text-sm transition-colors ${
                        selectedGroup === groupName
                          ? "bg-[#0F2E6B] text-white"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {groupName}
                    </button>
                  );
                })
              ) : (
                <p className="text-slate-400 text-sm py-4 text-center">No groups available</p>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-200">
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="flex-1 px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InventoryStatCard({ label, value, subValue, subColor }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <p className="text-[10px] font-black text-slate-400 mb-2 tracking-wider">{label}</p>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-extrabold text-[#0F2E6B]">{value}</span>
        <span className={`text-[11px] font-bold ${subColor}`}>{subValue}</span>
      </div>
    </div>
  );
}

function MedicineRow({ medicineId, name, group, stock, total, status, price, expiry }) {
  const navigate = useNavigate();
  const percentage = total > 0 ? (stock / total) * 100 : 0;
  
  // Progress bar and text colors based on status
  const statusConfig = {
    OK: { bar: "bg-blue-900", text: "text-blue-900", label: "OK" },
    LOW: { bar: "bg-orange-500", text: "text-orange-500", label: "LOW" },
    OUT: { bar: "bg-red-500", text: "text-red-500", label: "OUT" },
  };

  const current = statusConfig[status];

  return (
    <tr className="hover:bg-slate-50 transition-colors">
      <td className="px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
            <Pill size={18} />
          </div>
          <div>
            <div className="font-extrabold text-slate-700">{name}</div>
            <div className="text-[10px] text-slate-400 font-bold uppercase">ID: {medicineId}</div>
          </div>
        </div>
      </td>
      <td className="px-6 py-5 text-slate-500 font-medium">{group}</td>
      <td className="px-6 py-5 min-w-[180px]">
        <div className="flex items-center gap-3">
          <span className={`text-[10px] font-black w-8 ${current.text}`}>{current.label}</span>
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
      <td className="px-6 py-5 font-bold text-slate-700">{price}</td>
      <td className="px-6 py-5">
        <div className="font-bold text-slate-700">{expiry}</div>
        {status === 'OUT' && <span className="text-red-500 text-[10px] font-bold">⚠️ Action Required</span>}
        {status === 'LOW' && <span className="text-orange-500 text-[10px] font-bold">⚠️ Reorder Soon</span>}
      </td>
      <td className="px-6 py-5 text-center">
        <div className="flex items-center justify-center gap-2">
          <button 
            onClick={() => navigate(`/medicines/${medicineId}`)}
            className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded transition-colors"
            title="View"
          >
            <Eye size={18} />
          </button>
          <button 
            onClick={() => navigate(`/medicines/${medicineId}/edit`)}
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded transition-colors"
            title="Edit"
          >
            <Edit2 size={18} />
          </button>
          <button 
            onClick={() => {
              if (window.confirm(`Are you sure you want to delete ${name}?`)) {
                // Delete logic here
              }
            }}
            className="text-red-400 hover:text-red-700 hover:bg-red-50 p-2 rounded transition-colors"
            title="Delete"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </td>
    </tr>
  );
}