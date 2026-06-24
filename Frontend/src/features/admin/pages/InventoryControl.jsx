import React, { useState, useMemo, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";
import { getAllInventoryItems, deleteInventoryItem } from "../../../services/adminService";
import {
  AlertCircle,
  AlertTriangle,
  Plus,
  Eye,
  Edit2,
  Trash2,
  Filter,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Activity,
  Boxes,
  Truck,
  Droplet,
  Clock,
  Wind,
  HardDrive,
  Zap
} from "lucide-react";

export default function InventoryControl() {
  const [activeTab, setActiveTab] = useState("All Items");
  const [searchQuery, setSearchQuery] = useState("");

  const tabs = ["All Items", "Pharmacy", "Consumables", "Equipment", "Lab Supplies"];

  const navigate = useNavigate();


  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const data = await getAllInventoryItems();
      const mapped = data.map(item => {
        const stockVal = Number(item.stock);
        const isLow = stockVal < 100;
        
        let calculatedStatus = item.status;
        if (stockVal === 0) {
          calculatedStatus = "CRITICAL";
        } else if (stockVal < 100) {
          calculatedStatus = "LOW STOCK";
        } else if (calculatedStatus === "CRITICAL" || calculatedStatus === "LOW STOCK") {
          calculatedStatus = "OPTIMAL";
        }
        
        let progressCls = "w-[100%]";
        if (stockVal < 100) {
          progressCls = `w-[${stockVal}%]`;
        }
        
        let colorCls = "bg-[#4FC3F7]";
        if (calculatedStatus === "CRITICAL") {
          colorCls = "bg-[#E57373]";
        } else if (calculatedStatus === "LOW STOCK") {
          colorCls = "bg-orange-500";
        }
        
        return {
          ...item,
          status: calculatedStatus,
          isLow,
          progress: progressCls,
          color: colorCls
        };
      });
      setInventoryItems(mapped);
    } catch (err) {
      console.error("Failed to load inventory:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to fetch inventory from the server.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const criticalAlerts = useMemo(() => {
    return inventoryItems.filter(item => item.stock === 0);
  }, [inventoryItems]);

  const warningItems = useMemo(() => {
    return inventoryItems.filter(item => item.stock > 0 && item.stock < 100);
  }, [inventoryItems]);

  const handleDeleteItem = (id, name) => {
    Swal.fire({
      title: "Are you sure?",
      text: `Do you want to delete "${name}" from the inventory ledger?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#D84B4B",
      cancelButtonColor: "#78909C",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      borderRadius: "12px",
      customClass: {
        popup: 'shadow-2xl border border-gray-100 font-sans',
        title: 'text-lg font-bold tracking-tight text-slate-800',
        htmlContainer: 'text-sm text-gray-500 font-medium'
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteInventoryItem(id);
          setInventoryItems(prev => prev.filter(item => item.id !== id));
          Swal.fire({
            title: "Deleted!",
            text: "Item has been removed from records.",
            icon: "success",
            confirmButtonColor: "#0B2265",
            timer: 1500,
            showConfirmButton: false
          });
        } catch (err) {
          console.error("Failed to delete item:", err);
          Swal.fire({
            icon: "error",
            title: "Delete Failed",
            text: "Failed to remove the item from the server."
          });
        }
      }
    });
  };

  const filteredItems = useMemo(() => {
    return inventoryItems.filter(item => {
      const matchesTab = activeTab === "All Items" || item.category === activeTab;
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.batchId && item.batchId.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.sku && item.sku.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchQuery, inventoryItems]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#0B2265] leading-tight">Inventory Control Module</h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 hover:border-[#0B2265] rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer">
            <TrendingUp size={14} className="text-[#0B2265]" />
            <span>Stock Movement</span>
          </button>
          <Link 
            to="/admin/inventory-control-add"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0B2265] hover:bg-[#081a4d] rounded-xl text-xs font-bold text-white shadow-lg shadow-[#0B2265]/15 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <Plus size={14} />
            <span>Add New Stock</span>
          </Link>
        </div>
      </div>

      {/* Grid: 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">

        {/* Card 1: Critical Alerts */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[260px]">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-[#D84B4B]"></div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="text-[#D84B4B]" size={18} />
                <h3 className="font-extrabold text-[15px] text-[#D84B4B]">Critical Alerts</h3>
              </div>
              <span className="bg-[#D84B4B] text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full">
                {criticalAlerts.length.toString().padStart(2, "0")}
              </span>
            </div>

            <div className="space-y-4 max-h-[170px] overflow-y-auto pr-1">
              {criticalAlerts.length === 0 ? (
                <p className="text-xs text-gray-400 font-semibold mt-4">No critical stock alerts registered.</p>
              ) : (
                criticalAlerts.map((item, idx) => (
                  <div key={item.id} className={idx > 0 ? "pt-3 border-t border-gray-100" : ""}>
                    <p className="text-xs font-extrabold text-[#D84B4B]">{item.name}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
                      Out of stock in {item.storageLocation || "ledger"}
                    </p>
                    <button className="mt-2 text-[9px] font-black text-white bg-[#D84B4B] hover:bg-red-700 px-4 py-1.5 rounded-lg transition-colors uppercase tracking-wider cursor-pointer">
                      Urgent Restock
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Card 2: Equipment Status */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[260px]">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-extrabold text-[15px] text-slate-800">Equipment Status</h3>
              <a href="#" className="text-xs font-bold text-[#0B2265] hover:underline">View Catalog</a>
            </div>

            <div className="space-y-2.5">
              {[
                { name: "Ventilator V1-X", desc: "Critical Care Equipment", status: "AVAILABLE", icon: Wind, iconColor: "text-[#0D7A5F]", iconBg: "bg-[#0D7A5F]/10", badgeColor: "bg-[#0D7A5F] text-white" },
                { name: "Portable X-Ray", desc: "Diagnostic Equipment", status: "CRITICAL", icon: HardDrive, iconColor: "text-[#D84B4B]", iconBg: "bg-[#D84B4B]/10", badgeColor: "bg-[#FFEBEE] text-[#D84B4B]" },
                { name: "ECG Monitor PRO", desc: "Patient Monitoring", status: "LOW STOCK", icon: Activity, iconColor: "text-[#0B2265]", iconBg: "bg-[#0B2265]/10", badgeColor: "bg-[#ECEFF1] text-[#78909C]" },
                { name: "Defibrillator D2", desc: "Emergency Equipment", status: "AVAILABLE", icon: Zap, iconColor: "text-[#0D7A5F]", iconBg: "bg-[#0D7A5F]/10", badgeColor: "bg-[#0D7A5F] text-white" }
              ].map((eq, i) => {
                const Icon = eq.icon;
                return (
                  <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg ${eq.iconBg} flex items-center justify-center`}>
                        <Icon size={15} className={eq.iconColor} />
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-700 leading-tight">{eq.name}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{eq.desc}</p>
                      </div>
                    </div>
                    <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${eq.badgeColor}`}>
                      {eq.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 3: Supply Chain Pipeline */}
        <div className="bg-[#0B2265] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[260px]">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-[15px] opacity-90">Supply Chain Pipeline</h3>
              <Truck size={16} className="opacity-70" />
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3 border-b border-white/10 pb-3">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-blue-200 font-bold">Active Orders</p>
                <p className="text-2xl font-black">08</p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-blue-200 font-bold">Pending Delivery</p>
                <p className="text-2xl font-black">03</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="opacity-95">PO #44192 - MedTech Inc.</span>
                  <span className="text-blue-300">75% Shipped</span>
                </div>
                <div className="w-full bg-blue-950 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div className="bg-[#4FC3F7] h-full rounded-full" style={{ width: "75%" }}></div>
                </div>
                <div className="flex items-center gap-1 text-[9px] text-blue-200 mt-1">
                  <Clock size={10} />
                  <span>ETA: Oct 24, 2023</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="opacity-95">PO #44205 - PharmaLink</span>
                  <span className="text-blue-300">20% Processing</span>
                </div>
                <div className="w-full bg-blue-950 rounded-full h-1.5 mt-1 overflow-hidden">
                  <div className="bg-[#4FC3F7] h-full rounded-full" style={{ width: "20%" }}></div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 pt-2">
            <button className="text-[10px] font-black bg-white text-[#0B2265] py-2 px-2 rounded-lg hover:bg-slate-100 transition-all uppercase text-center truncate cursor-pointer">
              Create Purchase Order
            </button>
            <button className="text-[10px] font-black border border-white/30 text-white py-2 px-2 rounded-lg hover:bg-white/10 transition-all uppercase text-center truncate cursor-pointer">
              Track Shipments
            </button>
          </div>
        </div>

        {/* Card 4: Warnings */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[260px]">
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-orange-500"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-slate-400" size={18} />
                <h3 className="font-extrabold text-[15px] text-slate-800">Warnings</h3>
              </div>
              <span className="bg-[#ECEFF1] text-[#546E7A] text-[10px] font-bold px-2 py-0.5 rounded-full">
                {warningItems.length.toString().padStart(2, "0")}
              </span>
            </div>

            <div className="space-y-4 max-h-[170px] overflow-y-auto pr-1">
              {warningItems.length === 0 ? (
                <p className="text-xs text-gray-400 font-semibold mt-4">No stock level warnings active.</p>
              ) : (
                warningItems.map((item, idx) => (
                  <div key={item.id} className={`flex justify-between items-start ${idx > 0 ? "pt-3 border-t border-slate-50" : ""}`}>
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.name}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{item.storageLocation || "ledger"}</p>
                    </div>
                    <span className="text-[10px] font-bold text-orange-500 whitespace-nowrap">
                      Low ({item.stock} {item.unit})
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Tabs and Controls */}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden mt-6">

        {/* Toolbar Header */}
        <div className="flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4 border-b border-slate-100">

          {/* Tabs with bottom border line */}
          <div className="flex items-center gap-6 overflow-x-auto w-full md:w-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-xs font-bold pb-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${activeTab === tab
                    ? "border-[#0B2265] text-[#0B2265]"
                    : "border-transparent text-gray-400 hover:text-slate-800"
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search, Filter, Export */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-end">
            <div className="relative w-full md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F3F6FA] border border-transparent rounded-xl py-1.5 pl-9 pr-4 text-xs focus:bg-white focus:border-gray-200 focus:ring-2 focus:ring-[#0B2265]/5 transition-all outline-none text-gray-700"
              />
            </div>

            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer">
              <Filter size={13} />
              <span>Filter</span>
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 bg-white hover:bg-slate-50 transition-all cursor-pointer">
              <Download size={13} />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Inventory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B2265] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-6">Item Name</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Batch ID</th>
                <th className="py-3 px-6">Current Stock</th>
                <th className="py-3 px-6">Unit Cost</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-gray-700">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium bg-white">
                    Loading inventory ledger...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium bg-white">
                    No items found matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors bg-white">
                    <td className="py-4 px-6">
                      <p className="font-bold text-[#0B2265] leading-tight hover:underline cursor-pointer">{item.name}</p>
                      <p className="text-[10px] text-gray-400 mt-1 font-semibold">{item.sku}</p>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-450">{item.category}</td>
                    <td className="py-4 px-6 font-semibold text-gray-500">{item.batchId}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <span className={`font-bold min-w-[55px] ${item.isLow ? "text-[#D84B4B]" : "text-gray-700"}`}>
                          {item.stock.toString().padStart(2, "0")} {item.unit}
                        </span>

                        {/* Custom visual progress bar matching Figma screenshot */}
                        <div className="w-16 bg-slate-100 rounded-full h-1 overflow-hidden hidden sm:block">
                          <div className={`${item.color} h-full rounded-full ${item.progress}`}></div>
                        </div>

                        {/* Small colored bullet to indicator */}
                        <span className={`w-1.5 h-1.5 rounded-full ${item.isLow ? "bg-[#D84B4B]" : "bg-transparent"}`}></span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-600">${item.cost.toFixed(2)}</td>
                    <td className="py-4 px-6">
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wide ${item.status === "OPTIMAL"
                          ? "bg-[#0D7A5F] text-white"
                          : item.status === "LOW STOCK"
                            ? "bg-orange-50 text-orange-500 border border-orange-100"
                            : "bg-[#FFEBEE] text-[#D84B4B] border border-red-100"
                        }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-center gap-3">
                        <button className="p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all cursor-pointer" title="View details">
                          <Eye size={14} />
                        </button>
                        <button className="p-1.5 text-gray-400 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all cursor-pointer" title="Edit item">
                          <Edit2 size={13} />
                        </button>
                        <button 
                          onClick={() => handleDeleteItem(item.id, item.name)}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all cursor-pointer" 
                          title="Delete item"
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
        </div>

        {/* Table Pagination */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-white">
          <p className="text-[11px] text-gray-400 font-bold">
            Showing 1-{filteredItems.length} of {filteredItems.length} items across all categories
          </p>
          <div className="flex items-center gap-1.5">
            <button className="p-1.5 rounded-lg border border-gray-200 text-gray-300 cursor-not-allowed hover:bg-slate-50">
              <ChevronLeft size={13} />
            </button>
            <button className="w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold bg-[#0B2265] text-white shadow-sm shadow-[#0B2265]/20 cursor-pointer">
              1
            </button>
            <button className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-slate-50 cursor-pointer">
              2
            </button>
            <button className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-slate-50 cursor-pointer">
              3
            </button>
            <button className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-slate-50 cursor-pointer">
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
