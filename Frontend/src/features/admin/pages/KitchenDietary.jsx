import React, { useState, useEffect } from 'react';
import { Search, Utensils, Calendar as CalendarIcon, Filter, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { getSession } from '../../auth/services/authService';

export default function KitchenDietary() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const getAuthHeaders = () => {
    const session = getSession();
    return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
  };

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/dietary?date=${date}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data)) {
          setOrders(data);
        } else {
          setOrders([]);
        }
      }
    } catch (error) {
      console.error("Failed to fetch dietary orders", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [date]);

  const filteredOrders = orders.filter(o => 
    o.wardName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalBreakfast = filteredOrders.reduce((sum, o) => sum + (o.breakfastCount || 0), 0);
  const totalLunch = filteredOrders.reduce((sum, o) => sum + (o.lunchCount || 0), 0);
  const totalDinner = filteredOrders.reduce((sum, o) => sum + (o.dinnerCount || 0), 0);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage) || 1;
  const currentOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div style={{ fontFamily: "'Poppins', sans-serif" }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] leading-tight">Kitchen & Dietary</h1>
          <p className="text-sm font-medium text-slate-400 mt-0.5">Monitor daily meal requests updated by nurses from all wards.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <CalendarIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
            <input 
              type="date" 
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-[42px] pl-10 pr-4 bg-white border border-slate-200 rounded-xl text-[13px] font-medium text-slate-700 outline-none focus:border-[#061E8A] focus:ring-2 focus:ring-[#061E8A]/10 transition-all shadow-sm cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-[16px] border border-[#E2E8F0] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">Total Breakfast Orders</p>
            <h3 className="text-[28px] font-semibold text-[#0F172A]">{totalBreakfast}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
            <Utensils size={20} className="text-orange-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-[16px] border border-[#E2E8F0] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">Total Lunch Orders</p>
            <h3 className="text-[28px] font-semibold text-[#0F172A]">{totalLunch}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
            <Utensils size={20} className="text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-[16px] border border-[#E2E8F0] shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#64748B] uppercase tracking-wider mb-1">Total Dinner Orders</p>
            <h3 className="text-[28px] font-semibold text-[#0F172A]">{totalDinner}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
            <Utensils size={20} className="text-indigo-600" />
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm flex flex-col">
        <div className="p-6 border-b border-[#E2E8F0] flex items-center justify-between bg-white rounded-t-[16px]">
          <h2 className="text-[18px] font-semibold text-[#0F172A]">Dietary Orders by Ward</h2>
          <span className="bg-[#EFF6FF] text-[#2563EB] px-3 py-1.5 rounded-full text-[12px] font-medium">
            {filteredOrders.length} Wards Updated
          </span>
        </div>

        <div className="w-full">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#061E8A] text-white font-medium text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Ward Name</th>
                <th className="py-3.5 px-6 text-center">Breakfast</th>
                <th className="py-3.5 px-6 text-center">Lunch</th>
                <th className="py-3.5 px-6 text-center">Dinner</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-[#64748B] text-[14px]">
                    <div className="flex justify-center mb-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2563EB]"></div>
                    </div>
                    Loading dietary data...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-[#64748B] text-[14px]">
                    <div className="flex flex-col items-center justify-center">
                      <CheckCircle2 size={32} className="text-[#CBD5E1] mb-3" />
                      <p>No dietary orders found for this date.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentOrders.map((order, idx) => (
                  <tr key={order.id || idx} className="border-b border-[#E2E8F0] hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <span className="text-[13px] font-semibold text-[#061E8A]">{order.wardName}</span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-[32px] bg-orange-50 text-orange-700 font-semibold text-[14px] rounded-lg border border-orange-100">
                        {order.breakfastCount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-[32px] bg-blue-50 text-blue-700 font-semibold text-[14px] rounded-lg border border-blue-100">
                        {order.lunchCount}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className="inline-flex items-center justify-center min-w-[32px] h-[32px] bg-indigo-50 text-indigo-700 font-semibold text-[14px] rounded-lg border border-indigo-100">
                        {order.dinnerCount}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-[13px] text-[#64748B] rounded-b-[16px]">
          <span>
            Showing {filteredOrders.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}-
            {Math.min(currentPage * itemsPerPage, filteredOrders.length)} of {filteredOrders.length} entries
          </span>
          <div className="flex gap-1">
            <button 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 flex items-center justify-center border border-[#E2E8F0] rounded-lg bg-white hover:bg-gray-50 text-gray-500 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
            </button>
            <button className="w-8 h-8 flex items-center justify-center border border-[#E2E8F0] rounded-lg bg-[#2563EB] text-white font-medium shadow-sm">
              {currentPage}
            </button>
            <button 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 flex items-center justify-center border border-[#E2E8F0] rounded-lg bg-white hover:bg-gray-50 text-gray-500 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
