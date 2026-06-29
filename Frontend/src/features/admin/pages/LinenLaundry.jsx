import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Plus, 
  Edit2, 
  Eye, 
  WashingMachine, 
  Wind, 
  Flame, 
  PackageOpen, 
  Truck,
  Building2,
  Droplets,
  User,
  Grid,
  Box
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAllInventoryItems } from '../../../services/adminService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function LinenLaundry() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLaundryItems = async () => {
      try {
        const items = await getAllInventoryItems();
        // filter items marked as category laundry
        const laundryItems = items?.data?.filter(item => 
          item.category && item.category.trim().toLowerCase() === 'laundry'
        ) || items?.filter(item => 
          item.category && item.category.trim().toLowerCase() === 'laundry'
        ) || [];
        setInventory(laundryItems);
      } catch (err) {
        console.error("Failed to load laundry inventory", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLaundryItems();
  }, []);

  // Demo Data for Laundry Cycles
  const cycles = [
    { id: 1, name: 'Washing', status: 'In Progress', current: 12, total: 20, color: 'bg-blue-500', bg: 'bg-blue-100', text: 'text-blue-500', icon: WashingMachine },
    { id: 2, name: 'Drying', status: 'In Progress', current: 8, total: 15, color: 'bg-emerald-500', bg: 'bg-emerald-100', text: 'text-emerald-500', icon: Wind },
    { id: 3, name: 'Ironing', status: 'In Progress', current: 6, total: 18, color: 'bg-orange-500', bg: 'bg-orange-100', text: 'text-orange-500', icon: Flame },
    { id: 4, name: 'Folding', status: 'Completed', current: 20, total: 20, color: 'bg-purple-500', bg: 'bg-purple-100', text: 'text-purple-500', icon: PackageOpen },
    { id: 5, name: 'Dispatched', status: 'In Progress', sub: 'Today', current: 10, total: 12, color: 'bg-indigo-500', bg: 'bg-indigo-100', text: 'text-indigo-500', icon: Truck },
  ];

  // Demo Data for Ward Distribution
  const wardDistribution = [
    { name: 'General Ward (1F)', value: 420, percent: '22.4%', color: '#3B82F6' },
    { name: 'General Ward (2F)', value: 380, percent: '20.2%', color: '#10B981' },
    { name: 'ICU', value: 290, percent: '15.4%', color: '#F59E0B' },
    { name: 'Surgical Ward', value: 260, percent: '13.8%', color: '#8B5CF6' },
    { name: 'Pediatrics', value: 200, percent: '10.6%', color: '#F43F5E' },
    { name: 'Others', value: 326, percent: '17.6%', color: '#94A3B8' },
  ];
  const totalInUse = 1876;

  // Icon Helper for Inventory Items
  const getItemIcon = (name) => {
    switch (name) {
      case 'Bed Sheets': return <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center"><Building2 size={16}/></div>;
      case 'Pillow Covers': return <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-500 flex items-center justify-center"><PackageOpen size={16}/></div>;
      case 'Bath Towels': return <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-500 flex items-center justify-center"><Droplets size={16}/></div>;
      case 'Patient Gowns': return <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center"><User size={16}/></div>;
      case 'Blankets': return <div className="w-8 h-8 rounded-lg bg-pink-50 text-pink-500 flex items-center justify-center"><Grid size={16}/></div>;
      default: return <div className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 flex items-center justify-center"><Box size={16}/></div>;
    }
  };

  return (
    <section className="flex w-full flex-col gap-6 font-['Inter',sans-serif] px-2 py-2 overflow-y-auto">
      {/* ── Header ── */}
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-[13px] font-medium text-slate-400">
          <Link to="/admin" className="hover:text-[#0F2E6B] transition">Dashboard</Link>
          <ChevronRight size={14} />
          <span className="text-slate-600">Linen & laundry</span>
        </div>
        <h1 className="text-[28px] font-extrabold text-[#0F2E6B] tracking-tight">Linen & Laundry</h1>
      </header>

      {/* ── Top Layout: Inventory & Cycle Status ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        
        {/* Inventory Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-5 flex items-center justify-between border-b border-slate-100">
            <h2 className="text-[15px] font-bold text-slate-800">Linen Inventory</h2>
            <Link to="/admin/laundry/add" className="bg-[#0F2E6B] text-white px-4 py-2 rounded-lg text-[13px] font-bold flex items-center gap-2 hover:bg-[#1a3d82] transition active:scale-[0.98]">
              <Plus size={16} /> Add Item
            </Link>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0F2E6B] text-white">
                  <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider">Item</th>
                  <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider">Quantity</th>
                  <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider">Location</th>
                  <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-[11px] font-extrabold uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventory.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-slate-500 font-medium">
                      {loading ? "Loading laundry inventory..." : "No laundry items found. Add some new stock!"}
                    </td>
                  </tr>
                ) : (
                  inventory.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-50/50 flex items-center justify-center text-blue-500">
                            <Building2 size={16} />
                          </div>
                          <span className="text-[14px] font-semibold text-slate-700">{row.name || row.itemName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[14px] font-medium text-slate-600">
                        {Number(row.stock || row.currentQuantity || 0).toLocaleString()} {row.unit}
                      </td>
                      <td className="px-6 py-4 text-[13px] text-slate-500 font-medium">
                        {row.storageLocation || 'Main Store'}
                      </td>
                      <td className="px-6 py-4">
                        {row.status === 'Active' || row.status === 'SUFFICIENT' ? (
                          <span className="inline-flex px-3 py-1 bg-green-50 text-green-600 text-[11px] font-bold rounded-full">
                            In Stock
                          </span>
                        ) : (
                          <span className="inline-flex px-3 py-1 bg-orange-50 text-orange-600 text-[11px] font-bold rounded-full">
                            {row.status || 'Low Stock'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 text-slate-400">
                          <button className="hover:text-blue-600 transition"><Edit2 size={15} /></button>
                          <button className="hover:text-blue-600 transition"><Eye size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Footer */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-[12px] text-slate-400 font-medium bg-slate-50/50">
            <span>Showing {inventory.length} items</span>
            <div className="flex items-center gap-1">
              <button className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center hover:bg-slate-100 transition"><ChevronLeft size={14}/></button>
              <button className="w-7 h-7 rounded bg-[#0F2E6B] text-white font-bold flex items-center justify-center">1</button>
              <button className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center hover:bg-slate-100 transition"><ChevronRight size={14}/></button>
            </div>
          </div>
        </div>

        {/* Laundry Cycle Status */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[15px] font-bold text-slate-800">Laundry Cycle<br/>Status</h2>
            <button className="text-[12px] font-bold text-blue-600 hover:underline">View All<br/>Cycles</button>
          </div>
          <div className="space-y-6">
            {cycles.map((cycle) => (
              <div key={cycle.id}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cycle.bg} ${cycle.text}`}>
                      <cycle.icon size={18} strokeWidth={2.5} />
                    </div>
                    <div>
                      <p className="text-[14px] font-bold text-slate-700 leading-tight">{cycle.name}</p>
                      <p className="text-[11px] text-slate-400 font-medium">
                        {cycle.status === 'Completed' ? 'Completed' : (cycle.sub ? cycle.sub : 'In Progress')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cycle.status === 'Completed' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                      {cycle.status}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${cycle.color} rounded-full`} style={{ width: `${(cycle.current / cycle.total) * 100}%` }} />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 w-10 text-right">
                    {cycle.current} / {cycle.total}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Bottom Layout: Ward Distribution ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
        <h2 className="text-[16px] font-extrabold text-slate-800 mb-6">Ward Distribution Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr_280px] gap-8 items-center">
          
          {/* Chart */}
          <div className="relative h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={wardDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={95}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {wardDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [`${value} items`, 'Usage']}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-0.5">Total In Use</span>
              <span className="text-2xl font-black text-slate-800 leading-none">{totalInUse.toLocaleString()}</span>
            </div>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-1 gap-y-4">
            {wardDistribution.map((item, index) => (
              <div key={index} className="flex items-center justify-between border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-[13px] font-semibold text-slate-600">{item.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[13px] font-extrabold text-slate-800 w-10 text-right">{item.value}</span>
                  <span className="text-[12px] font-medium text-slate-400 w-12 text-right">{item.percent}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Highlight Card */}
          <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
              <Building2 size={20} />
            </div>
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Top Ward By Usage</p>
            <h3 className="text-[18px] font-black text-slate-800 leading-tight">General Ward (1F)</h3>
            <p className="text-[13px] font-medium text-slate-500 mt-1 mb-6">420 items</p>
            
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[12px] font-bold">
                <span className="text-slate-500">Utilization Rate</span>
                <span className="text-blue-600">82%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[82%]" />
              </div>
            </div>
          </div>

        </div>
      </div>
      
    </section>
  );
}
